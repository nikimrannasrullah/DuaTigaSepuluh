import { normalizeRoomCode } from '@dts/shared';
import { generateRoomCode } from './codes.js';
import { Room, type RoomDeps } from './room.js';

export interface RoomManagerOptions extends Omit<RoomDeps, 'onClosed'> {
  maxRooms: number;
  idleTimeoutMs: number;
  cleanupIntervalMs: number;
}

/** Owns all live rooms. Rooms are in memory; finished game history is persisted to the database. */
export class RoomManager {
  private rooms = new Map<string, Room>();
  private sweepTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly opts: RoomManagerOptions) {}

  start(): void {
    this.sweepTimer = setInterval(() => this.sweep(), this.opts.cleanupIntervalMs);
    this.sweepTimer.unref?.();
  }

  stop(): void {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
    for (const room of [...this.rooms.values()]) room.close('The server is shutting down.');
  }

  create(): Room | null {
    if (this.rooms.size >= this.opts.maxRooms) {
      this.sweep();
      if (this.rooms.size >= this.opts.maxRooms) return null;
    }
    const code = generateRoomCode((c) => this.rooms.has(c));
    const room = new Room(code, {
      ...this.opts,
      onClosed: (r) => this.rooms.delete(r.code),
    });
    this.rooms.set(code, room);
    return room;
  }

  get(code: string): Room | undefined {
    const room = this.rooms.get(normalizeRoomCode(code));
    return room && !room.closed ? room : undefined;
  }

  count(): number {
    return this.rooms.size;
  }

  all(): Room[] {
    return [...this.rooms.values()];
  }

  /** Remove abandoned rooms (nobody connected for the idle timeout). */
  sweep(): number {
    let removed = 0;
    for (const room of [...this.rooms.values()]) {
      if (room.closed || room.isAbandoned(this.opts.idleTimeoutMs)) {
        room.close('This room was closed because it was inactive.');
        this.rooms.delete(room.code);
        removed++;
      }
    }
    return removed;
  }
}
