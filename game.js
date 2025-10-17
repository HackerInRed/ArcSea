const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startMenu = document.getElementById('startMenu');
const gameContainer = document.getElementById('gameContainer');
const gameOverMenu = document.getElementById('gameOverMenu');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const menuButton = document.getElementById('menuButton');

const fuelBarEl = document.getElementById('fuelBar');
const fuelTextEl = document.getElementById('fuelText');
const distanceTextEl = document.getElementById('distanceText');
const coinTextEl = document.getElementById('coinText');
const scoreTextEl = document.getElementById('scoreText');
const finalDistanceEl = document.getElementById('finalDistance');
const finalCoinsEl = document.getElementById('finalCoins');
const finalScoreEl = document.getElementById('finalScore');

let canvasWidth;
let canvasHeight;

function resizeCanvas() {
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
}

window.addEventListener('resize', () => {
    resizeCanvas();
});

resizeCanvas();

const GRAVITY = 0.8;
const MAX_FUEL = 100;
const FUEL_CONSUMPTION_RATE = 0.15;
const REFUEL_AMOUNT = 40;
const COIN_VALUE = 10;
const DISTANCE_SCORE_MULTIPLIER = 1;

const PHYSICS_CONFIG = {
    gravity: GRAVITY,
    chassisMass: 2.0,
    wheelMass: 0.8,
    suspensionStiffness: 0.8,
    suspensionDamping: 0.4,
    suspensionRestLength: 25,
    engineTorque: 0.8,
    brakeTorque: 0.6,
    wheelFriction: 0.95,
    airResistance: 0.995,
    groundFriction: 0.85,
    maxRotationSpeed: 0.15,
    flipAngleThreshold: Math.PI * 0.7,
    maxRotationRecoveryAngle: Math.PI * 0.5,
    collisionRestitution: 0.3,
    wheelRadius: 15,
    chassisWidth: 80,
    chassisHeight: 40
};

const keys = {
    up: false,
    down: false
};

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function normalizeAngle(angle) {
    while (angle > Math.PI) {
        angle -= Math.PI * 2;
    }

    while (angle < -Math.PI) {
        angle += Math.PI * 2;
    }

    return angle;
}

function normalizeVector(x, y) {
    const length = Math.hypot(x, y);
    if (length === 0) {
        return { x: 0, y: 0 };
    }

    return { x: x / length, y: y / length };
}

function rotateOffset(point, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    return {
        x: point.x * cos - point.y * sin,
        y: point.x * sin + point.y * cos
    };
}

class RigidBody {
    constructor(x, y, mass, width = 0, height = 0) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;
        this.angularVelocity = 0;
        this.mass = mass;
        this.invMass = mass > 0 ? 1 / mass : 0;
        this.ax = 0;
        this.ay = 0;
        this.angularAcceleration = 0;
        const inertia = mass > 0 ? (width * width + height * height) * mass / 12 : 0;
        this.inertia = inertia;
        this.invInertia = inertia > 0 ? 1 / inertia : 0;
    }

    resetForces() {
        this.ax = 0;
        this.ay = 0;
        this.angularAcceleration = 0;
    }

    applyForce(fx, fy) {
        if (this.invMass === 0) {
            return;
        }

        this.ax += fx * this.invMass;
        this.ay += fy * this.invMass;
    }

    applyForceAtPoint(fx, fy, rx, ry) {
        this.applyForce(fx, fy);

        if (this.invInertia === 0) {
            return;
        }

        const torque = rx * fy - ry * fx;
        this.angularAcceleration += torque * this.invInertia;
    }

    integrate(dt) {
        this.vx += this.ax * dt;
        this.vy += this.ay * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        this.angularVelocity += this.angularAcceleration * dt;
        this.angle += this.angularVelocity * dt;
        this.angle = normalizeAngle(this.angle);
    }
}

class Wheel {
    constructor(x, y, mass, radius) {
        this.mass = mass;
        this.invMass = mass > 0 ? 1 / mass : 0;
        this.radius = radius;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.ax = 0;
        this.ay = 0;
        this.rotation = 0;
        this.angularVelocity = 0;
        this.onGround = false;
        this.contactNormal = { x: 0, y: -1 };
        this.contactTangent = { x: 1, y: 0 };
    }

    resetForces() {
        this.ax = 0;
        this.ay = 0;
    }

    applyForce(fx, fy) {
        if (this.invMass === 0) {
            return;
        }

        this.ax += fx * this.invMass;
        this.ay += fy * this.invMass;
    }

    integrate(dt) {
        this.vx += this.ax * dt;
        this.vy += this.ay * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rotation += this.angularVelocity * dt;
    }
}

class SuspensionSpring {
    constructor(restLength, stiffness, damping) {
        this.restLength = restLength;
        this.stiffness = stiffness;
        this.damping = damping;
    }

    computeForce(currentLength, currentVelocity) {
        const displacement = currentLength - this.restLength;
        const springForce = -displacement * this.stiffness;
        const dampingForce = -currentVelocity * this.damping;
        return springForce + dampingForce;
    }
}

class VehiclePhysics {
    constructor(x, y, config) {
        this.config = config;
        this.chassis = new RigidBody(
            x,
            y,
            config.chassisMass,
            config.chassisWidth,
            config.chassisHeight
        );
        this.rearAnchor = { x: -config.chassisWidth * 0.35, y: config.chassisHeight * 0.45 };
        this.frontAnchor = { x: config.chassisWidth * 0.35, y: config.chassisHeight * 0.45 };

        this.rearWheel = new Wheel(
            x + this.rearAnchor.x,
            y + config.suspensionRestLength,
            config.wheelMass,
            config.wheelRadius
        );
        this.frontWheel = new Wheel(
            x + this.frontAnchor.x,
            y + config.suspensionRestLength,
            config.wheelMass,
            config.wheelRadius
        );

        this.rearSuspension = new SuspensionSpring(
            config.suspensionRestLength,
            config.suspensionStiffness,
            config.suspensionDamping
        );
        this.frontSuspension = new SuspensionSpring(
            config.suspensionRestLength,
            config.suspensionStiffness,
            config.suspensionDamping
        );

        this.wheelAssemblies = [
            { wheel: this.rearWheel, suspension: this.rearSuspension, anchor: this.rearAnchor },
            { wheel: this.frontWheel, suspension: this.frontSuspension, anchor: this.frontAnchor }
        ];
    }

    getAnchorOffset(local) {
        return rotateOffset(local, this.chassis.angle);
    }

    getAnchorWorld(local) {
        const offset = this.getAnchorOffset(local);
        return {
            x: this.chassis.x + offset.x,
            y: this.chassis.y + offset.y
        };
    }

    getAnchorVelocity(local) {
        const offset = this.getAnchorOffset(local);
        return {
            x: this.chassis.vx + (-this.chassis.angularVelocity * offset.y),
            y: this.chassis.vy + (this.chassis.angularVelocity * offset.x)
        };
    }

    startSubStep() {
        this.chassis.resetForces();

        for (const assembly of this.wheelAssemblies) {
            assembly.wheel.resetForces();
            assembly.wheel.onGround = false;
        }
    }

    applyGravity() {
        this.chassis.applyForce(0, this.config.gravity * this.chassis.mass);

        for (const assembly of this.wheelAssemblies) {
            assembly.wheel.applyForce(0, this.config.gravity * assembly.wheel.mass);
        }
    }

    applySuspensionForces() {
        for (const assembly of this.wheelAssemblies) {
            const { wheel, suspension, anchor } = assembly;
            const anchorWorld = this.getAnchorWorld(anchor);
            const anchorVelocity = this.getAnchorVelocity(anchor);

            const dx = wheel.x - anchorWorld.x;
            const dy = wheel.y - anchorWorld.y;
            const distance = Math.hypot(dx, dy) || 0.0001;
            const nx = dx / distance;
            const ny = dy / distance;

            const relVx = wheel.vx - anchorVelocity.x;
            const relVy = wheel.vy - anchorVelocity.y;
            const relativeSpeed = relVx * nx + relVy * ny;

            const forceMagnitude = suspension.computeForce(distance, relativeSpeed);
            const fx = nx * forceMagnitude;
            const fy = ny * forceMagnitude;

            wheel.applyForce(fx, fy);

            const anchorOffset = this.getAnchorOffset(anchor);
            this.chassis.applyForceAtPoint(-fx, -fy, anchorOffset.x, anchorOffset.y);
        }
    }

    applyDriveForces(controls) {
        const torqueInput = controls && typeof controls.torque === 'number' ? controls.torque : 0;
        const brakeActive = Boolean(controls && controls.brake);

        for (const assembly of this.wheelAssemblies) {
            const { wheel, anchor } = assembly;
            if (!wheel.onGround) {
                continue;
            }

            const tangent = wheel.contactTangent;
            const anchorOffset = this.getAnchorOffset(anchor);

            if (torqueInput !== 0) {
                const driveForce = torqueInput * this.config.engineTorque;
                const fx = tangent.x * driveForce;
                const fy = tangent.y * driveForce;

                wheel.applyForce(fx, fy);
                this.chassis.applyForceAtPoint(-fx, -fy, anchorOffset.x, anchorOffset.y);
            }

            const tangentialSpeed = wheel.vx * tangent.x + wheel.vy * tangent.y;

            if (brakeActive) {
                const brakeForce = clamp(
                    -tangentialSpeed * this.config.brakeTorque,
                    -this.config.brakeTorque,
                    this.config.brakeTorque
                );
                const fx = tangent.x * brakeForce;
                const fy = tangent.y * brakeForce;

                wheel.applyForce(fx, fy);
                this.chassis.applyForceAtPoint(-fx, -fy, anchorOffset.x, anchorOffset.y);
                wheel.angularVelocity *= 0.6;
            } else if (torqueInput === 0) {
                const targetTangential = tangentialSpeed * this.config.groundFriction;
                const delta = targetTangential - tangentialSpeed;
                wheel.vx += delta * tangent.x;
                wheel.vy += delta * tangent.y;
            }
        }
    }

    integrate(dt) {
        this.chassis.integrate(dt);

        for (const assembly of this.wheelAssemblies) {
            const wheel = assembly.wheel;
            wheel.integrate(dt);
            wheel.angularVelocity *= 0.995;
        }

        this.chassis.angularVelocity = clamp(this.chassis.angularVelocity, -this.config.maxRotationSpeed, this.config.maxRotationSpeed);
    }

    applyDamping() {
        this.chassis.vx *= this.config.airResistance;
        this.chassis.vy *= this.config.airResistance;
        this.chassis.angularVelocity *= 0.99;

        for (const assembly of this.wheelAssemblies) {
            assembly.wheel.vx *= 0.998;
            assembly.wheel.vy *= 0.998;
        }
    }

    computeTerrainContact(terrain, x) {
        const sampleOffset = 3;
        const yPrev = terrain.getYAtX(x - sampleOffset);
        const yNext = terrain.getYAtX(x + sampleOffset);
        const tangent = normalizeVector(2 * sampleOffset, yNext - yPrev);
        const normal = normalizeVector(tangent.y, -tangent.x);
        return { tangent, normal };
    }

    resolveWheelTerrain(wheel, terrain) {
        const groundY = terrain.getYAtX(wheel.x) - wheel.radius;

        if (wheel.y >= groundY) {
            wheel.y = groundY;
            const contact = this.computeTerrainContact(terrain, wheel.x);
            wheel.contactNormal = contact.normal;
            wheel.contactTangent = contact.tangent;
            wheel.onGround = true;

            const normalSpeed = wheel.vx * contact.normal.x + wheel.vy * contact.normal.y;
            if (normalSpeed < 0) {
                wheel.vx -= normalSpeed * contact.normal.x * (1 + this.config.collisionRestitution);
                wheel.vy -= normalSpeed * contact.normal.y * (1 + this.config.collisionRestitution);
            }

            const tangentialSpeed = wheel.vx * contact.tangent.x + wheel.vy * contact.tangent.y;
            const targetTangentialSpeed = tangentialSpeed * this.config.wheelFriction;
            const tangentialDelta = targetTangentialSpeed - tangentialSpeed;
            wheel.vx += tangentialDelta * contact.tangent.x;
            wheel.vy += tangentialDelta * contact.tangent.y;

            const desiredAngularVelocity = tangentialSpeed / wheel.radius;
            wheel.angularVelocity += (desiredAngularVelocity - wheel.angularVelocity) * 0.5;
        } else {
            wheel.onGround = false;
            wheel.contactNormal = { x: 0, y: -1 };
            wheel.contactTangent = { x: 1, y: 0 };
        }
    }

    resolveChassisTerrain(terrain) {
        const clearance = 6;
        const samplePoints = [
            { x: 0, y: this.config.chassisHeight * 0.5 },
            { x: -this.config.chassisWidth * 0.35, y: this.config.chassisHeight * 0.45 },
            { x: this.config.chassisWidth * 0.35, y: this.config.chassisHeight * 0.45 }
        ];

        for (const localPoint of samplePoints) {
            const worldPoint = this.getAnchorWorld(localPoint);
            const groundY = terrain.getYAtX(worldPoint.x) - clearance;

            if (worldPoint.y > groundY) {
                const penetration = worldPoint.y - groundY;
                this.chassis.y -= penetration;

                if (this.chassis.vy > 0) {
                    this.chassis.vy *= -this.config.collisionRestitution;
                }

                this.chassis.angularVelocity *= 0.85;
            }
        }
    }

    resolveCollisions(terrain) {
        for (const assembly of this.wheelAssemblies) {
            this.resolveWheelTerrain(assembly.wheel, terrain);
        }

        this.resolveChassisTerrain(terrain);
    }

    step(terrain, controls) {
        const subSteps = 3;
        const dt = 1 / subSteps;

        for (let i = 0; i < subSteps; i++) {
            this.startSubStep();
            this.applyGravity();
            this.applySuspensionForces();
            this.applyDriveForces(controls);
            this.integrate(dt);
            this.resolveCollisions(terrain);
        }

        this.applyDamping();
    }

    isFlipped() {
        return Math.abs(normalizeAngle(this.chassis.angle)) > this.config.flipAngleThreshold;
    }

    getChassisInfo() {
        return {
            x: this.chassis.x,
            y: this.chassis.y,
            vx: this.chassis.vx,
            vy: this.chassis.vy,
            angle: this.chassis.angle
        };
    }

    getWheelStates() {
        return {
            rear: {
                position: { x: this.rearWheel.x, y: this.rearWheel.y },
                rotation: this.rearWheel.rotation
            },
            front: {
                position: { x: this.frontWheel.x, y: this.frontWheel.y },
                rotation: this.frontWheel.rotation
            }
        };
    }
}

class Terrain {
    constructor() {
        this.points = [];
        this.offset = 0;
        this.segmentWidth = 60;
        this.generate();
    }

    generate() {
        const requiredWidth = canvasWidth * 3;
        const numPoints = Math.ceil(requiredWidth / this.segmentWidth) + 2;

        this.points = [];
        let y = canvasHeight * 0.6;

        for (let i = 0; i < numPoints; i++) {
            const x = i * this.segmentWidth;

            if (i > 0) {
                const variation = (Math.random() - 0.5) * 100;
                y = clamp(y + variation, canvasHeight * 0.3, canvasHeight * 0.8);
            }

            this.points.push({ x, y });
        }
    }

    getYAtX(x) {
        const adjustedX = x + this.offset;

        if (adjustedX <= this.points[0].x) {
            return this.points[0].y;
        }

        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];

            if (adjustedX >= p1.x && adjustedX <= p2.x) {
                const t = (adjustedX - p1.x) / (p2.x - p1.x);
                return p1.y + (p2.y - p1.y) * t;
            }
        }

        return this.points[this.points.length - 1].y;
    }

    update(distance) {
        this.offset = distance;

        while (this.offset > this.segmentWidth) {
            this.offset -= this.segmentWidth;
            this.points.shift();

            const lastPoint = this.points[this.points.length - 1];
            const variation = (Math.random() - 0.5) * 100;
            const newY = clamp(lastPoint.y + variation, canvasHeight * 0.3, canvasHeight * 0.8);

            this.points.push({
                x: lastPoint.x + this.segmentWidth,
                y: newY
            });
        }
    }

    draw() {
        ctx.fillStyle = '#6ab04c';
        ctx.strokeStyle = '#4a7c2a';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(0, canvasHeight);

        for (const point of this.points) {
            ctx.lineTo(point.x - this.offset, point.y);
        }

        ctx.lineTo(canvasWidth, canvasHeight);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#8b6914';
        for (let i = 0; i < this.points.length - 1; i++) {
            const p = this.points[i];
            const screenX = p.x - this.offset;

            if (screenX > -120 && screenX < canvasWidth + 120) {
                ctx.fillRect(screenX - 2, p.y, 4, canvasHeight - p.y);
            }
        }
    }
}

class Vehicle {
    constructor(x, y) {
        this.physics = new VehiclePhysics(x, y, PHYSICS_CONFIG);
        this.width = PHYSICS_CONFIG.chassisWidth;
        this.height = PHYSICS_CONFIG.chassisHeight;
        this.wheelRadius = PHYSICS_CONFIG.wheelRadius;

        const chassisInfo = this.physics.getChassisInfo();
        this.x = chassisInfo.x;
        this.y = chassisInfo.y;
        this.vx = chassisInfo.vx;
        this.vy = chassisInfo.vy;
        this.rotation = chassisInfo.angle;

        const wheelStates = this.physics.getWheelStates();
        this.rearWheelState = wheelStates.rear;
        this.frontWheelState = wheelStates.front;
    }

    computeControls() {
        const hasFuel = game.fuel > 0;
        const accelerating = keys.up && hasFuel;
        const reversing = keys.down && !accelerating && hasFuel;
        const braking = keys.down && accelerating;

        let torque = 0;
        let consumeFuel = false;

        if (accelerating) {
            torque += 1;
            consumeFuel = true;
        }

        if (reversing) {
            torque -= 0.65;
            consumeFuel = true;
        }

        return {
            torque: clamp(torque, -1, 1),
            brake: braking,
            consumeFuel
        };
    }

    update(terrain) {
        const controlIntent = this.computeControls();
        let torque = controlIntent.torque;
        const brake = controlIntent.brake;

        if (controlIntent.consumeFuel && game.fuel > 0) {
            game.consumeFuel();
        }

        if (game.fuel <= 0) {
            torque = 0;
        }

        this.physics.step(terrain, {
            torque,
            brake
        });

        const chassisInfo = this.physics.getChassisInfo();
        this.x = chassisInfo.x;
        this.y = chassisInfo.y;
        this.vx = chassisInfo.vx;
        this.vy = chassisInfo.vy;
        this.rotation = chassisInfo.angle;

        const wheelStates = this.physics.getWheelStates();
        this.rearWheelState = wheelStates.rear;
        this.frontWheelState = wheelStates.front;

        if (this.physics.isFlipped() || this.y > canvasHeight + 120) {
            game.gameOver();
        }
    }

    draw(cameraOffset) {
        const screenX = this.x - cameraOffset;

        ctx.save();
        ctx.translate(screenX, this.y);
        ctx.rotate(this.rotation);

        ctx.fillStyle = '#e74c3c';
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(-this.width / 2, -10);
        ctx.lineTo(this.width / 2, -10);
        ctx.lineTo(this.width / 2 - 5, 10);
        ctx.lineTo(-this.width / 2 + 5, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#3498db';
        ctx.fillRect(-20, -20, 30, 15);
        ctx.strokeRect(-20, -20, 30, 15);

        const rearAnchorWorld = this.physics.getAnchorWorld(this.physics.rearAnchor);
        const frontAnchorWorld = this.physics.getAnchorWorld(this.physics.frontAnchor);

        ctx.restore();

        ctx.save();
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(rearAnchorWorld.x - cameraOffset, rearAnchorWorld.y);
        ctx.lineTo(this.rearWheelState.position.x - cameraOffset, this.rearWheelState.position.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(frontAnchorWorld.x - cameraOffset, frontAnchorWorld.y);
        ctx.lineTo(this.frontWheelState.position.x - cameraOffset, this.frontWheelState.position.y);
        ctx.stroke();

        ctx.restore();

        this.drawWheel(
            this.rearWheelState.position.x - cameraOffset,
            this.rearWheelState.position.y,
            this.rearWheelState.rotation
        );

        this.drawWheel(
            this.frontWheelState.position.x - cameraOffset,
            this.frontWheelState.position.y,
            this.frontWheelState.rotation
        );
    }

    drawWheel(x, y, rotation) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        ctx.fillStyle = '#2c3e50';
        ctx.strokeStyle = '#1a252f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.wheelRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#7f8c8d';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI * 2 * i) / 6;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(angle) * this.wheelRadius * 0.7, Math.sin(angle) * this.wheelRadius * 0.7);
            ctx.stroke();
        }

        ctx.restore();
    }
}

class Pickup {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.collected = false;
        this.radius = 20;
        this.bounce = 0;
        this.bounceSpeed = 0.1;
    }

    update() {
        this.bounce += this.bounceSpeed;
    }

    draw(cameraOffset) {
        if (this.collected) {
            return;
        }

        const screenX = this.x - cameraOffset;
        const bobbing = Math.sin(this.bounce) * 5;

        ctx.save();
        ctx.translate(screenX, this.y + bobbing);

        ctx.lineWidth = 2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (this.type === 'fuel') {
            ctx.fillStyle = '#f39c12';
            ctx.strokeStyle = '#d68910';
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#2c3e50';
            ctx.font = 'bold 16px Arial';
            ctx.fillText('⛽', 0, 0);
        } else {
            ctx.fillStyle = '#f1c40f';
            ctx.strokeStyle = '#f39c12';
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#d68910';
            ctx.font = 'bold 20px Arial';
            ctx.fillText('$', 0, 0);
        }

        ctx.restore();
    }

    checkCollision(vehicle) {
        if (this.collected) {
            return false;
        }

        const dx = this.x - vehicle.x;
        const dy = this.y - vehicle.y;
        const distance = Math.hypot(dx, dy);

        if (distance < this.radius + 30) {
            this.collected = true;
            return true;
        }

        return false;
    }
}

class Game {
    constructor() {
        this.terrain = null;
        this.vehicle = null;
        this.pickups = [];
        this.fuel = MAX_FUEL;
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.maxDistance = 0;
        this.gameRunning = false;
        this.lastPickupSpawn = 0;
        this.cameraOffset = 0;
    }

    init() {
        this.terrain = new Terrain();
        this.vehicle = new Vehicle(canvasWidth / 4, canvasHeight / 2);
        this.pickups = [];
        this.fuel = MAX_FUEL;
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.maxDistance = 0;
        this.lastPickupSpawn = 0;
        this.cameraOffset = 0;
        this.gameRunning = true;

        this.spawnInitialPickups();
        this.updateHUD();
    }

    spawnInitialPickups() {
        for (let i = 1; i <= 20; i++) {
            const spawnX = i * 300 + Math.random() * 120;
            const spawnY = this.terrain.getYAtX(spawnX) - 60 - Math.random() * 40;
            const type = Math.random() < 0.3 ? 'fuel' : 'coin';
            this.pickups.push(new Pickup(spawnX, spawnY, type));
            this.lastPickupSpawn = Math.max(this.lastPickupSpawn, spawnX);
        }
    }

    spawnPickupIfNeeded() {
        if (!this.vehicle) {
            return;
        }

        const spawnThreshold = this.lastPickupSpawn - this.cameraOffset < 800;
        if (!spawnThreshold) {
            return;
        }

        const spawnX = this.lastPickupSpawn + 300 + Math.random() * 120;
        const spawnY = this.terrain.getYAtX(spawnX) - 60 - Math.random() * 40;
        const type = Math.random() < 0.3 ? 'fuel' : 'coin';
        this.pickups.push(new Pickup(spawnX, spawnY, type));
        this.lastPickupSpawn = spawnX;
    }

    consumeFuel() {
        if (this.gameRunning) {
            this.fuel = Math.max(0, this.fuel - FUEL_CONSUMPTION_RATE);
            if (this.fuel <= 0) {
                this.gameOver();
            }
        }
    }

    update() {
        if (!this.gameRunning || !this.vehicle || !this.terrain) {
            return;
        }

        this.vehicle.update(this.terrain);

        this.cameraOffset = Math.max(0, this.vehicle.x - canvasWidth / 4);
        this.terrain.update(this.cameraOffset);

        this.distance = Math.max(0, this.vehicle.x - canvasWidth / 4);
        this.maxDistance = Math.max(this.maxDistance, this.distance);

        for (const pickup of this.pickups) {
            pickup.update();

            if (pickup.checkCollision(this.vehicle)) {
                if (pickup.type === 'fuel') {
                    this.fuel = Math.min(MAX_FUEL, this.fuel + REFUEL_AMOUNT);
                } else {
                    this.coins += 1;
                }
            }
        }

        this.spawnPickupIfNeeded();
        this.pickups = this.pickups.filter((pickup) => !pickup.collected && pickup.x > this.cameraOffset - 200);

        this.score = Math.floor(this.distance * DISTANCE_SCORE_MULTIPLIER) + this.coins * COIN_VALUE;
        this.updateHUD();
    }

    draw() {
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        gradient.addColorStop(0, '#87ceeb');
        gradient.addColorStop(0.45, '#74b9ff');
        gradient.addColorStop(1, '#4e73c2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        if (!this.terrain || !this.vehicle) {
            return;
        }

        ctx.save();
        this.terrain.draw();

        for (const pickup of this.pickups) {
            pickup.draw(this.cameraOffset);
        }

        this.vehicle.draw(this.cameraOffset);
        ctx.restore();
    }

    updateHUD() {
        const fuelPercentage = (this.fuel / MAX_FUEL) * 100;
        fuelBarEl.style.width = `${fuelPercentage}%`;
        fuelTextEl.textContent = `${Math.floor(fuelPercentage)}%`;

        if (fuelPercentage > 50) {
            fuelBarEl.style.background = 'linear-gradient(90deg, #7fffd4 0%, #72efdd 60%, #48cae4 100%)';
        } else if (fuelPercentage > 20) {
            fuelBarEl.style.background = 'linear-gradient(90deg, #ff9f43 0%, #ffa502 60%, #ff6348 100%)';
        } else {
            fuelBarEl.style.background = 'linear-gradient(90deg, #ff6b6b 0%, #ee5a6f 60%, #c44569 100%)';
        }

        distanceTextEl.textContent = `${Math.floor(this.distance)}m`;
        coinTextEl.textContent = this.coins;
        scoreTextEl.textContent = this.score;
    }

    gameOver() {
        if (!this.gameRunning) {
            return;
        }

        this.gameRunning = false;

        finalDistanceEl.textContent = Math.floor(this.distance);
        finalCoinsEl.textContent = this.coins;
        finalScoreEl.textContent = this.score;

        gameOverMenu.classList.add('active');
    }

    restart() {
        gameOverMenu.classList.remove('active');
        this.init();
    }

    start() {
        startMenu.classList.remove('active');
        gameContainer.classList.remove('hidden');
        this.init();
    }

    showStartMenu() {
        this.gameRunning = false;
        this.terrain = null;
        this.vehicle = null;
        this.pickups = [];

        startMenu.classList.add('active');
        gameOverMenu.classList.remove('active');
        gameContainer.classList.add('hidden');

        this.fuel = MAX_FUEL;
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.updateHUD();
    }
}

const game = new Game();

startButton.addEventListener('click', () => {
    game.start();
});

restartButton.addEventListener('click', () => {
    game.restart();
});

menuButton.addEventListener('click', () => {
    game.showStartMenu();
});

window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        keys.up = true;
        event.preventDefault();
    }

    if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        keys.down = true;
        event.preventDefault();
    }
});

window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        keys.up = false;
    }

    if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        keys.down = false;
    }
});

let activeTouch = null;

canvas.addEventListener('touchstart', (event) => {
    if (event.touches.length === 0) {
        return;
    }

    activeTouch = event.touches[0].identifier;
    const touchY = event.touches[0].clientY;

    if (touchY < canvasHeight / 2) {
        keys.up = true;
        keys.down = false;
    } else {
        keys.down = true;
        keys.up = false;
    }

    event.preventDefault();
}, { passive: false });

canvas.addEventListener('touchmove', (event) => {
    if (activeTouch == null) {
        return;
    }

    const touch = Array.from(event.touches).find((t) => t.identifier === activeTouch);
    if (!touch) {
        return;
    }

    if (touch.clientY < canvasHeight / 2) {
        keys.up = true;
        keys.down = false;
    } else {
        keys.down = true;
        keys.up = false;
    }

    event.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', (event) => {
    const endedTouch = Array.from(event.changedTouches).some((t) => t.identifier === activeTouch);
    if (endedTouch) {
        keys.up = false;
        keys.down = false;
        activeTouch = null;
    }
});

function gameLoop() {
    game.update();
    game.draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();

game.showStartMenu();
