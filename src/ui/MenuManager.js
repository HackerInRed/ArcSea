export class MenuManager {
  constructor() {
    this.startMenu = document.getElementById('startMenu');
    this.gameContainer = document.getElementById('gameContainer');
    this.gameOverMenu = document.getElementById('gameOverMenu');
  }

  showStartMenu() {
    this.startMenu.classList.add('active');
    this.gameContainer.classList.add('hidden');
    this.gameOverMenu.classList.remove('active');
  }

  showGame() {
    this.startMenu.classList.remove('active');
    this.gameContainer.classList.remove('hidden');
    this.gameOverMenu.classList.remove('active');
  }

  showGameOver() {
    this.gameOverMenu.classList.add('active');
  }
}
