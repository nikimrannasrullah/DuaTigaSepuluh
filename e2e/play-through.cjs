/**
 * Full browser end-to-end check: one host screen and three phones play Brain Battle, Draw & Guess and Reaction Rush,
 * plus duplicate nickname rejection, player reconnect, host reconnect and ending the room.
 * Usage: start the server (npm run build && npm start), then  node e2e/play-through.cjs  (BASE=http://host:port to override).
 */
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3000';
const shots = process.env.SHOTS || require('path').join(__dirname, 'output');
require('fs').mkdirSync(shots, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

(async () => {
  const browser = await chromium.launch();
  const hostCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const host = await hostCtx.newPage();
  const errors = [];
  host.on('pageerror', (e) => errors.push('host: ' + e.message));
  await host.goto(BASE + '/');
  await host.screenshot({ path: `${shots}/01-home.png` });
  await host.goto(BASE + '/host');
  const code = (await host.getByTestId('room-code').textContent()).trim();
  log('room', code);

  const names = ['Aina', 'Badrul', 'Chen'];
  const phones = [];
  for (const n of names) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(n + ': ' + e.message));
    await p.goto(`${BASE}/play/${code}`);
    await p.getByTestId('join-nickname').fill(n);
    await p.getByTestId('join-submit').click();
    // The first player becomes the room leader and gets the game picker on their phone.
    if (phones.length === 0) await p.getByTestId('leader-lobby').waitFor();
    else await p.getByText("You're in!").waitFor();
    phones.push(p);
  }
  await host.getByTestId('player-count').getByText('3 / 30').waitFor();
  log('3 players joined');
  if (!(await phones[1].getByText('Aina (room leader)').isVisible())) throw new Error('leader not shown to other players');
  if (await phones[1].getByTestId('leader-lobby').isVisible()) throw new Error('non-leader sees leader controls');
  // Duplicate nickname rejected
  {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const p = await ctx.newPage();
    await p.goto(`${BASE}/play/${code}`);
    await p.getByTestId('join-nickname').fill('aina');
    await p.getByTestId('join-submit').click();
    await p.getByText('already taken').waitFor();
    log('duplicate nickname rejected');
    await ctx.close();
  }
  // Reconnect: reload a phone, same identity, no duplicate
  await phones[1].reload();
  await phones[1].getByText("You're in!").waitFor();
  await host.waitForTimeout(500);
  if (!(await host.getByTestId('player-count').textContent()).includes('3 / 30')) throw new Error('duplicate after reconnect');
  log('reconnect ok:', await phones[1].getByTestId('me-name').textContent());
  await phones[0].screenshot({ path: `${shots}/03-phone-waiting.png` });

  const setMin = async (label) => {
    const el = host.locator('label', { hasText: label }).locator('input[type=range]');
    await el.focus();
    await el.press('Home');
  };

  // ---------------- Brain Battle
  await host.getByTestId('pick-brain-battle').click();
  await setMin('Questions');
  await setMin('Time per question');
  await host.waitForTimeout(300);
  await host.screenshot({ path: `${shots}/02-lobby.png` });
  await host.getByTestId('start-game').click();
  await host.getByTestId('skip-intro').waitFor();
  await host.screenshot({ path: `${shots}/04-intro.png` });
  await phones[0].screenshot({ path: `${shots}/05-phone-intro.png` });
  await host.getByTestId('skip-intro').click();
  let q = 0;
  while (true) {
    const done = await Promise.race([
      host.getByTestId('question-text').waitFor({ timeout: 30000 }).then(() => false),
      host.getByTestId('play-again').waitFor({ timeout: 30000 }).then(() => true),
    ]);
    if (done) break;
    // wait until the question phase (answer-progress visible)
    try { await host.getByTestId('answer-progress').waitFor({ timeout: 15000 }); } catch { continue; }
    q++;
    if (q === 1) {
      await host.waitForTimeout(600);
      await host.screenshot({ path: `${shots}/06-bb-question.png` });
      await phones[0].screenshot({ path: `${shots}/07-phone-bb-question.png` });
    }
    for (const [i, p] of phones.entries()) {
      if (await p.getByTestId('choice-0').isVisible().catch(() => false)) await p.getByTestId(`choice-${i % 2}`).click();
      else if (await p.getByTestId('answer-input').isVisible().catch(() => false)) {
        const ph = (await p.getByTestId('answer-input').getAttribute('placeholder')) || '';
        await p.getByTestId('answer-input').fill(ph.startsWith('Number') ? String(7 + i) : i === 0 ? 'Tokyo' : 'Paris');
        await p.getByTestId('answer-submit').click();
      }
    }
    await phones[0].getByTestId('bb-result').waitFor({ timeout: 15000 });
    // The answer reveal shows the scoreboard on the same screen (no separate leaderboard step).
    await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
    await phones[0].getByTestId('phone-rank-line').waitFor({ timeout: 5000 });
    if (q === 1) {
      await host.waitForTimeout(1200);
      await host.screenshot({ path: `${shots}/08-bb-reveal.png` });
      await phones[0].screenshot({ path: `${shots}/09-phone-bb-result.png` });
    }
    log('question', q, 'answered and revealed');
    await host.getByTestId('answer-progress').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
    // No separate leaderboard step between questions: the scoreboard rides on the reveal screen.
    if (await host.getByRole('heading', { name: 'Leaderboard' }).isVisible().catch(() => false)) throw new Error('leaderboard shown between questions');
  }
  await host.getByRole('heading', { name: 'Leaderboard' }).waitFor({ timeout: 15000 });
  await host.waitForTimeout(2500);
  await host.screenshot({ path: `${shots}/11-bb-results.png` });
  log('brain battle finished after', q, 'questions');

  // ---------------- Draw & Guess
  await host.getByTestId('back-to-selection').click();
  await host.getByRole('tab', { name: 'Creative' }).click();
  await host.getByTestId('pick-draw-and-guess').click();
  await setMin('Drawing turns');
  await setMin('Drawing time');
  await host.locator('label', { hasText: 'Limited ink' }).locator('select').selectOption('always');
  await host.waitForTimeout(300);
  await host.getByTestId('start-game').click();
  await host.getByTestId('skip-intro').click();
  for (let turn = 1; turn <= 2; turn++) {
    let drawer = null;
    for (let tries = 0; tries < 60 && !drawer; tries++) {
      for (const p of phones) if (await p.getByTestId('word-0').isVisible().catch(() => false)) drawer = p;
      if (!drawer) await host.waitForTimeout(250);
    }
    if (!drawer) throw new Error('no drawer found');
    await drawer.getByTestId('word-0').click();
    const word = (await drawer.getByTestId('secret-word').textContent()).trim();
    log('turn', turn, 'word', word);
    const box = await drawer.getByTestId('draw-canvas').boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2, r = box.width / 3;
    await drawer.mouse.move(cx + r, cy);
    await drawer.mouse.down();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.15) await drawer.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a), { steps: 2 });
    await drawer.mouse.up();
    await drawer.mouse.move(cx - r / 3, cy - r / 4); await drawer.mouse.down(); await drawer.mouse.move(cx - r / 3 + 2, cy - r / 4 + 30, { steps: 5 }); await drawer.mouse.up();
    await drawer.mouse.move(cx + r / 3, cy - r / 4); await drawer.mouse.down(); await drawer.mouse.move(cx + r / 3 + 2, cy - r / 4 + 30, { steps: 5 }); await drawer.mouse.up();
    await drawer.waitForTimeout(500);
    const guessers = phones.filter((p) => p !== drawer);
    // Guessers and the big screen get a subtle clue that never contains the word.
    const clue = (await guessers[0].getByTestId('word-clue').innerText()).trim();
    if (!clue || clue.toLowerCase().includes(word.toLowerCase())) throw new Error('bad clue: ' + clue);
    await host.getByTestId('word-clue').waitFor();
    await host.getByTestId('ink-meter').waitFor();
    if (turn === 1) log('ink meter:', (await host.getByTestId('ink-meter').innerText()).replace(/\s+/g, ' '));
    if (turn === 1) log('clue shown:', clue);
    await guessers[0].getByTestId('guess-input').fill('definitely wrong');
    await guessers[0].getByTestId('guess-submit').click();
    await host.waitForTimeout(400);
    if (turn === 1) {
      await host.screenshot({ path: `${shots}/12-dg-host-drawing.png` });
      await drawer.screenshot({ path: `${shots}/13-phone-dg-drawer.png` });
      await guessers[0].screenshot({ path: `${shots}/14-phone-dg-guesser.png` });
    }
    // host never shows the secret word or guess text while drawing
    const hostText = await host.locator('main').innerText();
    if (hostText.toLowerCase().includes('definitely wrong')) throw new Error('guess text leaked to host');
    for (const g of guessers) {
      await g.getByTestId('guess-input').fill(word.toUpperCase());
      await g.getByTestId('guess-submit').click();
    }
    await host.getByTestId('dg-word').waitFor({ timeout: 10000 });
    await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
    if (turn === 1) await host.waitForTimeout(1000);
    if (turn === 1) await host.screenshot({ path: `${shots}/15-dg-reveal.png` });
    log('turn', turn, 'guessed by all');
  }
  await host.getByTestId('play-again').waitFor({ timeout: 30000 });
  await host.waitForTimeout(2000);
  await host.screenshot({ path: `${shots}/16-dg-results.png` });
  log('draw & guess finished');

  // ---------------- Reaction Rush, run from the room leader's phone
  const leader = phones[0];
  await leader.getByTestId('leader-play-again').waitFor();
  await host.getByTestId('back-to-selection').click();
  await leader.getByTestId('leader-lobby').waitFor();
  await leader.getByRole('tab', { name: 'Arcade' }).click();
  await leader.getByTestId('leader-pick-reaction-rush').click();
  await host.getByTestId('pick-reaction-rush').waitFor(); // host screen follows the leader's pick
  await setMin('Rounds');
  await host.waitForTimeout(300);
  await leader.screenshot({ path: `${shots}/16b-phone-leader-lobby.png` });
  await leader.getByTestId('leader-start').click();
  await leader.getByTestId('leader-skip-intro').click();
  log('reaction rush started from the leader phone');
  for (let round = 1; round <= 3; round++) {
    await host.getByTestId('rr-wait').waitFor({ timeout: 20000 });
    if (round === 1) {
      await host.screenshot({ path: `${shots}/17-rr-wait.png` });
      await phones[0].screenshot({ path: `${shots}/18-phone-rr-wait.png` });
    }
    if (round === 2) await phones[2].getByTestId('rr-button').dispatchEvent('pointerdown'); // false start
    await host.getByTestId('rr-go').waitFor({ timeout: 10000 });
    if (round === 1) await host.screenshot({ path: `${shots}/19-rr-go.png` });
    await phones[0].getByText('TAP!').waitFor({ timeout: 5000 });
    for (const [i, p] of phones.entries()) {
      if (round === 2 && i === 2) continue;
      await p.waitForTimeout(80 + i * 60);
      await p.getByTestId('rr-button').dispatchEvent('pointerdown');
    }
    await phones[0].getByTestId('rr-result').waitFor({ timeout: 10000 });
    await host.waitForTimeout(800);
    if (round === 2) {
      await host.screenshot({ path: `${shots}/20-rr-results.png` });
      await phones[2].screenshot({ path: `${shots}/21-phone-rr-falsestart.png` });
      await phones[0].screenshot({ path: `${shots}/22-phone-rr-result.png` });
    }
    log('reaction round', round, 'done');
  }
  await host.getByTestId('play-again').waitFor({ timeout: 30000 });
  await host.waitForTimeout(2000);
  await host.screenshot({ path: `${shots}/23-rr-results-final.png` });
  await phones[0].screenshot({ path: `${shots}/24-phone-final.png` });
  log('reaction rush finished');

  // Host reconnect: reload host, same room
  await host.reload();
  await host.getByTestId('play-again').waitFor({ timeout: 10000 });
  log('host reload resumed the same room');

  // End room → phones see closed
  await host.getByRole('button', { name: 'Room menu' }).click();
  await host.getByTestId('end-room').click();
  await phones[0].getByText('Room closed').waitFor({ timeout: 5000 });
  log('end room ok');

  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
})().catch((e) => {
  console.error('E2E FAILED', e);
  process.exit(1);
});
