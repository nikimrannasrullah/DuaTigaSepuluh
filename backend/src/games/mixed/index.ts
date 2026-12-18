import { MIXED_META, getGameMeta, parseMulti, singleRoundSettings, type GameId, type GameMeta, type GameSettings, type MixedHostView, type MixedNextGame, type MixedPlayerView } from '@dts/shared';
import type { GameContext, GameInstance, GameModule, TimerHandle } from '../../game-engine/types.js';
import { shuffle } from '../common/random.js';

/** How long the "next up" card stays on screen before each round. */
export const MIXED_INTRO_MS = 5000;

function nextInfo(meta: GameMeta): MixedNextGame {
  return { id: meta.id, name: meta.name, collection: meta.collection, tagline: meta.tagline, instructions: meta.instructions, controls: meta.controls };
}

class Mixed implements GameInstance {
  private readonly totalRounds: number;
  private readonly pool: GameId[];
  private bag: GameId[] = [];
  private round = 0;
  private phase: 'intro' | 'play' = 'intro';
  private nextGame: GameMeta | null = null;
  private introEndsAt: number | null = null;
  private introTimer: TimerHandle | null = null;
  private child: GameInstance | null = null;
  /** Inner views are only shown once the inner game has finished starting (content loaded). */
  private childReady = false;
  /** Bumped whenever a round starts or ends, so a finished round's timers and calls are ignored. */
  private segment = 0;
  private childTimers = new Set<TimerHandle>();
  private played = new Set<GameId>();
  private failures = 0;
  private disposed = false;

  constructor(private readonly ctx: GameContext, private readonly modules: Map<string, GameModule>) {
    this.totalRounds = Number(ctx.settings.rounds);
    this.pool = parseMulti(ctx.settings.games).filter((id): id is GameId => modules.has(id)) as GameId[];
  }

  start(): void {
    this.ctx.scores.commitRound();
    this.prepareNext();
  }

  /** Games from the mix that the current number of connected players can play. */
  private playable(): GameId[] {
    const n = this.ctx.connectedPlayers().length;
    return this.pool.filter((id) => (getGameMeta(id)?.minPlayers ?? 1) <= Math.max(1, n));
  }

  /** Draw from a shuffled bag so every game comes up before any repeats, and never the same game twice in a row. */
  private draw(): GameId | null {
    const ok = this.playable();
    if (ok.length === 0) return null;
    this.bag = this.bag.filter((id) => ok.includes(id));
    if (this.bag.length === 0) {
      this.bag = shuffle([...ok], () => this.ctx.random());
      if (ok.length > 1 && this.bag[0] === this.nextGame?.id) this.bag.push(this.bag.shift()!);
    }
    return this.bag.shift()!;
  }

  private prepareNext(): void {
    this.endChild();
    if (this.round >= this.totalRounds) return this.finish();
    const id = this.draw();
    if (!id) return this.finish();
    this.round++;
    this.nextGame = getGameMeta(id)!;
    this.phase = 'intro';
    this.introEndsAt = this.ctx.now() + MIXED_INTRO_MS;
    this.ctx.clearTimer(this.introTimer);
    this.introTimer = this.ctx.setTimer(MIXED_INTRO_MS, () => void this.launch());
    this.ctx.sync();
  }

  private async launch(): Promise<void> {
    if (this.phase !== 'intro' || !this.nextGame || this.disposed) return;
    this.ctx.clearTimer(this.introTimer);
    this.introEndsAt = null;
    const meta = this.nextGame;
    const module = this.modules.get(meta.id)!;
    const seg = ++this.segment;
    this.phase = 'play';
    this.ctx.scores.commitRound();
    this.childReady = false;
    this.child = module.create(this.childContext(meta, seg));
    this.played.add(meta.id);
    this.ctx.sync();
    try {
      await this.child.start();
      if (seg !== this.segment || this.disposed) return;
      this.childReady = true;
      this.failures = 0;
      this.ctx.sync();
    } catch {
      if (seg !== this.segment || this.disposed) return;
      // Content could not load for this game: drop it from the mix and move on.
      this.failures++;
      this.round--;
      const idx = this.pool.indexOf(meta.id);
      if (idx >= 0) this.pool.splice(idx, 1);
      if (this.failures >= 3) return this.finish();
      this.prepareNext();
    }
  }

  private childContext(meta: GameMeta, seg: number): GameContext {
    const parent = this.ctx;
    const alive = () => seg === this.segment && !this.disposed;
    return {
      roomCode: parent.roomCode,
      settings: singleRoundSettings(meta),
      scores: parent.scores,
      content: parent.content,
      players: () => parent.players(),
      connectedPlayers: () => parent.connectedPlayers(),
      player: (id) => parent.player(id),
      isLeader: (id) => parent.isLeader(id),
      seen: (bucket) => parent.seen(bucket),
      latency: (id) => parent.latency(id),
      now: () => parent.now(),
      random: () => parent.random(),
      setTimer: (ms, fn) => {
        const h = parent.setTimer(ms, () => {
          this.childTimers.delete(h);
          if (alive()) fn();
        });
        this.childTimers.add(h);
        return h;
      },
      clearTimer: (h) => {
        if (h === null || h === undefined) return;
        this.childTimers.delete(h);
        parent.clearTimer(h);
      },
      sync: () => {
        if (alive()) parent.sync();
      },
      emitHost: (type, payload) => {
        if (alive()) parent.emitHost(type, payload);
      },
      emitPlayer: (playerId, type, payload) => {
        if (alive()) parent.emitPlayer(playerId, type, payload);
      },
      finish: () => {
        if (!alive()) return;
        // Leave the inner game's own call stack before tearing it down.
        this.segment++;
        parent.setTimer(0, () => this.prepareNext());
      },
    };
  }

  private endChild(): void {
    for (const h of this.childTimers) this.ctx.clearTimer(h);
    this.childTimers.clear();
    if (this.child) {
      this.segment++;
      try {
        this.child.dispose();
      } catch {
        // A misbehaving inner game must not stop the mix.
      }
    }
    this.child = null;
    this.childReady = false;
  }

  private finish(): void {
    this.endChild();
    const names = [...this.played].map((id) => getGameMeta(id)?.name ?? id);
    const rounds = this.round;
    this.ctx.finish(rounds > 0 ? [`${rounds} round${rounds === 1 ? '' : 's'} across ${names.length} game${names.length === 1 ? '' : 's'}: ${names.join(', ')}`] : []);
  }

  handleInput(playerId: string, type: string, payload: unknown): void {
    if (this.phase === 'play' && this.child && this.childReady) this.child.handleInput(playerId, type, payload);
  }

  handleHostAction(type: string, payload: unknown): void {
    if (this.phase === 'intro') {
      if (type === 'skip') void this.launch();
      return;
    }
    this.child?.handleHostAction?.(type, payload);
  }

  onPlayerJoined(playerId: string): void {
    this.child?.onPlayerJoined?.(playerId);
  }

  onPlayerRemoved(playerId: string): void {
    this.child?.onPlayerRemoved?.(playerId);
  }

  onPlayerConnectionChanged(playerId: string, connected: boolean): void {
    this.child?.onPlayerConnectionChanged?.(playerId, connected);
  }

  hostView(): MixedHostView {
    return {
      game: 'mixed',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      next: nextInfo(this.nextGame ?? MIXED_META),
      introEndsAt: this.introEndsAt,
      leaderboard: this.ctx.scores.leaderboard(),
      inner: this.phase === 'play' && this.child && this.childReady ? this.child.hostView() : null,
      serverNow: this.ctx.now(),
    };
  }

  playerView(playerId: string): MixedPlayerView {
    return {
      game: 'mixed',
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      next: nextInfo(this.nextGame ?? MIXED_META),
      introEndsAt: this.introEndsAt,
      score: this.ctx.scores.get(playerId),
      rank: this.ctx.scores.rankOf(playerId),
      inner: this.phase === 'play' && this.child && this.childReady ? this.child.playerView(playerId) : null,
      serverNow: this.ctx.now(),
    };
  }

  dispose(): void {
    this.endChild();
    this.disposed = true;
    this.ctx.clearTimer(this.introTimer);
  }
}

/** Mixed Mode wraps the other game modules, so it is built from them rather than imported by them. */
export function createMixedModule(games: GameModule[]): GameModule {
  const modules = new Map(games.filter((g) => g.meta.id !== 'mixed').map((g) => [g.meta.id, g]));
  return {
    meta: MIXED_META,
    // The drawing games need a high input rate; every inner game validates its own input.
    inputRateLimit: { perSecond: 40, burst: 80 },
    canStart(settings, connected) {
      const ids = parseMulti(settings.games);
      if (!ids.some((id) => (getGameMeta(id)?.minPlayers ?? 99) <= Math.max(1, connected)))
        return 'None of the games in the mix can be played with this many players. Add a game or wait for more players.';
      return null;
    },
    create: (ctx) => new Mixed(ctx, modules),
  };
}
