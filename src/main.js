import './styles/main.css';

import { Game } from './game/Game.js';
import { InputManager } from './game/controls/InputManager.js';
import { HudManager } from './ui/HudManager.js';
import { MenuManager } from './ui/MenuManager.js';
import { spriteManifest, soundManifest } from './assets/index.js';

const canvas = document.getElementById('gameCanvas');
const inputManager = new InputManager(canvas);
const hudManager = new HudManager();
const menuManager = new MenuManager();

const game = new Game(canvas, inputManager, hudManager, menuManager, {
  soundManifest
});

// Expose assets manifest for debugging and future use
window.__HCR_ASSETS__ = { spriteManifest };

const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const menuButton = document.getElementById('menuButton');

startButton.addEventListener('click', () => game.start());
restartButton.addEventListener('click', () => game.restart());
menuButton.addEventListener('click', () => game.showStartMenu());

function gameLoop() {
  game.update();
  game.draw();
  requestAnimationFrame(gameLoop);
}

gameLoop();

game.showStartMenu();
