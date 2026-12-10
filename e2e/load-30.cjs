/**
 * Capacity check without browsers: one host + 30 Socket.IO players join a room, player 31 is rejected, everyone plays
 * a Reaction Rush round, then a player reconnects with their session token.
 * Usage: node e2e/load-30.cjs   (BASE=http://localhost:3000)
 */
const { io } = require('socket.io-client');
const BASE = process.env.BASE || 'http://localhost:3000';
const ack = (s, ev, payload) => new Promise((res) => s.timeout(8000).emit(ev, payload, (err, r) => res(err ? { ok: false, error: String(err) } : r)));
const connect = () => new Promise((res) => { const s = io(BASE, { transports: ['websocket'], forceNew: true }); s.on('net:ping', (t, cb) => cb(t)); s.on('connect', () => res(s)); });

(async () => {
  const host = await connect();
  const created = await ack(host, 'host:create', {});
  const code = created.roomCode;
  console.log('room', code);
  const players = [];
  for (let i = 0; i < 30; i++) {
    const s = await connect();
    const r = await ack(s, 'player:join', { roomCode: code, nickname: `Player ${i + 1}` });
    if (!r.ok) throw new Error(`join ${i + 1} failed: ${r.error}`);
    players.push({ s, id: r.playerId, token: r.sessionToken, view: null });
  }
  const extra = await connect();
  const rejected = await ack(extra, 'player:join', { roomCode: code, nickname: 'Player 31' });
  console.log('player 31 rejected:', !rejected.ok, '-', rejected.error);
  extra.close();

  for (const p of players) p.s.on('game:player', (v) => (p.view = v));
  let hostView = null;
  host.on('game:host', (v) => (hostView = v));
  await ack(host, 'host:selectGame', { gameId: 'reaction-rush', settings: { rounds: 3 } });
  const start = await ack(host, 'host:startGame', {});
  if (!start.ok) throw new Error(start.error);
  await ack(host, 'host:skipIntro', {});
  const t0 = Date.now();
  while (!(hostView && hostView.phase === 'go') && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 20));
  const goAt = Date.now();
  await Promise.all(players.map((p, i) => new Promise((r) => setTimeout(() => { p.s.emit('game:input', { type: 'tap', payload: { round: 1, early: false, clientMs: 150 + i * 5 } }); r(); }, 100 + i * 5))));
  while (!(hostView && hostView.phase === 'results') && Date.now() - goAt < 5000) await new Promise((r) => setTimeout(r, 20));
  const valid = hostView.results.filter((r) => r.timeMs !== null).length;
  console.log(`round closed in ${Date.now() - goAt} ms with ${valid}/30 valid taps; fastest ${hostView.results[0].nickname} ${hostView.results[0].timeMs} ms`);

  // Reconnect player 5 with their token: same identity, still 30 players.
  players[4].s.close();
  const again = await connect();
  const resumed = await ack(again, 'player:resume', { roomCode: code, sessionToken: players[4].token });
  console.log('player 5 resumed as same id:', resumed.ok && resumed.playerId === players[4].id);
  await ack(host, 'host:endRoom', {});
  for (const p of players) p.s.close();
  again.close();
  host.close();
  console.log('OK');
  process.exit(0);
})().catch((e) => {
  console.error('LOAD TEST FAILED', e);
  process.exit(1);
});
