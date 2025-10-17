import { Terrain } from './entities/Terrain.js';
import { Vehicle } from './entities/Vehicle.js';
import { Pickup } from './entities/Pickup.js';
import { MAX_FUEL, FUEL_CONSUMPTION_RATE, REFUEL_AMOUNT, COIN_VALUE, DISTANCE_SCORE_MULTIPLIER } from './utils/constants.js';

export class Game {
  constructor(canvas, inputManager, hudManager, menuManager, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.inputManager = inputManager;
    this.hudManager = hudManager;
    this.menuManager = menuManager;
    this.soundManifest = options.soundManifest ?? null;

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
    this.soundVolume = options.soundVolume ?? 0.8;

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    
    if (this.terrain) {
      this.terrain.setDimensions(this.canvas.width, this.canvas.height);
    }
  }

  init() {
    this.terrain = new Terrain({
      width: this.canvas.width,
      height: this.canvas.height
    });
    this.vehicle = new Vehicle(this.canvas.width / 4, this.canvas.height / 2);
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
    this.hudManager.updateAll(this.fuel, this.distance, this.coins, this.score);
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
    if (!this.vehicle) return;

    const spawnThreshold = this.lastPickupSpawn - this.cameraOffset < 800;
    if (!spawnThreshold) return;

    const spawnX = this.lastPickupSpawn + 300 + Math.random() * 120;
    const spawnY = this.terrain.getYAtX(spawnX) - 60 - Math.random() * 40;
    const type = Math.random() < 0.3 ? 'fuel' : 'coin';
    this.pickups.push(new Pickup(spawnX, spawnY, type));
    this.lastPickupSpawn = spawnX;
  }

  playSound(type) {
    if (!this.soundManifest) {
      return;
    }

    const factory = this.soundManifest[type];
    if (typeof factory !== 'function') {
      return;
    }

    const audio = factory();
    if (!audio) {
      return;
    }

    audio.volume = this.soundVolume;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }

  consumeFuel() {
    if (this.gameRunning && this.fuel > 0) {
      this.fuel = Math.max(0, this.fuel - FUEL_CONSUMPTION_RATE);
      if (this.fuel <= 0) {
        this.gameOver();
        return false;
      }
      return true;
    }
    return false;
  }

  update() {
    if (!this.gameRunning || !this.vehicle || !this.terrain) return;

    this.vehicle.update(
      this.terrain,
      this.inputManager,
      () => this.consumeFuel(),
      () => this.gameOver(),
      this.canvas.height
    );

    this.cameraOffset = Math.max(0, this.vehicle.x - this.canvas.width / 4);
    this.terrain.update(this.cameraOffset);

    this.distance = Math.max(0, this.vehicle.x - this.canvas.width / 4);
    this.maxDistance = Math.max(this.maxDistance, this.distance);

    for (const pickup of this.pickups) {
      pickup.update();

      if (pickup.checkCollision(this.vehicle)) {
        if (pickup.type === 'fuel') {
          this.fuel = Math.min(MAX_FUEL, this.fuel + REFUEL_AMOUNT);
          this.playSound('fuel');
        } else {
          this.coins += 1;
          this.playSound('coin');
        }
      }
    }

    this.spawnPickupIfNeeded();
    this.pickups = this.pickups.filter(
      pickup => !pickup.collected && pickup.x > this.cameraOffset - 200
    );

    this.score = Math.floor(this.distance * DISTANCE_SCORE_MULTIPLIER) + this.coins * COIN_VALUE;
    this.hudManager.updateAll(this.fuel, this.distance, this.coins, this.score);
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    gradient.addColorStop(0, '#87ceeb');
    gradient.addColorStop(0.45, '#74b9ff');
    gradient.addColorStop(1, '#4e73c2');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (!this.terrain || !this.vehicle) return;

    this.ctx.save();
    this.terrain.draw(this.ctx, this.canvas.width, this.canvas.height);

    for (const pickup of this.pickups) {
      pickup.draw(this.ctx, this.cameraOffset);
    }

    this.vehicle.draw(this.ctx, this.cameraOffset);
    this.ctx.restore();
  }

  gameOver() {
    if (!this.gameRunning) return;

    this.gameRunning = false;

    document.getElementById('finalDistance').textContent = Math.floor(this.distance);
    document.getElementById('finalCoins').textContent = this.coins;
    document.getElementById('finalScore').textContent = this.score;

    this.menuManager.showGameOver();
  }

  restart() {
    this.menuManager.showGame();
    this.init();
  }

  start() {
    this.menuManager.showGame();
    this.init();
  }

  showStartMenu() {
    this.gameRunning = false;
    this.terrain = null;
    this.vehicle = null;
    this.pickups = [];

    this.fuel = MAX_FUEL;
    this.distance = 0;
    this.coins = 0;
    this.score = 0;
    this.hudManager.updateAll(this.fuel, this.distance, this.coins, this.score);

    this.menuManager.showStartMenu();
  }
}
