import { DRAW_SCALE, type DrawOp, type Stroke } from '@dts/shared';

export const CANVAS_BG = '#F8FAFC';

/** Renders a drawing (list of strokes in 0..DRAW_SCALE space) to a canvas, incrementally where possible. */
export class DrawingSurface {
  strokes: Stroke[] = [];
  version = 0;
  private ctx: CanvasRenderingContext2D | null = null;
  private canvas: HTMLCanvasElement | null = null;

  attach(canvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext('2d') ?? null;
    this.resize();
  }

  resize() {
    const c = this.canvas;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr));
    if (c.width !== w || c.height !== w) {
      c.width = w;
      c.height = w;
    }
    this.redraw();
  }

  private get k() {
    return (this.canvas?.width ?? DRAW_SCALE) / DRAW_SCALE;
  }

  reset() {
    this.strokes = [];
    this.version = 0;
    this.redraw();
  }

  setAll(strokes: Stroke[], version: number) {
    this.strokes = strokes.map((s) => ({ ...s, pts: [...s.pts] }));
    this.version = version;
    this.redraw();
  }

  apply(ops: DrawOp[], version?: number) {
    for (const op of ops) {
      if (op.op === 'begin') {
        const s: Stroke = { id: op.id, color: op.color, size: op.size, erase: op.erase, pts: [op.x, op.y] };
        this.strokes.push(s);
        this.drawStroke(s, 0);
      } else if (op.op === 'points') {
        const s = this.strokes[this.strokes.length - 1];
        if (!s || s.id !== op.id) continue;
        const from = s.pts.length / 2 - 1;
        s.pts.push(...op.pts);
        this.drawStroke(s, from);
      } else if (op.op === 'undo') {
        this.strokes.pop();
        this.redraw();
      } else if (op.op === 'clear') {
        this.strokes = [];
        this.redraw();
      }
    }
    if (version !== undefined) this.version = version;
  }

  redraw() {
    const { ctx, canvas } = this;
    if (!ctx || !canvas) return;
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const s of this.strokes) this.drawStroke(s, 0);
  }

  private drawStroke(s: Stroke, fromPoint: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const k = this.k;
    ctx.strokeStyle = s.erase ? CANVAS_BG : s.color;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = s.size * k;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const n = s.pts.length / 2;
    if (n === 1 || fromPoint < 0) {
      ctx.beginPath();
      ctx.arc(s.pts[0] * k, s.pts[1] * k, (s.size * k) / 2, 0, Math.PI * 2);
      ctx.fill();
      if (n === 1) return;
    }
    const start = Math.max(0, fromPoint);
    ctx.beginPath();
    ctx.moveTo(s.pts[start * 2] * k, s.pts[start * 2 + 1] * k);
    for (let i = start + 1; i < n; i++) ctx.lineTo(s.pts[i * 2] * k, s.pts[i * 2 + 1] * k);
    ctx.stroke();
  }
}
