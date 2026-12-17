import { BRUSH_SIZES, DRAW_COLORS, DRAW_LIMITS, DRAW_SCALE, type DrawOp, type Stroke } from '@dts/shared';

const isCoord = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= DRAW_SCALE;

/**
 * Authoritative copy of the drawing as a list of strokes. Every operation from the drawer's phone is validated here
 * before it is applied and forwarded, so a modified client cannot flood the host or send malformed data.
 */
export class DrawingBoard {
  strokes: Stroke[] = [];
  /** Max strokes that may ever be started this turn (limited ink). Undo/clear never refund. */
  strokeLimit: number | null = null;
  /** Strokes started this turn, including ones later undone or cleared. */
  strokesStarted = 0;
  private totalPoints = 0;
  private lastId = -1;

  /** `colors`: the palette a stroke may use (Fake Artist gives each player their own colour). */
  constructor(private readonly colors: readonly string[] = DRAW_COLORS) {}

  /** Returns the sanitized op if it was applied, or null if it was rejected. */
  apply(raw: unknown): DrawOp | null {
    if (!raw || typeof raw !== 'object') return null;
    const op = raw as Record<string, unknown>;
    switch (op.op) {
      case 'begin': {
        if (!Number.isInteger(op.id) || (op.id as number) <= this.lastId || (op.id as number) > 1e9) return null;
        if (typeof op.color !== 'string' || !this.colors.includes(op.color)) return null;
        if (!BRUSH_SIZES.includes(op.size as number)) return null;
        if (!isCoord(op.x) || !isCoord(op.y)) return null;
        if (this.strokes.length >= DRAW_LIMITS.maxStrokes || this.totalPoints >= DRAW_LIMITS.maxTotalPoints) return null;
        if (this.strokeLimit !== null && this.strokesStarted >= this.strokeLimit) return null;
        this.strokesStarted++;
        const stroke: Stroke = { id: op.id as number, color: op.color, size: op.size as number, erase: op.erase === true, pts: [op.x, op.y] };
        this.lastId = stroke.id;
        this.strokes.push(stroke);
        this.totalPoints++;
        return { op: 'begin', id: stroke.id, color: stroke.color, size: stroke.size, erase: stroke.erase, x: op.x, y: op.y };
      }
      case 'points': {
        const last = this.strokes[this.strokes.length - 1];
        if (!last || op.id !== last.id) return null;
        if (!Array.isArray(op.pts) || op.pts.length === 0 || op.pts.length % 2 !== 0) return null;
        if (op.pts.length / 2 > DRAW_LIMITS.maxPointsPerOp) return null;
        if (!op.pts.every(isCoord)) return null;
        if (this.totalPoints + op.pts.length / 2 > DRAW_LIMITS.maxTotalPoints) return null;
        last.pts.push(...(op.pts as number[]));
        this.totalPoints += op.pts.length / 2;
        return { op: 'points', id: last.id, pts: op.pts as number[] };
      }
      case 'undo': {
        const removed = this.strokes.pop();
        if (!removed) return null;
        this.totalPoints -= removed.pts.length / 2;
        return { op: 'undo' };
      }
      case 'clear': {
        if (this.strokes.length === 0) return null;
        this.strokes = [];
        this.totalPoints = 0;
        return { op: 'clear' };
      }
      default:
        return null;
    }
  }

  reset(strokeLimit: number | null = null): void {
    this.strokes = [];
    this.totalPoints = 0;
    this.lastId = -1;
    this.strokesStarted = 0;
    this.strokeLimit = strokeLimit;
  }
}
