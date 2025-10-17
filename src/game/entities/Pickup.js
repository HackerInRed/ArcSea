export class Pickup {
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

  draw(ctx, cameraOffset) {
    if (this.collected) return;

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
    if (this.collected) return false;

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
