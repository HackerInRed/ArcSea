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

const GRAVITY = 0.6;
const MAX_FUEL = 100;
const FUEL_CONSUMPTION_RATE = 0.15;
const REFUEL_AMOUNT = 40;
const COIN_VALUE = 10;
const DISTANCE_SCORE_MULTIPLIER = 1;

const keys = {
    up: false,
    down: false
};

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function smoothStep(t) {
    return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

class ProceduralNoise {
    constructor(seed = 1337) {
        this.seed = (Math.floor(seed) || 1337) >>> 0;
    }

    hash(x) {
        let h = (x ^ this.seed) >>> 0;
        h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
        h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
        h ^= h >>> 16;
        return (h >>> 0) / 4294967295;
    }

    noise(x) {
        const xi = Math.floor(x);
        const xf = x - xi;
        const v1 = this.hash(xi);
        const v2 = this.hash(xi + 1);
        return lerp(v1, v2, smoothStep(xf));
    }

    octaveNoise(x, octaves, persistence, scale) {
        let total = 0;
        let amplitude = 1;
        let frequency = scale;
        let maxValue = 0;

        for (let i = 0; i < octaves; i++) {
            total += this.noise(x * frequency) * amplitude;
            maxValue += amplitude;
            amplitude *= persistence;
            frequency *= 2;
        }

        if (maxValue === 0) {
            return 0;
        }

        return total / maxValue;
    }
}

class Terrain {
    constructor() {
        this.points = [];
        this.offset = 0;
        this.segmentWidth = 40;
        this.lastGeneratedX = 0;

        const baseSeed = Math.floor(Math.random() * 100000) + 1;
        this.primaryNoise = new ProceduralNoise(baseSeed);
        this.secondaryNoise = new ProceduralNoise(baseSeed * 3 + 17);
        this.detailNoise = new ProceduralNoise(baseSeed * 7 + 41);
        this.slopeNoise = new ProceduralNoise(baseSeed * 5 + 29);

        this.generate();
    }

    getDifficultyParams(worldX) {
        const distance = Math.max(worldX, 0);
        const normalized = clamp(distance / 20000, 0, 1);
        const eased = 1 - Math.pow(1 - normalized, 2);

        const amplitude = lerp(canvasHeight * 0.14, canvasHeight * 0.34, eased);
        const frequency = lerp(0.0014, 0.0036, eased);
        const roughness = lerp(0.46, 0.85, eased);
        const highFrequencyWeight = lerp(0.14, 0.42, eased);
        const slopeStrength = lerp(0.16, 0.52, eased);
        const baseHeightFactor = lerp(0.6, 0.53, eased);
        const valleyDepthFactor = lerp(0.22, 0.34, eased);
        const crestHeightFactor = lerp(0.28, 0.4, eased);

        return {
            amplitude,
            frequency,
            roughness,
            highFrequencyWeight,
            slopeStrength,
            baseHeightFactor,
            valleyDepthFactor,
            crestHeightFactor,
            normalized: eased
        };
    }

    generateTerrainPoint(worldX) {
        const params = this.getDifficultyParams(worldX);
        const baseHeight = canvasHeight * params.baseHeightFactor;

        const largeScale = this.primaryNoise.octaveNoise(worldX * 0.8, 3, 0.58, params.frequency);
        const midScale = this.secondaryNoise.octaveNoise(worldX + 6300, 3, params.roughness, params.frequency * 2.3);
        const fineScale = this.detailNoise.octaveNoise(worldX * 1.4 + 14200, 2, params.roughness * 0.75, params.frequency * 4.7);

        let heightOffset = (largeScale * 2 - 1) * params.amplitude * 0.92;
        heightOffset += (midScale * 2 - 1) * params.amplitude * 0.38 * (0.65 + params.roughness * 0.5);
        heightOffset += (fineScale * 2 - 1) * params.amplitude * params.highFrequencyWeight;

        const slopeTrend = (this.slopeNoise.noise(worldX * params.frequency * 0.22) * 2 - 1) * params.amplitude * params.slopeStrength;
        heightOffset += slopeTrend;

        let y = baseHeight + heightOffset;

        const minFactor = clamp(params.baseHeightFactor - params.valleyDepthFactor, 0.18, 0.7);
        const maxFactor = clamp(params.baseHeightFactor + params.crestHeightFactor, 0.72, 0.95);
        const minY = canvasHeight * minFactor;
        const maxY = canvasHeight * maxFactor;

        return clamp(y, minY, maxY);
    }

    generate() {
        this.points = [];
        this.offset = 0;
        this.lastGeneratedX = 0;

        const requiredWidth = canvasWidth * 3.5;
        const numPoints = Math.ceil(requiredWidth / this.segmentWidth) + 4;

        for (let i = 0; i < numPoints; i++) {
            const worldX = i * this.segmentWidth;
            const y = this.generateTerrainPoint(worldX);
            this.points.push({ x: worldX, y });
            this.lastGeneratedX = worldX;
        }
    }

    extendTo(targetX) {
        const safeTarget = Math.max(targetX, this.lastGeneratedX);
        while (this.lastGeneratedX < safeTarget) {
            const nextX = this.lastGeneratedX + this.segmentWidth;
            const y = this.generateTerrainPoint(nextX);
            this.points.push({ x: nextX, y });
            this.lastGeneratedX = nextX;
        }
    }

    pruneBefore(x) {
        while (this.points.length > 3 && this.points[1].x < x) {
            this.points.shift();
        }
    }

    getYAtX(worldX) {
        this.extendTo(worldX + canvasWidth * 0.5);

        if (worldX <= this.points[0].x) {
            return this.points[0].y;
        }

        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];

            if (worldX >= p1.x && worldX <= p2.x) {
                const t = (worldX - p1.x) / (p2.x - p1.x);
                const smoothT = smoothStep(clamp(t, 0, 1));
                return p1.y + (p2.y - p1.y) * smoothT;
            }
        }

        return this.points[this.points.length - 1].y;
    }

    update(cameraOffset) {
        this.offset = cameraOffset;
        const aheadX = cameraOffset + canvasWidth * 2.5;
        this.extendTo(aheadX);

        const pruneThreshold = cameraOffset - canvasWidth * 1.5;
        this.pruneBefore(pruneThreshold);
    }

    draw() {
        const difficultyRatio = clamp(this.offset / 8000, 0, 1);

        const baseGrass = { r: 106, g: 176, b: 76 };
        const advancedGrass = { r: 84, g: 140, b: 58 };
        const r = Math.round(lerp(baseGrass.r, advancedGrass.r, difficultyRatio));
        const g = Math.round(lerp(baseGrass.g, advancedGrass.g, difficultyRatio));
        const b = Math.round(lerp(baseGrass.b, advancedGrass.b, difficultyRatio));

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.strokeStyle = '#3f6e24';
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

        ctx.fillStyle = 'rgba(139, 105, 20, 0.85)';
        for (let i = 0; i < this.points.length - 1; i += 2) {
            const point = this.points[i];
            const screenX = point.x - this.offset;

            if (screenX > -120 && screenX < canvasWidth + 120) {
                ctx.fillRect(screenX - 2, point.y, 4, canvasHeight - point.y);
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

    update(terrain) {
        if (keys.up && game.fuel > 0) {
            this.vx += 0.3;
            game.consumeFuel();
        }

        if (keys.down) {
            this.vx -= 0.2;
        }

        this.vx *= 0.98;
        this.vx = clamp(this.vx, -8, 12);

        this.vy += GRAVITY;

        this.x += this.vx;
        this.y += this.vy;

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
            this.rotation += (targetRotation - this.rotation) * 0.15;
        } else {
            this.rotation += this.vx * 0.008;
        }

        if (this.vx !== 0) {
            const wheelDelta = this.vx * 0.15;
            this.rearWheelRotation += wheelDelta;
            this.frontWheelRotation += wheelDelta;
        }

        if (this.y > canvasHeight + 120 || this.rotation > Math.PI / 2 || this.rotation < -Math.PI / 2) {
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
