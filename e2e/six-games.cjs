/**
 * Browser end-to-end check for Closest Wins, Memory Rush, Caption Battle, Story Chain, Tap Frenzy and Pattern Memory:
 * one host screen and three phones play a short game of each, using the lowest round settings.
 * Usage: start the server, then  node e2e/six-games.cjs  (BASE=http://host:port, SHOTS=dir to override).
 */
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3000';
const shots = process.env.SHOTS || require('path').join(__dirname, 'output');
require('fs').mkdirSync(shots, { recursive: true });
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const want = (id) => ONLY.length === 0 || ONLY.includes(id);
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
  log('room', code, 'with 3 players');

  const setMin = async (label) => {
    const el = host.locator('label', { hasText: label }).locator('input[type=range]');
    await el.focus();
    await el.press('Home');
  };
  const begin = async (tab, id, mins) => {
    if (await host.getByTestId('back-to-selection').isVisible().catch(() => false)) await host.getByTestId('back-to-selection').click();
    await host.getByRole('tab', { name: tab }).click();
    await host.getByTestId(`pick-${id}`).click();
    await host.waitForTimeout(600); // let the new game's settings panel replace the previous one
    for (const m of mins) await setMin(m);
    await host.waitForTimeout(300);
    await host.getByTestId('start-game').click();
    await host.getByTestId('skip-intro').click();
  };
  const finished = () => host.getByTestId('play-again').isVisible().catch(() => false);
  const until = async (fn, ms = 60000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await fn()) return true;
      await host.waitForTimeout(250);
    }
    throw new Error('timed out');
  };
  const vis = (page, id) => page.getByTestId(id).isVisible().catch(() => false);

  // ---------------- Closest Wins
  if (want('closest-wins')) {
  await begin('Knowledge', 'closest-wins', ['Questions', 'Time per question']);
  for (let r = 1; r <= 3; r++) {
    await phones[0].getByTestId('cw-input').waitFor({ timeout: 20000 });
    for (const [i, p] of phones.entries()) {
      await p.getByTestId('cw-input').fill(String(100 * (i + 1)));
      await p.getByTestId('cw-submit').click();
    }
    await host.getByTestId('cw-answer').waitFor({ timeout: 10000 });
    await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
    if (r === 1) await host.waitForTimeout(1200);
    if (r === 1) await host.screenshot({ path: `${shots}/30-cw-reveal.png` });
    log('closest wins round', r, 'answer', (await host.getByTestId('cw-answer').innerText()).trim());
  }
  await until(finished);
  log('closest wins finished');
  }

  // ---------------- Memory Rush
  if (want('memory-rush')) {
  await begin('Knowledge', 'memory-rush', ['Rounds']);
  for (let r = 1; r <= 3; r++) {
    await host.getByTestId('mr-memorise').waitFor({ timeout: 20000 });
    if (r === 1) {
      await host.screenshot({ path: `${shots}/31-mr-memorise.png` });
      await phones[0].screenshot({ path: `${shots}/32-phone-mr-memorise.png` });
    }
    await phones[0].getByTestId('mr-choice-0').waitFor({ timeout: 20000 });
    if (await host.getByTestId('mr-memorise').isVisible()) throw new Error('items still visible during question');
    for (const [i, p] of phones.entries()) await p.getByTestId(`mr-choice-${i}`).click();
    await phones[0].getByTestId('mr-result').waitFor({ timeout: 10000 });
    await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
    if (r === 1) {
      await host.waitForTimeout(1200);
      await host.screenshot({ path: `${shots}/32b-mr-reveal.png` });
    }
    log('memory rush round', r, 'question:', (await host.getByTestId('mr-question').innerText()).trim());
  }
  await until(finished);
  log('memory rush finished');
  }

  // ---------------- Tap Frenzy (round 1 tap, round 2 left-right)
  if (want('tap-frenzy')) {
  await begin('Arcade', 'tap-frenzy', ['Rounds', 'Round length']);
  for (let r = 1; r <= 2; r++) {
    await phones[0].waitForSelector('[data-testid=tf-button], [data-testid=tf-L]', { timeout: 20000 });
    const alt = await vis(phones[0], 'tf-L');
    const taps = [30, 18, 9];
    await Promise.all(
      phones.map(async (p, i) => {
        for (let t = 0; t < taps[i]; t++) {
          await p.getByTestId(alt ? (t % 2 ? 'tf-R' : 'tf-L') : 'tf-button').dispatchEvent('pointerdown');
          await p.waitForTimeout(60);
        }
      }),
    );
    if (r === 1) await host.screenshot({ path: `${shots}/33-tf-live.png` });
    await host.getByTestId('tf-results').waitFor({ timeout: 20000 });
    const counts = await Promise.all(phones.map(async (p) => (await p.getByTestId('tf-result').innerText()).split('\n')[1]));
    log('tap frenzy round', r, alt ? '(left-right)' : '(tap)', 'counted', counts.join(', '));
    if (r === 1) await phones[0].screenshot({ path: `${shots}/34-phone-tf-result.png` });
  }
  await until(finished);
  log('tap frenzy finished');
  }

  // ---------------- Pattern Memory: read the pattern off the host during playback, then repeat it
  if (want('pattern-memory')) {
  await begin('Arcade', 'pattern-memory', ['Rounds', 'Starting length']);
  for (let r = 1; r <= 3; r++) {
    await host.getByText('Watch the pattern…').waitFor({ timeout: 20000 });
    const seen = [];
    let lastKey = null;
    while (await host.getByText('Watch the pattern…').isVisible().catch(() => false)) {
      const key = await host.evaluate(() => {
        const pads = [...document.querySelectorAll('[data-testid^=pad-]')];
        const i = pads.findIndex((b) => (b.style.filter || '').includes('1.35'));
        return i < 0 ? null : i;
      });
      if (key !== null && key !== lastKey) seen.push(key);
      lastKey = key;
      await host.waitForTimeout(30);
    }
    if (r === 1) await phones[0].screenshot({ path: `${shots}/35-phone-pm-input.png` });
    await phones[0].getByTestId('pm-status').waitFor();
    for (const pad of seen) {
      await phones[0].getByTestId(`pad-${pad}`).dispatchEvent('pointerdown');
      await phones[0].waitForTimeout(80);
    }
    await phones[1].getByTestId(`pad-${(seen[0] + 1) % 4}`).dispatchEvent('pointerdown'); // wrong on purpose
    await host.getByText('Round results').waitFor({ timeout: 30000 });
    const res = (await phones[0].getByTestId('pm-result').innerText()).replace(/\s+/g, ' ');
    log('pattern memory round', r, 'seen', seen.join(''), '→ Aina:', res);
    if (r === 1) await host.screenshot({ path: `${shots}/36-pm-results.png` });
  }
  await until(finished);
  log('pattern memory finished');
  }

  // ---------------- Caption Battle and Story Chain (write, vote, reveal)
  const writeVote = async (id, rounds, shotPrefix) => {
    for (let r = 1; r <= rounds; r++) {
      for (const [i, p] of phones.entries()) {
        await p.getByTestId('wv-input').waitFor({ timeout: 20000 });
        await p.getByTestId('wv-input').fill(`${['Purrfect', 'Big mood', 'Plot twist'][i]} line ${r}`);
        await p.getByTestId('wv-submit').click();
      }
      await host.getByTestId('wv-host-vote').waitFor({ timeout: 10000 });
      const voteText = await host.getByTestId('wv-host-vote').innerText();
      if (/Aina|Badrul|Chen/.test(voteText)) throw new Error('author names shown during voting');
      if (r === 1) await host.screenshot({ path: `${shots}/${shotPrefix}-vote.png` });
      for (const p of phones) await p.getByTestId('wv-vote-0').click();
      await host.getByTestId('wv-host-reveal').waitFor({ timeout: 10000 });
      if (r === 1) await host.screenshot({ path: `${shots}/${shotPrefix}-reveal.png` });
      log(id, 'round', r, 'revealed');
    }
  };
  if (want('caption-battle')) {
    await begin('Creative', 'caption-battle', ['Rounds']);
    await host.getByTestId('cb-scene').waitFor();
    await writeVote('caption battle', 2, '37-cb');
    await until(finished);
    log('caption battle finished');
  }

  await begin('Creative', 'story-chain', ['Lines to add']);
  await writeVote('story chain', 3, '38-sc');
  await host.getByTestId('sc-final').waitFor({ timeout: 30000 });
  await host.screenshot({ path: `${shots}/39-sc-story.png` });
  log('story:', (await host.getByTestId('sc-final').innerText()).replace(/\s+/g, ' ').slice(0, 300));
  await until(finished);
  await host.waitForTimeout(1500);
  await host.screenshot({ path: `${shots}/40-sc-results.png` });
  log('story chain finished');

  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
})().catch((e) => {
  console.error('E2E FAILED', e);
  process.exit(1);
});
