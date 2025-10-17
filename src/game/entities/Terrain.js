import { clamp } from '../utils/math.js';

export class Terrain {
  constructor({ width, height, segmentWidth = 60 }) {
    this.segmentWidth = segmentWidth;
    this.width = width;
    this.height = height;
    this.points = [];
    this.offset = 0;
    this.generate();
  }

  setDimensions(width, height) {
    this.width = width;
    this.height = height;
    this.generate();
  }

  generate() {
    const requiredWidth = this.width * 3;
    const numPoints = Math.ceil(requiredWidth / this.segmentWidth) + 2;

    this.points = [];
    let y = this.height * 0.6;

    for (let i = 0; i < numPoints; i++) {
      const x = i * this.segmentWidth;

      if (i > 0) {
        const variation = (Math.random() - 0.5) * 100;
        y = clamp(y + variation, this.height * 0.3, this.height * 0.8);
      }

      this.points.push({ x, y });
    }
  }

  getYAtX(x) {
    const adjustedX = x + this.offset;

    if (adjustedX <= this.points[0].x) return this.points[0].y;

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
      const newY = clamp(lastPoint.y + variation, this.height * 0.3, this.height * 0.8);

      this.points.push({
        x: lastPoint.x + this.segmentWidth,
        y: newY
      });
    }
  }

  draw(ctx, canvasWidth, canvasHeight) {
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
