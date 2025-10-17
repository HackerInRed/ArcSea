export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {
      up: false,
      down: false
    };
    this.activeTouch = null;
    
    this.setupKeyboardListeners();
    this.setupTouchListeners();
  }

  setupKeyboardListeners() {
    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        this.keys.up = true;
        event.preventDefault();
      }

      if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        this.keys.down = true;
        event.preventDefault();
      }
    });

    window.addEventListener('keyup', (event) => {
      if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        this.keys.up = false;
      }

      if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        this.keys.down = false;
      }
    });
  }

  setupTouchListeners() {
    this.canvas.addEventListener('touchstart', (event) => {
      if (event.touches.length === 0) return;

      this.activeTouch = event.touches[0].identifier;
      const touchY = event.touches[0].clientY;

      if (touchY < window.innerHeight / 2) {
        this.keys.up = true;
        this.keys.down = false;
      } else {
        this.keys.down = true;
        this.keys.up = false;
      }

      event.preventDefault();
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (event) => {
      if (this.activeTouch == null) return;

      const touch = Array.from(event.touches).find(t => t.identifier === this.activeTouch);
      if (!touch) return;

      if (touch.clientY < window.innerHeight / 2) {
        this.keys.up = true;
        this.keys.down = false;
      } else {
        this.keys.down = true;
        this.keys.up = false;
      }

      event.preventDefault();
    }, { passive: false });

    this.canvas.addEventListener('touchend', (event) => {
      const endedTouch = Array.from(event.changedTouches).some(t => t.identifier === this.activeTouch);
      if (endedTouch) {
        this.keys.up = false;
        this.keys.down = false;
        this.activeTouch = null;
      }
    });
  }

  isAccelerating() {
    return this.keys.up;
  }

  isBraking() {
    return this.keys.down;
  }
}
