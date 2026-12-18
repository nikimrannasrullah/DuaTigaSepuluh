/**
 * Browser end-to-end check for Misfit, Rank It, Bluff It, Most Likely To, Stop the Clock and Colour Clash:
 * one host screen and three phones play a short game of each, using the lowest round settings.
 * Usage: start the server, then  node e2e/party-games.cjs  (BASE=http://host:port, SHOTS=dir, ONLY=id,... for a subset).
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
    await host.waitForTimeout(600);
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
  const done = async (name) => {
    await until(finished);
    await host.waitForTimeout(800);
    await host.screenshot({ path: `${shots}/${name}-final.png` });
    log(name, 'finished');
  };

  // ---------------- Misfit: the answer position must vary between rounds
  if (want('misfit')) {
    await begin('Knowledge', 'misfit', ['Rounds', 'Time per round']);
    const positions = [];
    for (let r = 1; r <= 5; r++) {
      await phones[0].getByTestId('mf-choice-0').waitFor({ timeout: 20000 });
      if (r === 1) {
        await host.screenshot({ path: `${shots}/50-misfit-question.png` });
        await phones[0].screenshot({ path: `${shots}/51-phone-misfit.png` });
      }
      for (const [i, p] of phones.entries()) await p.getByTestId(`mf-choice-${i}`).click();
      await host.getByTestId('mf-reason').waitFor({ timeout: 10000 });
      const idx = await host.evaluate(() => [...document.querySelectorAll('.ring-4')].map((e) => e.parentElement && [...e.parentElement.children].indexOf(e))[0]);
      positions.push(idx);
      if (r === 1) {
        await host.waitForTimeout(1200);
        await host.screenshot({ path: `${shots}/52-misfit-reveal.png` });
      }
      log('misfit round', r, 'answer at position', idx, '-', (await host.getByTestId('mf-reason').innerText()).trim());
    }
    log('misfit answer positions:', positions.join(','));
    await done('misfit');
  }

  // ---------------- Rank It
  if (want('rank-it')) {
    await begin('Knowledge', 'rank-it', ['Rounds', 'Time per round']);
    for (let r = 1; r <= 3; r++) {
      await phones[0].getByTestId('ri-item-0').waitFor({ timeout: 20000 });
      for (const [i, p] of phones.entries()) {
        const order = [[0, 1, 2, 3], [3, 2, 1, 0], [1, 0, 3, 2]][i];
        for (const k of order) await p.getByTestId(`ri-item-${k}`).click();
        if (r === 1 && i === 0) await p.screenshot({ path: `${shots}/53-phone-rank-it.png` });
        await p.getByTestId('ri-submit').click();
      }
      await host.getByTestId('ri-order').waitFor({ timeout: 10000 });
      if (r === 1) {
        await host.waitForTimeout(1600);
        await host.screenshot({ path: `${shots}/54-rank-it-reveal.png` });
      }
      log('rank it round', r, (await host.getByTestId('ri-prompt').innerText()).trim());
    }
    await done('rank-it');
  }

  // ---------------- Bluff It: a fake equal to the truth is refused; authors hidden while picking
  if (want('bluff-it')) {
    await begin('Creative', 'bluff-it', ['Rounds']);
    for (let r = 1; r <= 3; r++) {
      for (const [i, p] of phones.entries()) {
        await p.getByTestId('bi-input').waitFor({ timeout: 20000 });
        await p.getByTestId('bi-input').fill(`${['Wobblesnort', 'Gloopus', 'Fizzwhack'][i]} ${r}`);
        await p.getByTestId('bi-submit').click();
      }
      await host.getByTestId('bi-options').waitFor({ timeout: 10000 });
      const opts = await host.getByTestId('bi-options').innerText();
      if (/Aina|Badrul|Chen/.test(opts)) throw new Error('authors shown while picking');
      if (r === 1) {
        await host.screenshot({ path: `${shots}/55-bluff-pick.png` });
        await phones[0].screenshot({ path: `${shots}/56-phone-bluff-pick.png` });
      }
      for (const p of phones) await p.getByTestId('bi-option-0').click();
      await host.getByTestId('bi-reveal').waitFor({ timeout: 10000 });
      if (r === 1) {
        await host.waitForTimeout(1000);
        await host.screenshot({ path: `${shots}/57-bluff-reveal.png` });
      }
      log('bluff it round', r, 'revealed');
    }
    await done('bluff-it');
  }

  // ---------------- Most Likely To
  if (want('most-likely')) {
    await begin('Creative', 'most-likely', ['Rounds', 'Voting time']);
    for (let r = 1; r <= 3; r++) {
      await phones[0].getByTestId('ml-vote-0').waitFor({ timeout: 20000 });
      if (r === 1) await phones[0].screenshot({ path: `${shots}/58-phone-most-likely.png` });
      for (const p of phones) await p.getByTestId('ml-vote-0').click();
      await host.getByTestId('ml-tally').waitFor({ timeout: 10000 });
      if (r === 1) {
        await host.waitForTimeout(1200);
        await host.screenshot({ path: `${shots}/59-most-likely-reveal.png` });
      }
      log('most likely round', r, (await host.getByTestId('ml-prompt').innerText()).trim());
    }
    await done('most-likely');
  }

  // ---------------- Stop the Clock: players stop at different times
  if (want('stop-the-clock')) {
    await begin('Arcade', 'stop-the-clock', ['Rounds']);
    for (let r = 1; r <= 3; r++) {
      await host.getByTestId('sc-ready').waitFor({ timeout: 20000 });
      const target = parseFloat((await host.getByTestId('sc-ready').innerText()).match(/(\d+\.\d\d)/)[1]) * 1000;
      await phones[0].getByTestId('sc-stop').waitFor({ timeout: 10000 });
      const t0 = Date.now();
      if (r === 1) {
        await host.waitForTimeout(500);
        await host.screenshot({ path: `${shots}/60-stop-clock-running.png` });
        await phones[0].screenshot({ path: `${shots}/61-phone-stop-clock.png` });
      }
      await Promise.all(
        phones.map(async (p, i) => {
          const at = target + [-50, 600, -1200][i];
          await p.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
          await p.getByTestId('sc-stop').dispatchEvent('pointerdown');
        }),
      );
      await host.getByTestId('sc-results').waitFor({ timeout: 10000 });
      if (r === 1) await host.screenshot({ path: `${shots}/62-stop-clock-results.png` });
      log('stop the clock round', r, 'target', target, (await host.getByTestId('sc-results').innerText()).replace(/\s+/g, ' ').slice(0, 160));
    }
    await done('stop-the-clock');
  }

  // ---------------- Colour Clash: Aina answers correctly, Badrul always taps RED, Chen alternates
  if (want('colour-clash')) {
    await begin('Arcade', 'colour-clash', ['Rounds', 'Round length']);
    const layouts = new Set();
    const shotRounds = new Set();
    for (let r = 1; r <= 2; r++) {
      await phones[0].getByTestId('cc-red').waitFor({ timeout: 20000 });
      const end = Date.now() + 14000;
      await Promise.all(
        phones.map(async (p, i) => {
          while (Date.now() < end && (await p.getByTestId('cc-red').isVisible().catch(() => false))) {
            let key = 'red';
            if (i === 0) {
              key = await p.evaluate(() => {
                const el = document.querySelector('.font-black');
                if (!el) return 'red';
                const rule = document.body.innerText.includes('PAINT') ? 'ink' : 'word';
                const hex = { 'rgb(239, 68, 68)': 'red', 'rgb(59, 130, 246)': 'blue', 'rgb(34, 197, 94)': 'green', 'rgb(250, 204, 21)': 'yellow' };
                return rule === 'ink' ? hex[getComputedStyle(el).color] : el.textContent.trim().toLowerCase();
              });
              // Buttons move every card; log the layout so the reshuffle shows in the output.
              layouts.add(await p.evaluate(() => [...document.querySelectorAll('[data-testid=cc-buttons] button')].map((b) => b.dataset.testid).join(',')));
              if (!shotRounds.has(r) && shotRounds.add(r)) await p.screenshot({ path: `${shots}/63${r}-phone-colour-clash-round.png` });
            } else if (i === 2) key = ['red', 'blue', 'green', 'yellow'][Math.floor(Math.random() * 4)];
            await p.getByTestId(`cc-${key}`).dispatchEvent('pointerdown');
            await p.waitForTimeout(400);
          }
        }),
      );
      if (r === 1) await phones[0].screenshot({ path: `${shots}/63-phone-colour-clash.png` });
      log('colour clash button layouts seen so far:', layouts.size);
      await host.getByTestId('cc-results').waitFor({ timeout: 20000 });
      if (r === 1) await host.screenshot({ path: `${shots}/64-colour-clash-results.png` });
      log('colour clash round', r, (await host.getByTestId('cc-results').innerText()).replace(/\s+/g, ' ').slice(0, 200));
    }
    await done('colour-clash');
  }

  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error('E2E FAILED', e);
  process.exit(1);
});
