import { MAX_FUEL } from '../game/utils/constants.js';

export class HudManager {
  constructor() {
    this.fuelBarEl = document.getElementById('fuelBar');
    this.fuelTextEl = document.getElementById('fuelText');
    this.distanceTextEl = document.getElementById('distanceText');
    this.coinTextEl = document.getElementById('coinText');
    this.scoreTextEl = document.getElementById('scoreText');
  }

  updateFuel(fuel) {
    const fuelPercentage = (fuel / MAX_FUEL) * 100;
    this.fuelBarEl.style.width = `${fuelPercentage}%`;
    this.fuelTextEl.textContent = `${Math.floor(fuelPercentage)}%`;

    if (fuelPercentage > 50) {
      this.fuelBarEl.style.background = 'linear-gradient(90deg, #7fffd4 0%, #72efdd 60%, #48cae4 100%)';
    } else if (fuelPercentage > 20) {
      this.fuelBarEl.style.background = 'linear-gradient(90deg, #ff9f43 0%, #ffa502 60%, #ff6348 100%)';
    } else {
      this.fuelBarEl.style.background = 'linear-gradient(90deg, #ff6b6b 0%, #ee5a6f 60%, #c44569 100%)';
    }
  }

  updateDistance(distance) {
    this.distanceTextEl.textContent = `${Math.floor(distance)}m`;
  }

  updateCoins(coins) {
    this.coinTextEl.textContent = coins;
  }

  updateScore(score) {
    this.scoreTextEl.textContent = score;
  }

  updateAll(fuel, distance, coins, score) {
    this.updateFuel(fuel);
    this.updateDistance(distance);
    this.updateCoins(coins);
    this.updateScore(score);
  }
}
