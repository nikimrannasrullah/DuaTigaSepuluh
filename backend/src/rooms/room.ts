import {
  PLAYER_COLORS,
  getGameMeta,
  sanitizeSettings,
  validateNickname,
  type GameId,
  type GameResults,
  type GameSettings,
  type PlayerPublic,
  type RoomSnapshot,
  type RoomStatus,
} from '@dts/shared';
import type { GameContext, GameInstance, GameModule, GamePlayer } from '../game-engine/types.js';
import { Scoreboard } from '../scoring/scoreboard.js';
import type { ContentService } from '../services/content.js';
import { newId, newToken, tokensEqual, type PlayerRecord } from '../players/player.js';

/** How the room talks to the outside world. Implemented with Socket.IO in production and with fakes in tests. */
export interface RoomTransport {
  toRoom(roomCode: string, event: string, data: unknown): void;
  toSocket(socketId: string, event: string, data: unknown): void;
  detachSocket(socketId: string, roomCode: string): void;
}

export interface RoomDeps {
  transport: RoomTransport;
  content: ContentService;
  games: Map<string, GameModule>;
  /** Admin can deactivate games; inactive games cannot be selected. */
  isGameAvailable?: (gameId: string) => boolean;
  maxPlayers: number;
  hostGraceMs: number;
  now?: () => number;
  random?: () => number;
  introMs?: number;
  countdownMs?: number;
  onGameFinished?: (info: { room: Room; gameId: GameId; settings: GameSettings; results: GameResults; startedAt: number }) => void;
  onClosed?: (room: Room, reason: string) => void;
  log?: (msg: string, extra?: unknown) => void;
}

export type JoinResult = { ok: true; player: PlayerRecord } | { ok: false; error: string };

const LOBBY_STATUSES: RoomStatus[] = ['WAITING_FOR_PLAYERS', 'GAME_SELECTION', 'GAME_FINISHED'];

export class Room {
  readonly id = newId();
  readonly hostToken = newToken(32);
  readonly createdAt: number;
  hostSocketId: string | null = null;
  hostConnected = false;
  hostDisconnectedAt: number | null = null;
  lastActivity: number;
  status: RoomStatus = 'WAITING_FOR_PLAYERS';
  selectedGame: { gameId: GameId; settings: GameSettings } | null = null;
  results: GameResults | null = null;
  introEndsAt: number | null = null;
  countdownEndsAt: number | null = null;
  closed = false;

  private players = new Map<string, PlayerRecord>();
  private colorCursor = 0;
  private game: GameInstance | null = null;
  private gameModule: GameModule | null = null;
  private gameStartedAt = 0;
  /** Incremented every time a game instance is created or torn down, so stale async work can be ignored. */
  private gameEpoch = 0;
  private gameTimers = new Set<ReturnType<typeof setTimeout>>();
  private roomTimers = new Set<ReturnType<typeof setTimeout>>();
  private hostGraceTimer: ReturnType<typeof setTimeout> | null = null;
  private syncQueued = false;
  /** Content already used in this room (per game bucket), so replays don't repeat words or questions. */
  private contentSeen = new Map<string, Set<string>>();
  readonly scores: Scoreboard;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(readonly code: string, private readonly deps: RoomDeps) {
    this.now = deps.now ?? Date.now;
    this.random = deps.random ?? Math.random;
    this.createdAt = this.now();
    this.lastActivity = this.createdAt;
    this.scores = new Scoreboard(() => this.roster());
  }

  // ---------------------------------------------------------------- host

  attachHost(socketId: string): void {
    this.hostSocketId = socketId;
    this.hostConnected = true;
    this.hostDisconnectedAt = null;
    if (this.hostGraceTimer) clearTimeout(this.hostGraceTimer);
    this.hostGraceTimer = null;
    this.touch();
    this.broadcastRoom();
    this.pushHostView();
  }

  isHostToken(token: string): boolean {
    return tokensEqual(token, this.hostToken);
  }

  hostDisconnected(socketId: string): void {
    if (socketId !== this.hostSocketId) return;
    this.hostSocketId = null;
    this.hostConnected = false;
    this.hostDisconnectedAt = this.now();
    this.hostGraceTimer = setTimeout(() => this.close('The host left the room.'), this.deps.hostGraceMs);
    this.broadcastRoom();
  }

  // ---------------------------------------------------------------- players

  roster(): GamePlayer[] {
    return [...this.players.values()].map((p) => ({ id: p.id, nickname: p.nickname, color: p.color, connected: p.connected }));
  }

  playerCount(): number {
    return this.players.size;
  }

  connectedPlayerCount(): number {
    let n = 0;
    for (const p of this.players.values()) if (p.connected) n++;
    return n;
  }

  /**
   * The room leader: the earliest-joined player who is still connected. The leader can run the room from their
   * phone (pick and start games, skip, play again) alongside the host screen. If they drop out, the next player
   * takes over, and they get it back when they reconnect.
   */
  leaderId(): string | null {
    let best: PlayerRecord | null = null;
    for (const p of this.players.values()) if (p.connected && (!best || p.joinedAt < best.joinedAt)) best = p;
    return best?.id ?? null;
  }

  isLeader(playerId: string): boolean {
    return this.leaderId() === playerId;
  }

  getPlayer(id: string): PlayerRecord | undefined {
    return this.players.get(id);
  }

  findPlayerBySocket(socketId: string): PlayerRecord | undefined {
    for (const p of this.players.values()) if (p.socketId === socketId) return p;
    return undefined;
  }

  findPlayerByToken(token: string): PlayerRecord | undefined {
    for (const p of this.players.values()) if (tokensEqual(p.sessionToken, token)) return p;
    return undefined;
  }

  join(rawNickname: string, socketId: string): JoinResult {
    if (this.closed) return { ok: false, error: 'This room has ended.' };
    if (this.players.size >= this.deps.maxPlayers) return { ok: false, error: `Room is full (${this.deps.maxPlayers} players max).` };
    const v = validateNickname(rawNickname);
    if (!v.ok) return v;
    const lower = v.value.toLocaleLowerCase();
    for (const p of this.players.values()) {
      if (p.nickname.toLocaleLowerCase() === lower) return { ok: false, error: 'That nickname is already taken in this room.' };
    }
    const player: PlayerRecord = {
      id: newId(),
      nickname: v.value,
      color: this.nextColor(),
      sessionToken: newToken(24),
      socketId,
      connected: true,
      joinedAt: this.now(),
      lastSeen: this.now(),
      rttMs: null,
    };
    this.players.set(player.id, player);
    this.touch();
    this.refreshLobbyStatus();
    this.game?.onPlayerJoined?.(player.id);
    this.broadcastRoom();
    this.requestSync();
    return { ok: true, player };
  }

  /** Re-bind an existing player identity to a new socket. Returns the previous socket id if it must be detached. */
  resume(player: PlayerRecord, socketId: string): string | null {
    const previous = player.socketId && player.socketId !== socketId ? player.socketId : null;
    player.socketId = socketId;
    const wasConnected = player.connected;
    player.connected = true;
    player.lastSeen = this.now();
    this.touch();
    if (!wasConnected) this.game?.onPlayerConnectionChanged?.(player.id, true);
    this.broadcastRoom();
    this.pushPlayerView(player);
    this.pushHostView();
    return previous;
  }

  playerDisconnected(socketId: string): void {
    const p = this.findPlayerBySocket(socketId);
    if (!p) return;
    p.socketId = null;
    p.connected = false;
    p.lastSeen = this.now();
    this.game?.onPlayerConnectionChanged?.(p.id, false);
    this.broadcastRoom();
    this.requestSync();
  }

  removePlayer(playerId: string, reason: 'kicked' | 'left'): boolean {
    const p = this.players.get(playerId);
    if (!p) return false;
    this.players.delete(playerId);
    this.scores.remove(playerId);
    if (p.socketId) {
      if (reason === 'kicked') this.deps.transport.toSocket(p.socketId, 'room:kicked', null);
      this.deps.transport.detachSocket(p.socketId, this.code);
    }
    this.game?.onPlayerRemoved?.(playerId);
    this.refreshLobbyStatus();
    this.broadcastRoom();
    this.requestSync();
    return true;
  }

  recordRtt(playerId: string, rtt: number): void {
    const p = this.players.get(playerId);
    if (!p || !Number.isFinite(rtt) || rtt < 0 || rtt > 10000) return;
    p.rttMs = p.rttMs === null ? rtt : Math.round(p.rttMs * 0.7 + rtt * 0.3);
  }

  private nextColor(): string {
    const used = new Set([...this.players.values()].map((p) => p.color));
    for (let i = 0; i < PLAYER_COLORS.length; i++) {
      const c = PLAYER_COLORS[(this.colorCursor + i) % PLAYER_COLORS.length];
      if (!used.has(c)) {
        this.colorCursor = (this.colorCursor + i + 1) % PLAYER_COLORS.length;
        return c;
      }
    }
    return PLAYER_COLORS[this.colorCursor++ % PLAYER_COLORS.length];
  }

  // ---------------------------------------------------------------- game selection & lifecycle

  selectGame(gameId: GameId | null, settings: unknown): { ok: true } | { ok: false; error: string } {
    if (!LOBBY_STATUSES.includes(this.status)) return { ok: false, error: 'Finish or leave the current game first.' };
    if (gameId === null) {
      this.selectedGame = null;
    } else {
      const meta = getGameMeta(gameId);
      if (!meta || !this.deps.games.has(gameId)) return { ok: false, error: 'Unknown game.' };
      if (this.deps.isGameAvailable && !this.deps.isGameAvailable(gameId)) return { ok: false, error: 'This game is currently unavailable.' };
      this.selectedGame = { gameId, settings: sanitizeSettings(meta, settings) };
    }
    if (this.status === 'GAME_FINISHED') this.results = null;
    this.refreshLobbyStatus(true);
    this.touch();
    this.broadcastRoom();
    return { ok: true };
  }

  startGame(): { ok: true } | { ok: false; error: string } {
    if (!LOBBY_STATUSES.includes(this.status)) return { ok: false, error: 'A game is already running.' };
    if (!this.selectedGame) return { ok: false, error: 'Choose a game first.' };
    const meta = getGameMeta(this.selectedGame.gameId)!;
    const connected = this.connectedPlayerCount();
    if (connected < meta.minPlayers) {
      return { ok: false, error: `${meta.name} needs at least ${meta.minPlayers} connected player${meta.minPlayers === 1 ? '' : 's'}.` };
    }
    const blocked = this.deps.games.get(this.selectedGame.gameId)?.canStart?.(this.selectedGame.settings, connected);
    if (blocked) return { ok: false, error: blocked };
    this.teardownGame();
    this.results = null;
    this.scores.reset();
    this.status = 'GAME_READY';
    const epoch = this.gameEpoch;
    this.introEndsAt = this.now() + (this.deps.introMs ?? 8000);
    this.roomTimer(this.deps.introMs ?? 8000, () => {
      if (epoch === this.gameEpoch && this.status === 'GAME_READY') this.beginCountdown();
    });
    this.touch();
    this.broadcastRoom();
    return { ok: true };
  }

  skipIntro(): { ok: true } | { ok: false; error: string } {
    if (this.status !== 'GAME_READY') return { ok: false, error: 'Nothing to skip.' };
    this.beginCountdown();
    return { ok: true };
  }

  private beginCountdown(): void {
    this.clearRoomTimers();
    this.status = 'GAME_STARTING';
    this.introEndsAt = null;
    const ms = this.deps.countdownMs ?? 3500;
    this.countdownEndsAt = this.now() + ms;
    const epoch = this.gameEpoch;
    this.roomTimer(ms, () => {
      if (epoch === this.gameEpoch && this.status === 'GAME_STARTING') void this.launchGame();
    });
    this.broadcastRoom();
  }

  private async launchGame(): Promise<void> {
    const sel = this.selectedGame;
    if (!sel) return;
    const module = this.deps.games.get(sel.gameId);
    if (!module) return;
    this.countdownEndsAt = null;
    this.status = 'IN_GAME';
    this.gameModule = module;
    this.gameStartedAt = this.now();
    const epoch = ++this.gameEpoch;
    const ctx = this.createContext(sel.settings, epoch);
    this.game = module.create(ctx);
    this.broadcastRoom();
    try {
      await this.game.start();
    } catch (err) {
      this.deps.log?.('game start failed', err);
      if (epoch === this.gameEpoch) {
        this.teardownGame();
        this.status = 'GAME_SELECTION';
        this.broadcastRoom();
      }
      return;
    }
    if (epoch === this.gameEpoch) this.requestSync();
  }

  private createContext(settings: GameSettings, epoch: number): GameContext {
    const alive = () => epoch === this.gameEpoch && !this.closed;
    return {
      roomCode: this.code,
      settings,
      scores: this.scores,
      content: this.deps.content,
      players: () => this.roster(),
      connectedPlayers: () => this.roster().filter((p) => p.connected),
      player: (id) => this.roster().find((p) => p.id === id),
      isLeader: (id) => this.isLeader(id),
      seen: (bucket) => {
        let set = this.contentSeen.get(bucket);
        if (!set) this.contentSeen.set(bucket, (set = new Set()));
        return set;
      },
      latency: (id) => this.players.get(id)?.rttMs ?? null,
      now: this.now,
      random: this.random,
      setTimer: (ms, fn) => {
        const t = setTimeout(() => {
          this.gameTimers.delete(t);
          if (!alive()) return;
          try {
            fn();
          } catch (err) {
            this.deps.log?.('game timer error', err);
          }
        }, Math.max(0, ms));
        this.gameTimers.add(t);
        return t as unknown as number;
      },
      clearTimer: (h) => {
        if (h === null || h === undefined) return;
        const t = h as unknown as ReturnType<typeof setTimeout>;
        clearTimeout(t);
        this.gameTimers.delete(t);
      },
      sync: () => {
        if (alive()) this.requestSync();
      },
      emitHost: (type, payload) => {
        if (alive() && this.hostSocketId) this.deps.transport.toSocket(this.hostSocketId, 'game:event', { type, payload });
      },
      emitPlayer: (playerId, type, payload) => {
        const p = this.players.get(playerId);
        if (alive() && p?.socketId) this.deps.transport.toSocket(p.socketId, 'game:event', { type, payload });
      },
      finish: (highlights = []) => {
        if (alive()) this.finishGame(highlights);
      },
    };
  }

  private finishGame(highlights: string[]): void {
    const sel = this.selectedGame!;
    const leaderboard = this.scores.leaderboard();
    const top = leaderboard[0]?.score ?? 0;
    const results: GameResults = {
      gameId: sel.gameId,
      leaderboard,
      winners: leaderboard.filter((e) => e.rank === 1 && top > 0).map((e) => e.playerId),
      highlights,
    };
    this.teardownGame();
    this.results = results;
    this.status = 'GAME_FINISHED';
    this.broadcastRoom();
    try {
      this.deps.onGameFinished?.({ room: this, gameId: sel.gameId, settings: sel.settings, results, startedAt: this.gameStartedAt });
    } catch (err) {
      this.deps.log?.('history hook failed', err);
    }
  }

  restartGame(): { ok: true } | { ok: false; error: string } {
    if (!this.selectedGame) return { ok: false, error: 'No game selected.' };
    this.teardownGame();
    this.status = 'GAME_SELECTION';
    return this.startGame();
  }

  backToSelection(): void {
    this.teardownGame();
    this.results = null;
    this.scores.reset();
    this.refreshLobbyStatus(true);
    this.broadcastRoom();
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (this.status !== 'IN_GAME' || !this.game) return;
    const p = this.players.get(playerId);
    if (!p) return;
    p.lastSeen = this.now();
    try {
      this.game.handleInput(playerId, type, payload);
    } catch (err) {
      this.deps.log?.('game input error', err);
    }
  }

  handleHostAction(type: string, payload: unknown): void {
    if (this.status !== 'IN_GAME' || !this.game?.handleHostAction) return;
    try {
      this.game.handleHostAction(type, payload);
    } catch (err) {
      this.deps.log?.('host action error', err);
    }
  }

  get activeModule(): GameModule | null {
    return this.gameModule;
  }

  private teardownGame(): void {
    this.gameEpoch++;
    this.clearRoomTimers();
    for (const t of this.gameTimers) clearTimeout(t);
    this.gameTimers.clear();
    if (this.game) {
      try {
        this.game.dispose();
      } catch (err) {
        this.deps.log?.('dispose error', err);
      }
    }
    this.game = null;
    this.gameModule = null;
    this.introEndsAt = null;
    this.countdownEndsAt = null;
  }

  private refreshLobbyStatus(force = false): void {
    if (!force && !['WAITING_FOR_PLAYERS', 'GAME_SELECTION'].includes(this.status)) return;
    if (this.status === 'GAME_FINISHED' && !force) return;
    this.status = this.players.size === 0 ? 'WAITING_FOR_PLAYERS' : 'GAME_SELECTION';
  }

  // ---------------------------------------------------------------- lifecycle

  close(reason: string): void {
    if (this.closed) return;
    this.teardownGame();
    this.closed = true;
    if (this.hostGraceTimer) clearTimeout(this.hostGraceTimer);
    this.deps.transport.toRoom(this.code, 'room:ended', { reason });
    for (const p of this.players.values()) if (p.socketId) this.deps.transport.detachSocket(p.socketId, this.code);
    if (this.hostSocketId) this.deps.transport.detachSocket(this.hostSocketId, this.code);
    this.deps.onClosed?.(this, reason);
  }

  touch(): void {
    this.lastActivity = this.now();
  }

  /** True when nobody is connected and nothing has happened for `idleMs`. */
  isAbandoned(idleMs: number): boolean {
    if (this.hostConnected || this.connectedPlayerCount() > 0) return false;
    return this.now() - this.lastActivity > idleMs;
  }

  private roomTimer(ms: number, fn: () => void): void {
    const t = setTimeout(() => {
      this.roomTimers.delete(t);
      if (!this.closed) fn();
    }, ms);
    this.roomTimers.add(t);
  }

  private clearRoomTimers(): void {
    for (const t of this.roomTimers) clearTimeout(t);
    this.roomTimers.clear();
  }

  // ---------------------------------------------------------------- state broadcasting

  snapshot(): RoomSnapshot {
    const players: PlayerPublic[] = [...this.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({ id: p.id, nickname: p.nickname, color: p.color, connected: p.connected, score: this.scores.get(p.id) }));
    return {
      id: this.id,
      code: this.code,
      status: this.status,
      hostConnected: this.hostConnected,
      maxPlayers: this.deps.maxPlayers,
      players,
      leaderId: this.leaderId(),
      selectedGame: this.selectedGame,
      introEndsAt: this.introEndsAt,
      countdownEndsAt: this.countdownEndsAt,
      results: this.results,
      serverNow: this.now(),
    };
  }

  broadcastRoom(): void {
    if (this.closed) return;
    this.deps.transport.toRoom(this.code, 'room:state', this.snapshot());
  }

  /** Batch view pushes so many state changes in one tick produce one message per socket. */
  requestSync(): void {
    if (this.syncQueued || this.closed) return;
    this.syncQueued = true;
    queueMicrotask(() => {
      this.syncQueued = false;
      this.pushAllViews();
    });
  }

  pushAllViews(): void {
    if (!this.game || this.status !== 'IN_GAME') return;
    this.pushHostView();
    for (const p of this.players.values()) this.pushPlayerView(p);
    // Scores may have changed: keep the public player list in sync.
    this.broadcastRoom();
  }

  pushHostView(): void {
    if (!this.game || this.status !== 'IN_GAME' || !this.hostSocketId) return;
    this.deps.transport.toSocket(this.hostSocketId, 'game:host', this.game.hostView());
  }

  pushPlayerView(p: PlayerRecord): void {
    if (!this.game || this.status !== 'IN_GAME' || !p.socketId) return;
    this.deps.transport.toSocket(p.socketId, 'game:player', this.game.playerView(p.id));
  }
}
