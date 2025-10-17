import { GRAVITY } from '../utils/constants.js';
import { clamp } from '../utils/math.js';

export class Vehicle {
  constructor(x, y, { width = 80, height = 40, wheelRadius = 15 } = {}) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.width = width;
    this.height = height;
    this.wheelRadius = wheelRadius;
    this.rearWheelRotation = 0;
    this.frontWheelRotation = 0;
  }

  update(terrain, inputManager, consumeFuelCallback, gameOverCallback, canvasHeight) {
    if (inputManager.isAccelerating()) {
      if (consumeFuelCallback()) {
        this.vx += 0.3;
      }
    }

    if (inputManager.isBraking()) {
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
      gameOverCallback();
    }
  }

  draw(ctx, cameraOffset) {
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

    this.drawWheel(ctx, screenX - this.width / 2 + 15, this.y, this.rearWheelRotation);
    this.drawWheel(ctx, screenX + this.width / 2 - 15, this.y, this.frontWheelRotation);
  }

  drawWheel(ctx, x, y, rotation) {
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
      ctx.lineTo(
        Math.cos(angle) * this.wheelRadius * 0.7,
        Math.sin(angle) * this.wheelRadius * 0.7
      );
      ctx.stroke();
    }

    ctx.restore();
  }
}
