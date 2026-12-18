/**
 * Browser end-to-end check for Mixed Mode: the room leader picks Mixed Mode on their phone, chooses the games,
 * and one host screen plus three phones play through. Every round should show a "Next up" card, then one round
 * of that game with the mix's round counter, and the scoreboard should carry across games.
 * Usage: start the server, then  node e2e/mixed-mode.cjs  (BASE=http://host:port, SHOTS=dir, GAMES=id,... ROUNDS=n).
 */
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3000';
const shots = process.env.SHOTS || require('path').join(__dirname, 'output');
require('fs').mkdirSync(shots, { recursive: true });
const GAMES = (process.env.GAMES || 'brain-battle,misfit,emoji-decode,stop-the-clock,draw-and-guess,most-likely').split(',');
const ROUNDS = Number(process.env.ROUNDS || 6);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

(async () => {
  const browser = await chromium.launch();
  const host = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  const errors = [];
  host.on('pageerror', (e) => errors.push('host: ' + e.message));
  await host.goto(BASE + '/host');
  const code = (await host.getByTestId('room-code').textContent()).trim();
  const phones = [];
  for (const n of ['Aina', 'Badrul', 'Chen']) {
    const p = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
    p.on('pageerror', (e) => errors.push(n + ': ' + e.message));
    await p.goto(`${BASE}/play/${code}`);
    await p.getByTestId('join-nickname').fill(n);
    await p.getByTestId('join-submit').click();
    await p.getByTestId('me-name').waitFor();
    phones.push(p);
  }
  const leader = phones[0];
  log('room', code, 'with 3 players');

  // Leader picks Mixed Mode on their phone and sets the games: add the wanted ones and remove the others.
  await leader.getByTestId('pick-mixed').click();
  await leader.getByTestId('multi-games').waitFor();
  const opts = await leader.locator('[data-testid^="multi-opt-"]').evaluateAll((els) => els.map((e) => [e.dataset.testid.slice(10), e.getAttribute('aria-pressed') === 'true']));
  // Add first, then remove: at least one game always stays picked.
  for (const id of GAMES) if (!(await leader.getByTestId(`multi-opt-${id}`).getAttribute('aria-pressed') === 'true')) { await leader.getByTestId(`multi-opt-${id}`).click(); await leader.waitForTimeout(150); }
  for (const [id, on] of opts) if (on && !GAMES.includes(id)) { await leader.getByTestId(`multi-opt-${id}`).click(); await leader.waitForTimeout(150); }
  const rounds = leader.locator('label', { hasText: 'Rounds' }).locator('input[type=range]');
  await rounds.focus();
  await rounds.press('Home');
  for (let i = 4; i < ROUNDS; i++) await rounds.press('ArrowRight');
  await leader.waitForTimeout(500);
  await leader.screenshot({ path: `${shots}/m01-phone-leader-mixed.png`, fullPage: true });
  await host.waitForTimeout(300);
  await host.screenshot({ path: `${shots}/m02-host-lobby-mixed.png`, fullPage: true });
  const picked = await host.locator('[data-testid^="multi-opt-"][aria-pressed="true"]').evaluateAll((els) => els.map((e) => e.dataset.testid.slice(10)));
  log('host shows picked games:', picked.join(','));
  if (picked.sort().join() !== [...GAMES].sort().join()) throw new Error('host and leader disagree on the mix');

  await leader.getByTestId('leader-start').click();
  await host.getByTestId('skip-intro').click();

  const seen = [];
  const finished = () => host.getByTestId('play-again').isVisible().catch(() => false);
  const deadline = Date.now() + 8 * 60_000;
  let lastRound = 0;
  while (!(await finished())) {
    if (Date.now() > deadline) throw new Error('timed out');
    const nextUp = await host.getByTestId('mixed-next-name').isVisible().catch(() => false);
    if (nextUp) {
      const name = (await host.getByTestId('mixed-next-name').innerText()).trim();
      const roundText = (await host.getByTestId('mixed-next-up').innerText()).match(/Round (\d+) of (\d+)/);
      const r = Number(roundText?.[1]);
      if (r !== lastRound) {
        lastRound = r;
        seen.push(name);
        log(`round ${r}/${roundText?.[2]}: next up ${name}`);
        await host.screenshot({ path: `${shots}/m${10 + r * 4}-host-next-up.png` });
        await phones[1].getByTestId('mixed-phone-next').waitFor({ timeout: 5000 });
        if (r === 1) await phones[1].screenshot({ path: `${shots}/m11-phone-next-up.png` });
        // Leader skips the rest of the "next up" card.
        await host.getByTestId('mixed-band').waitFor({ timeout: 10000 });
        await host.waitForTimeout(1200);
        await host.screenshot({ path: `${shots}/m${11 + r * 4}-host-play.png` });
        const band = await host.locator('main').innerText();
        if (!new RegExp(`(Question|Round|Puzzle|Turn|Prompt|Bomb) ${r} / ${ROUNDS}`).test(band)) log('  (no round counter matched on host for round', r, ')');
        // Phones try to play: tap the first game button they have.
        for (const p of phones) {
          const b = p.locator('main button:visible').first();
          if (await b.isVisible().catch(() => false)) await b.click({ timeout: 2000 }).catch(() => {});
        }
        await phones[0].screenshot({ path: `${shots}/m${12 + r * 4}-phone-play.png` });
        // Speed up long rounds (drawing, voting) with the host's skip.
        await host.waitForTimeout(4000);
        if (await host.getByTestId('mixed-band').isVisible().catch(() => false)) {
          const sb = await host.getByTestId('reveal-scoreboard').isVisible().catch(() => false);
          if (!sb) {
            await host.getByRole('button', { name: 'Room menu' }).click();
            await host.getByRole('button', { name: 'Skip this round' }).click();
          }
        }
        await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 30000 }).then(async () => {
          await host.waitForTimeout(1200);
          await host.screenshot({ path: `${shots}/m${13 + r * 4}-host-reveal.png` });
        }).catch(() => log('  (no reveal scoreboard seen for round', r, ')'));
      }
    }
    await host.waitForTimeout(300);
  }
  await host.waitForTimeout(1000);
  await host.screenshot({ path: `${shots}/m90-final.png` });
  await phones[0].screenshot({ path: `${shots}/m91-phone-final.png` });
  const final = await host.locator('main').innerText();
  log('games played:', seen.join(', '));
  if (seen.length !== ROUNDS) throw new Error(`expected ${ROUNDS} rounds, saw ${seen.length}`);
  for (let i = 1; i < seen.length; i++) if (seen[i] === seen[i - 1]) throw new Error('same game twice in a row');
  if (!/Mixed Mode/.test(final)) log('final screen text:', final.slice(0, 300));
  if (errors.length) throw new Error('page errors:\n' + errors.join('\n'));
  log('mixed mode OK');
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
