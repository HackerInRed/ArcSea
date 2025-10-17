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
let game = null;

const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    GAME_OVER: 'game_over'
};

function resizeCanvas() {
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    if (game) {
        game.handleResize();
    }
}

window.addEventListener('resize', () => {
    resizeCanvas();
});

resizeCanvas();

const TARGET_FPS = 60;
const FRAME_TIME = 1 / TARGET_FPS;
const GRAVITY = 2160;
const MAX_FUEL = 100;
const FUEL_CONSUMPTION_RATE = 9;
const REFUEL_AMOUNT = 40;
const COIN_VALUE = 10;
const DISTANCE_SCORE_MULTIPLIER = 1;
const MAX_FORWARD_SPEED = 720;
const MAX_REVERSE_SPEED = -360;
const ACCELERATION_FORCE = 1080;
const BRAKE_FORCE = 720;
const FRICTION_MULTIPLIER = 0.98;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

class InputManager {
    constructor() {
        this.throttle = 0;
        this.brake = 0;
        this.keys = {};
        this.activeTouch = null;
        
        this.setupKeyboardListeners();
        this.setupTouchListeners();
    }

    setupKeyboardListeners() {
        window.addEventListener('keydown', (event) => {
            const key = event.key;
            if (key === 'ArrowUp' || key === 'ArrowRight' || key === 'w' || key === 'W' || key === 'd' || key === 'D') {
                this.keys.accelerate = true;
                event.preventDefault();
            }
            if (key === 'ArrowDown' || key === 'ArrowLeft' || key === 's' || key === 'S' || key === 'a' || key === 'A') {
                this.keys.decelerate = true;
                event.preventDefault();
            }
        });

        window.addEventListener('keyup', (event) => {
            const key = event.key;
            if (key === 'ArrowUp' || key === 'ArrowRight' || key === 'w' || key === 'W' || key === 'd' || key === 'D') {
                this.keys.accelerate = false;
            }
            if (key === 'ArrowDown' || key === 'ArrowLeft' || key === 's' || key === 'S' || key === 'a' || key === 'A') {
                this.keys.decelerate = false;
            }
        });
    }

    setupTouchListeners() {
        canvas.addEventListener('touchstart', (event) => {
            if (event.touches.length === 0) {
                return;
            }

            this.activeTouch = event.touches[0].identifier;
            const touchY = event.touches[0].clientY;

            if (touchY < canvasHeight / 2) {
                this.keys.accelerate = true;
                this.keys.decelerate = false;
            } else {
                this.keys.decelerate = true;
                this.keys.accelerate = false;
            }

            event.preventDefault();
        }, { passive: false });

        canvas.addEventListener('touchmove', (event) => {
            if (this.activeTouch == null) {
                return;
            }

            const touch = Array.from(event.touches).find((t) => t.identifier === this.activeTouch);
            if (!touch) {
                return;
            }

            if (touch.clientY < canvasHeight / 2) {
                this.keys.accelerate = true;
                this.keys.decelerate = false;
            } else {
                this.keys.decelerate = true;
                this.keys.accelerate = false;
            }

            event.preventDefault();
        }, { passive: false });

        canvas.addEventListener('touchend', (event) => {
            const endedTouch = Array.from(event.changedTouches).some((t) => t.identifier === this.activeTouch);
            if (endedTouch) {
                this.keys.accelerate = false;
                this.keys.decelerate = false;
                this.activeTouch = null;
            }
        });
    }

    update(deltaTime) {
        const accelerationSpeed = 3.5;
        const decelerationSpeed = 5;

        if (this.keys.accelerate) {
            this.throttle = Math.min(1, this.throttle + accelerationSpeed * deltaTime);
        } else {
            this.throttle = Math.max(0, this.throttle - decelerationSpeed * deltaTime);
        }

        if (this.keys.decelerate) {
            this.brake = Math.min(1, this.brake + accelerationSpeed * deltaTime);
        } else {
            this.brake = Math.max(0, this.brake - decelerationSpeed * deltaTime);
        }
    }

    reset() {
        this.throttle = 0;
        this.brake = 0;
        this.keys = {};
    }
}

class ParallaxBackground {
    constructor() {
        this.layers = [
            {
                speed: 0.05,
                baseRatio: 0.55,
                amplitudeRatio: 0.08,
                frequency: 0.0013,
                color: 'rgba(40, 60, 120, 0.35)'
            },
            {
                speed: 0.12,
                baseRatio: 0.65,
                amplitudeRatio: 0.1,
                frequency: 0.0018,
                color: 'rgba(70, 90, 140, 0.3)'
            },
            {
                speed: 0.25,
                baseRatio: 0.78,
                amplitudeRatio: 0.12,
                frequency: 0.0024,
                color: 'rgba(90, 120, 150, 0.25)'
            }
        ];
        this.clouds = [];
        this.rebuildClouds();
    }

    rebuildClouds() {
        this.clouds = [];
        const cloudCount = Math.max(6, Math.floor(canvasWidth / 180));
        for (let i = 0; i < cloudCount; i++) {
            this.clouds.push({
                x: Math.random() * (canvasWidth + 400) - 200,
                y: Math.random() * canvasHeight * 0.25 + canvasHeight * 0.05,
                scale: 0.6 + Math.random() * 0.9,
                drift: 10 + Math.random() * 20,
                parallax: 0.04 + Math.random() * 0.05
            });
        }
    }

    resize() {
        this.rebuildClouds();
    }

    draw(cameraOffset, elapsedTime) {
        const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        gradient.addColorStop(0, '#87ceeb');
        gradient.addColorStop(0.45, '#74b9ff');
        gradient.addColorStop(1, '#4e73c2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        this.drawClouds(cameraOffset, elapsedTime);

        for (const layer of this.layers) {
            this.drawLayer(layer, cameraOffset, elapsedTime);
        }
    }

    drawClouds(cameraOffset, elapsedTime) {
        const wrapWidth = canvasWidth + 400;
        for (const cloud of this.clouds) {
            const travel = cloud.x + elapsedTime * cloud.drift - cameraOffset * cloud.parallax;
            let drawX = ((travel % wrapWidth) + wrapWidth) % wrapWidth - 200;

            const size = cloud.scale * 40;
            const centerY = cloud.y;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.beginPath();
            ctx.arc(drawX, centerY, size, 0, Math.PI * 2);
            ctx.arc(drawX + size * 0.8, centerY + size * 0.1, size * 0.75, 0, Math.PI * 2);
            ctx.arc(drawX + size * 1.6, centerY - size * 0.05, size * 0.85, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawLayer(layer, cameraOffset, elapsedTime) {
        const baseY = canvasHeight * layer.baseRatio;
        const amplitude = canvasHeight * layer.amplitudeRatio;
        const frequency = layer.frequency;
        const step = 16;

        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(-step, canvasHeight);

        for (let x = -step; x <= canvasWidth + step; x += step) {
            const worldX = x + cameraOffset * layer.speed;
            const y = baseY
                + Math.sin(worldX * frequency) * amplitude
                + Math.cos(worldX * frequency * 0.5 + elapsedTime * layer.speed) * amplitude * 0.35;
            ctx.lineTo(x, y);
        }

        ctx.lineTo(canvasWidth + step, canvasHeight);
        ctx.closePath();
        ctx.fill();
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
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.rotation = 0;
        this.width = 80;
        this.height = 40;
        this.wheelRadius = 15;
        this.rearWheelRotation = 0;
        this.frontWheelRotation = 0;
    }

    update(terrain, input, deltaTime, hasFuel) {
        if (input.throttle > 0 && hasFuel) {
            this.vx += ACCELERATION_FORCE * input.throttle * deltaTime;
        }

        if (input.brake > 0) {
            this.vx -= BRAKE_FORCE * input.brake * deltaTime;
        }

        this.vx *= Math.pow(FRICTION_MULTIPLIER, deltaTime * TARGET_FPS);
        this.vx = clamp(this.vx, MAX_REVERSE_SPEED, MAX_FORWARD_SPEED);

        this.vy += GRAVITY * deltaTime;

        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        const rearWheelX = this.x - this.width / 2 + 15;
        const frontWheelX = this.x + this.width / 2 - 15;

        const rearGroundY = terrain.getYAtX(rearWheelX) - this.wheelRadius;
        const frontGroundY = terrain.getYAtX(frontWheelX) - this.wheelRadius;

        const rearTouching = this.y >= rearGroundY;
        const frontTouching = this.y >= frontGroundY;

        if (rearTouching || frontTouching) {
            if (rearTouching) {
                this.y = rearGroundY;
                this.vy = Math.max(0, this.vy * 0.25);
            }

            if (frontTouching) {
                this.y = frontGroundY;
                this.vy = Math.max(0, this.vy * 0.25);
            }

            const targetRotation = Math.atan2(frontGroundY - rearGroundY, this.width - 30);
            this.rotation += (targetRotation - this.rotation) * 0.15 * deltaTime * TARGET_FPS;
        } else {
            this.rotation += (this.vx * deltaTime) * 0.008;
        }

        if (this.vx !== 0) {
            const distanceTravelled = this.vx * deltaTime;
            const wheelDelta = distanceTravelled * 0.15;
            this.rearWheelRotation += wheelDelta;
            this.frontWheelRotation += wheelDelta;
        }

        if (this.y > canvasHeight + 120 || this.rotation > Math.PI / 2 || this.rotation < -Math.PI / 2) {
            return true;
        }

        return false;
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

        ctx.restore();

        this.drawWheel(screenX - this.width / 2 + 15, this.y, this.rearWheelRotation);
        this.drawWheel(screenX + this.width / 2 - 15, this.y, this.frontWheelRotation);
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

    update(deltaTime) {
        this.bounce += this.bounceSpeed * deltaTime * TARGET_FPS;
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
        this.state = GameState.MENU;
        this.input = new InputManager();
        this.background = new ParallaxBackground();
        this.terrain = null;
        this.vehicle = null;
        this.pickups = [];
        this.fuel = MAX_FUEL;
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.maxDistance = 0;
        this.lastPickupSpawn = 0;
        this.cameraOffset = 0;
        this.elapsedTime = 0;
    }

    handleResize() {
        this.background.resize();
        if (this.terrain) {
            this.terrain.generate();
        }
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
        this.elapsedTime = 0;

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

    consumeFuel(throttle, deltaTime) {
        if (this.state === GameState.PLAYING && throttle > 0) {
            this.fuel = Math.max(0, this.fuel - FUEL_CONSUMPTION_RATE * throttle * deltaTime);
            if (this.fuel <= 0) {
                this.gameOver();
            }
        }
    }

    update(deltaTime) {
        this.input.update(deltaTime);
        this.elapsedTime += deltaTime;

        if (this.state !== GameState.PLAYING) {
            return;
        }

        if (!this.vehicle || !this.terrain) {
            return;
        }

        const hasFuel = this.fuel > 0;
        const crashed = this.vehicle.update(this.terrain, this.input, deltaTime, hasFuel);
        
        if (crashed) {
            this.gameOver();
            return;
        }

        this.cameraOffset = Math.max(0, this.vehicle.x - canvasWidth / 4);
        this.terrain.update(this.cameraOffset);

        this.distance = Math.max(0, this.vehicle.x - canvasWidth / 4);
        this.maxDistance = Math.max(this.maxDistance, this.distance);

        for (const pickup of this.pickups) {
            pickup.update(deltaTime);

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

        this.consumeFuel(this.input.throttle, deltaTime);

        this.score = Math.floor(this.distance * DISTANCE_SCORE_MULTIPLIER) + this.coins * COIN_VALUE;
        this.updateHUD();
    }

    draw() {
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        this.background.draw(this.cameraOffset, this.elapsedTime);

        if (this.state !== GameState.PLAYING || !this.terrain || !this.vehicle) {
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
        if (this.state !== GameState.PLAYING) {
            return;
        }

        this.setState(GameState.GAME_OVER);

        finalDistanceEl.textContent = Math.floor(this.distance);
        finalCoinsEl.textContent = this.coins;
        finalScoreEl.textContent = this.score;

        gameOverMenu.classList.add('active');
    }

    restart() {
        gameOverMenu.classList.remove('active');
        this.setState(GameState.PLAYING);
        this.input.reset();
        this.init();
    }

    start() {
        startMenu.classList.remove('active');
        gameContainer.classList.remove('hidden');
        this.setState(GameState.PLAYING);
        this.input.reset();
        this.init();
    }

    showStartMenu() {
        this.setState(GameState.MENU);
        this.terrain = null;
        this.vehicle = null;
        this.pickups = [];
        this.input.reset();

        startMenu.classList.add('active');
        gameOverMenu.classList.remove('active');
        gameContainer.classList.add('hidden');

        this.fuel = MAX_FUEL;
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.updateHUD();
    }

    setState(newState) {
        this.state = newState;
    }
}

game = new Game();

startButton.addEventListener('click', () => {
    game.start();
});

restartButton.addEventListener('click', () => {
    game.restart();
});

menuButton.addEventListener('click', () => {
    game.showStartMenu();
});

let lastTimestamp = performance.now();

function gameLoop(timestamp) {
    const deltaTime = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;

    game.update(deltaTime);
    game.draw();

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

game.showStartMenu();
