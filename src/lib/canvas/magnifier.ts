export class PickerMagnifier {
  private mainCanvas: HTMLCanvasElement;
  private magCanvas: HTMLCanvasElement;
  private magCtx: CanvasRenderingContext2D;
  private dpr: number;

  private zoom = 3;
  private size = 80;
  private halfSize = 40;

  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseLeave: (e: MouseEvent) => void;

  constructor(mainCanvas: HTMLCanvasElement, magCanvas: HTMLCanvasElement) {
    this.mainCanvas = mainCanvas;
    this.magCanvas = magCanvas;
    this.magCtx = magCanvas.getContext('2d')!;
    this.dpr = window.devicePixelRatio || 1;

    // Configuración base de la lupa
    this.magCanvas.width = this.size * this.dpr;
    this.magCanvas.height = this.size * this.dpr;
    this.magCanvas.style.width = `${this.size}px`;
    this.magCanvas.style.height = `${this.size}px`;
    this.magCtx.scale(this.dpr, this.dpr);

    // Estilos para posicionamiento y visibilidad
    this.magCanvas.style.position = 'fixed';
    this.magCanvas.style.top = '0';
    this.magCanvas.style.left = '0';
    this.magCanvas.style.pointerEvents = 'none';
    this.magCanvas.style.opacity = '0';
    this.magCanvas.style.transition = 'opacity 0.15s ease';
    this.magCanvas.style.zIndex = '50';
    this.magCanvas.style.borderRadius = '50%'; // Opcional, pero ayuda visualmente al DOM
    this.magCanvas.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';

    // Bindings
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseLeave = this.handleMouseLeave.bind(this);
  }

  attach(): void {
    this.mainCanvas.addEventListener('mousemove', this.boundMouseMove);
    this.mainCanvas.addEventListener('mouseleave', this.boundMouseLeave);
  }

  detach(): void {
    this.mainCanvas.removeEventListener('mousemove', this.boundMouseMove);
    this.mainCanvas.removeEventListener('mouseleave', this.boundMouseLeave);
  }

  private handleMouseMove(e: MouseEvent): void {
    this.magCanvas.style.opacity = '1';

    // Coordenadas relativas al canvas principal para saber qué zona dibujar
    const rect = this.mainCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Posición del DOM element (offset +20px, -80px)
    // Usamos clientX/Y porque el canvas tiene position: fixed
    const domX = e.clientX + 20;
    const domY = e.clientY - 80;
    
    // Movimiento suave con translate
    this.magCanvas.style.transform = `translate3d(${domX}px, ${domY}px, 0)`;

    this.update(x, y);
  }

  private handleMouseLeave(): void {
    this.magCanvas.style.opacity = '0';
  }

  private update(x: number, y: number): void {
    const { magCtx, mainCanvas } = this;
    
    // Tamaño de la zona fuente (lo que "vemos" del canvas principal)
    const sSize = this.size / this.zoom;
    const sHalf = sSize / 2;

    magCtx.save();
    magCtx.clearRect(0, 0, this.size, this.size);

    // Recorte circular
    magCtx.beginPath();
    magCtx.arc(this.halfSize, this.halfSize, this.halfSize, 0, Math.PI * 2);
    magCtx.clip();

    // Calculamos las coordenadas del source canvas usando el DPR real
    const sx = (x - sHalf) * this.dpr;
    const sy = (y - sHalf) * this.dpr;
    const sw = sSize * this.dpr;
    const sh = sSize * this.dpr;

    // Dibujar el trozo ampliado
    magCtx.drawImage(
      mainCanvas,
      sx, sy, sw, sh,               // source
      0, 0, this.size, this.size    // destination
    );

    // Dibujar el crosshair central
    magCtx.lineWidth = 1;
    magCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    magCtx.beginPath();
    
    // Línea horizontal (deja un hueco en el puro centro para ver mejor)
    magCtx.moveTo(this.halfSize - 10, this.halfSize);
    magCtx.lineTo(this.halfSize + 10, this.halfSize);
    
    // Línea vertical
    magCtx.moveTo(this.halfSize, this.halfSize - 10);
    magCtx.lineTo(this.halfSize, this.halfSize + 10);
    magCtx.stroke();

    // Borde circular de la lupa
    magCtx.beginPath();
    magCtx.arc(this.halfSize, this.halfSize, this.halfSize - 1, 0, Math.PI * 2);
    magCtx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    magCtx.lineWidth = 2;
    magCtx.stroke();

    magCtx.restore();
  }
}
