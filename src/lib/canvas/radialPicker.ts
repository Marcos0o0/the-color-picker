/**
 * RadialPickerCanvas — Motor del color picker radial usando Canvas 2D nativo.
 *
 * Componentes visuales:
 *   - Anillo exterior: selector de HUE (espectro 0-360°)
 *   - Triángulo interior: selector de Saturación/Brillo (HSV)
 *   - Puntos selectores arrastrables en anillo y triángulo
 *
 * Soporta devicePixelRatio para pantallas retina.
 */

const CANVAS_SIZE = 480;
const OUTER_RADIUS = 230;
const INNER_RADIUS = 190;
const RING_WIDTH = OUTER_RADIUS - INNER_RADIUS; // ~40px
const SELECTOR_RADIUS = 6;

interface Point { x: number; y: number }

export class RadialPickerCanvas {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  public hue = 250;
  public saturation = 100; // HSL
  public lightness = 71;   // HSL

  public centerX: number;
  public centerY: number;
  public outerRadius = OUTER_RADIUS;
  public innerRadius = INNER_RADIUS;

  // Internal HSV values for triangle mapping
  private sHSV = 1;
  private vHSV = 1;

  private dpr: number;
  private isDraggingRing = false;
  private isDraggingTriangle = false;

  // Callbacks
  public onHueChange: ((h: number) => void) | null = null;
  public onColorChange: ((h: number, s: number, l: number) => void) | null = null;

  // Bound handlers for cleanup
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: (e: TouchEvent) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.dpr = window.devicePixelRatio || 1;
    this.centerX = CANVAS_SIZE / 2;
    this.centerY = CANVAS_SIZE / 2;

    // Bind handlers
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundTouchStart = this.handleTouchStart.bind(this);
    this.boundTouchMove = this.handleTouchMove.bind(this);
    this.boundTouchEnd = this.handleTouchEnd.bind(this);

    // Compute initial HSV from HSL
    this.hslToHsvInternal(this.saturation / 100, this.lightness / 100);
  }

  // ── Public API ────────────────────────────────────────────────────

  init(): void {
    // Setup HiDPI canvas
    this.canvas.width = CANVAS_SIZE * this.dpr;
    this.canvas.height = CANVAS_SIZE * this.dpr;
    this.canvas.style.width = `${CANVAS_SIZE}px`;
    this.canvas.style.height = `${CANVAS_SIZE}px`;
    this.ctx.scale(this.dpr, this.dpr);

    this.bindEvents();
    this.draw();
  }

  setHue(h: number): void {
    this.hue = ((h % 360) + 360) % 360;
    this.draw();
  }

  setColor(h: number, s: number, l: number): void {
    this.hue = ((h % 360) + 360) % 360;
    this.saturation = s;
    this.lightness = l;
    this.hslToHsvInternal(s / 100, l / 100);
    this.draw();
  }

  getColorAtPoint(x: number, y: number): { h: number; s: number; l: number } | null {
    if (this.isCursorInRing(x, y)) {
      const h = this.angleToHue(x, y);
      return { h, s: this.saturation, l: this.lightness };
    }
    if (this.isCursorInTriangle(x, y)) {
      const { s, l } = this.trianglePointToHSL(x, y);
      return { h: this.hue, s, l };
    }
    return null;
  }

  destroy(): void {
    this.canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.canvas.removeEventListener('touchstart', this.boundTouchStart);
    window.removeEventListener('touchmove', this.boundTouchMove);
    window.removeEventListener('touchend', this.boundTouchEnd);
  }

  // ── Drawing ───────────────────────────────────────────────────────

  private draw(): void {
    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.drawHueRing();
    this.drawSaturationLightnessTriangle();
    this.drawHueSelector();
    this.drawColorSelector();
    this.ctx.restore();
  }

  private drawHueRing(): void {
    const { ctx, centerX: cx, centerY: cy } = this;
    const segments = 360;

    for (let i = 0; i < segments; i++) {
      const startAngle = ((i - 90) * Math.PI) / 180;
      const endAngle = ((i + 1 - 90) * Math.PI) / 180;

      ctx.beginPath();
      ctx.arc(cx, cy, this.outerRadius, startAngle, endAngle);
      ctx.arc(cx, cy, this.innerRadius, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = `hsl(${i}, 100%, 50%)`;
      ctx.fill();
    }
  }

  private drawSaturationLightnessTriangle(): void {
    const { ctx } = this;
    const [vW, vB, vP] = this.getTriangleVertices();

    // Clip to triangle
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(vW.x, vW.y);
    ctx.lineTo(vB.x, vB.y);
    ctx.lineTo(vP.x, vP.y);
    ctx.closePath();
    ctx.clip();

    const pureColor = `hsl(${this.hue}, 100%, 50%)`;

    // Gradient 1: White → Pure color along the white-to-pure edge direction
    const grad1 = ctx.createLinearGradient(vW.x, vW.y, vP.x, vP.y);
    grad1.addColorStop(0, '#ffffff');
    grad1.addColorStop(1, pureColor);
    ctx.fillStyle = grad1;
    ctx.fillRect(
      Math.min(vW.x, vB.x, vP.x) - 1,
      Math.min(vW.y, vB.y, vP.y) - 1,
      Math.max(vW.x, vB.x, vP.x) - Math.min(vW.x, vB.x, vP.x) + 2,
      Math.max(vW.y, vB.y, vP.y) - Math.min(vW.y, vB.y, vP.y) + 2
    );

    // Gradient 2: Transparent → Black from top to bottom-center
    const bottomCenterX = (vB.x + vP.x) / 2;
    const bottomCenterY = (vB.y + vP.y) / 2;
    const grad2 = ctx.createLinearGradient(vW.x, vW.y, bottomCenterX, bottomCenterY);
    grad2.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad2.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = grad2;
    ctx.fillRect(
      Math.min(vW.x, vB.x, vP.x) - 1,
      Math.min(vW.y, vB.y, vP.y) - 1,
      Math.max(vW.x, vB.x, vP.x) - Math.min(vW.x, vB.x, vP.x) + 2,
      Math.max(vW.y, vB.y, vP.y) - Math.min(vW.y, vB.y, vP.y) + 2
    );

    ctx.restore();
  }

  private drawHueSelector(): void {
    const { ctx, centerX: cx, centerY: cy } = this;
    const midRadius = (this.outerRadius + this.innerRadius) / 2;
    const angle = ((this.hue - 90) * Math.PI) / 180;
    const x = cx + midRadius * Math.cos(angle);
    const y = cy + midRadius * Math.sin(angle);

    ctx.beginPath();
    ctx.arc(x, y, SELECTOR_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${this.hue}, 100%, 50%)`;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.stroke();
  }

  private drawColorSelector(): void {
    const { ctx } = this;
    const pos = this.hsvToTrianglePoint(this.sHSV, this.vHSV);

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, SELECTOR_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${this.hue}, ${this.saturation}%, ${this.lightness}%)`;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.stroke();
  }

  // ── Triangle geometry ─────────────────────────────────────────────

  private getTriangleVertices(): [Point, Point, Point] {
    const cx = this.centerX;
    const cy = this.centerY;
    const r = this.innerRadius - 4; // Small padding

    // White (top), Black (bottom-left), Pure (bottom-right)
    const vWhite: Point = { x: cx, y: cy - r };
    const vBlack: Point = {
      x: cx - r * Math.sin((2 * Math.PI) / 3),
      y: cy + r * Math.cos((2 * Math.PI) / 3),
    };
    const vPure: Point = {
      x: cx + r * Math.sin((2 * Math.PI) / 3),
      y: cy + r * Math.cos((2 * Math.PI) / 3),
    };

    // sin(120°) ≈ 0.866, cos(120°) = -0.5
    // vBlack = (cx - r*0.866, cy - r*0.5) → (cx - r*0.866, cy - r*0.5)
    // Wait, cos(2π/3) = cos(120°) = -0.5
    // vBlack.y = cy + r*(-0.5) = cy - r*0.5 → that would put it above center, not bottom

    // Let me recalculate properly:
    // For equilateral triangle with top vertex pointing up:
    // V0 (top):          angle = -π/2
    // V1 (bottom-left):  angle = -π/2 + 2π/3 = π/6 ... no
    // Let me use direct angle calculation:

    return [
      { x: cx, y: cy - r },                                           // White (top)
      { x: cx - r * Math.cos(Math.PI / 6), y: cy + r * Math.sin(Math.PI / 6) + r / 2 }, // Black (bottom-left)
      { x: cx + r * Math.cos(Math.PI / 6), y: cy + r * Math.sin(Math.PI / 6) + r / 2 }, // Pure (bottom-right)
    ];
  }

  // Recompute triangle vertices properly
  private getVertices(): [Point, Point, Point] {
    const cx = this.centerX;
    const cy = this.centerY;
    const r = this.innerRadius - 4;

    // Equilateral triangle inscribed in circle, top vertex pointing up
    const angles = [-Math.PI / 2, -Math.PI / 2 + (2 * Math.PI) / 3, -Math.PI / 2 + (4 * Math.PI) / 3];

    const vWhite: Point = { x: cx + r * Math.cos(angles[0]), y: cy + r * Math.sin(angles[0]) };
    const vBlack: Point = { x: cx + r * Math.cos(angles[1]), y: cy + r * Math.sin(angles[1]) };
    const vPure: Point = { x: cx + r * Math.cos(angles[2]), y: cy + r * Math.sin(angles[2]) };

    return [vWhite, vBlack, vPure];
  }

  private barycentric(px: number, py: number, v0: Point, v1: Point, v2: Point) {
    const det = (v1.y - v2.y) * (v0.x - v2.x) + (v2.x - v1.x) * (v0.y - v2.y);
    const w0 = ((v1.y - v2.y) * (px - v2.x) + (v2.x - v1.x) * (py - v2.y)) / det;
    const w1 = ((v2.y - v0.y) * (px - v2.x) + (v0.x - v2.x) * (py - v2.y)) / det;
    const w2 = 1 - w0 - w1;
    return { w0, w1, w2 };
  }

  // ── Hit testing ───────────────────────────────────────────────────

  private isCursorInRing(x: number, y: number): boolean {
    const dx = x - this.centerX;
    const dy = y - this.centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist >= this.innerRadius && dist <= this.outerRadius;
  }

  private isCursorInTriangle(x: number, y: number): boolean {
    const [v0, v1, v2] = this.getVertices();
    const { w0, w1, w2 } = this.barycentric(x, y, v0, v1, v2);
    return w0 >= -0.01 && w1 >= -0.01 && w2 >= -0.01;
  }

  // ── Coordinate conversions ────────────────────────────────────────

  private angleToHue(x: number, y: number): number {
    const angle = Math.atan2(y - this.centerY, x - this.centerX);
    return ((angle * 180) / Math.PI + 90 + 360) % 360;
  }

  private trianglePointToHSL(x: number, y: number): { s: number; l: number } {
    const [vW, vB, vP] = this.getVertices();
    const { w0, w1, w2 } = this.barycentric(x, y, vW, vB, vP);

    // Clamp barycentric coords
    const cw0 = Math.max(0, Math.min(1, w0));
    const cw1 = Math.max(0, Math.min(1, w1));
    const cw2 = Math.max(0, Math.min(1, w2));
    const sum = cw0 + cw1 + cw2;
    const nw0 = cw0 / sum; // white
    const nw1 = cw1 / sum; // black
    const nw2 = cw2 / sum; // pure

    // HSV from barycentric: V = 1 - nw1, S = nw2 / (nw0 + nw2) if > 0
    const v = 1 - nw1;
    const s = v > 0 ? nw2 / v : 0;

    this.sHSV = s;
    this.vHSV = v;

    // HSV to HSL
    const hslL = v * (1 - s / 2);
    const hslS = hslL === 0 || hslL === 1 ? 0 : (v - hslL) / Math.min(hslL, 1 - hslL);

    return {
      s: Math.round(hslS * 10000) / 100,
      l: Math.round(hslL * 10000) / 100,
    };
  }

  private hsvToTrianglePoint(s: number, v: number): Point {
    const [vW, vB, vP] = this.getVertices();

    // Barycentric weights from HSV
    const wWhite = v * (1 - s);
    const wBlack = 1 - v;
    const wPure = s * v;

    return {
      x: wWhite * vW.x + wBlack * vB.x + wPure * vP.x,
      y: wWhite * vW.y + wBlack * vB.y + wPure * vP.y,
    };
  }

  private hslToHsvInternal(s: number, l: number): void {
    const v = l + s * Math.min(l, 1 - l);
    this.vHSV = v;
    this.sHSV = v === 0 ? 0 : 2 * (1 - l / v);
  }

  private clampToTriangle(x: number, y: number): Point {
    const [v0, v1, v2] = this.getVertices();
    const { w0, w1, w2 } = this.barycentric(x, y, v0, v1, v2);

    const cw0 = Math.max(0, w0);
    const cw1 = Math.max(0, w1);
    const cw2 = Math.max(0, w2);
    const sum = cw0 + cw1 + cw2 || 1;

    return {
      x: (cw0 * v0.x + cw1 * v1.x + cw2 * v2.x) / sum,
      y: (cw0 * v0.y + cw1 * v1.y + cw2 * v2.y) / sum,
    };
  }

  // ── Event handling ────────────────────────────────────────────────

  private bindEvents(): void {
    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mouseup', this.boundMouseUp);
    this.canvas.addEventListener('touchstart', this.boundTouchStart, { passive: false });
    window.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    window.addEventListener('touchend', this.boundTouchEnd);
  }

  private getCanvasCoords(e: MouseEvent | Touch): Point {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private handleMouseDown(e: MouseEvent): void {
    const { x, y } = this.getCanvasCoords(e);
    if (this.isCursorInRing(x, y)) {
      this.isDraggingRing = true;
      this.updateHueFromPoint(x, y);
    } else if (this.isCursorInTriangle(x, y)) {
      this.isDraggingTriangle = true;
      this.updateColorFromPoint(x, y);
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.isDraggingRing && !this.isDraggingTriangle) return;
    e.preventDefault();
    const { x, y } = this.getCanvasCoords(e);

    if (this.isDraggingRing) {
      this.updateHueFromPoint(x, y);
    } else if (this.isDraggingTriangle) {
      const clamped = this.clampToTriangle(x, y);
      this.updateColorFromPoint(clamped.x, clamped.y);
    }
  }

  private handleMouseUp(_e: MouseEvent): void {
    this.isDraggingRing = false;
    this.isDraggingTriangle = false;
  }

  private handleTouchStart(e: TouchEvent): void {
    e.preventDefault();
    const touch = e.touches[0];
    const { x, y } = this.getCanvasCoords(touch);
    if (this.isCursorInRing(x, y)) {
      this.isDraggingRing = true;
      this.updateHueFromPoint(x, y);
    } else if (this.isCursorInTriangle(x, y)) {
      this.isDraggingTriangle = true;
      this.updateColorFromPoint(x, y);
    }
  }

  private handleTouchMove(e: TouchEvent): void {
    if (!this.isDraggingRing && !this.isDraggingTriangle) return;
    e.preventDefault();
    const touch = e.touches[0];
    const { x, y } = this.getCanvasCoords(touch);

    if (this.isDraggingRing) {
      this.updateHueFromPoint(x, y);
    } else if (this.isDraggingTriangle) {
      const clamped = this.clampToTriangle(x, y);
      this.updateColorFromPoint(clamped.x, clamped.y);
    }
  }

  private handleTouchEnd(_e: TouchEvent): void {
    this.isDraggingRing = false;
    this.isDraggingTriangle = false;
  }

  // ── Update helpers ────────────────────────────────────────────────

  private updateHueFromPoint(x: number, y: number): void {
    this.hue = Math.round(this.angleToHue(x, y));
    this.draw();
    this.onHueChange?.(this.hue);
    this.onColorChange?.(this.hue, this.saturation, this.lightness);
  }

  private updateColorFromPoint(x: number, y: number): void {
    const { s, l } = this.trianglePointToHSL(x, y);
    this.saturation = Math.round(s * 100) / 100;
    this.lightness = Math.round(l * 100) / 100;
    this.draw();
    this.onColorChange?.(this.hue, this.saturation, this.lightness);
  }
}
