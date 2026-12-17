/**
 * Browser end-to-end check for Emoji Decode, Hive Mind, Odd One Out, Fake Artist and Bomb Pass:
 * one host screen and four phones play a short game of each, using the lowest round settings.
 * Usage: start the server, then  node e2e/five-games.cjs  (BASE=http://host:port, SHOTS=dir, ONLY=id,id).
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
  for (const n of ['Aina', 'Badrul', 'Chen', 'Devi']) {
    const p = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
    p.on('pageerror', (e) => errors.push(n + ': ' + e.message));
    await p.goto(`${BASE}/play/${code}`);
    await p.getByTestId('join-nickname').fill(n);
    await p.getByTestId('join-submit').click();
    await p.getByTestId('me-name').waitFor();
    phones.push(p);
  }
  log('room', code, 'with 4 players');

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
  const until = async (fn, ms = 90000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await fn()) return true;
      await host.waitForTimeout(200);
    }
    throw new Error('timed out');
  };
  const vis = (page, id) => page.getByTestId(id).isVisible().catch(() => false);

  // ---------------- Emoji Decode
  if (want('emoji-decode')) {
    await begin('Knowledge', 'emoji-decode', ['Puzzles', 'Time per puzzle']);
    for (let r = 1; r <= 5; r++) {
      await phones[0].getByTestId('choice-0').waitFor({ timeout: 20000 });
      if (r === 1) await host.screenshot({ path: `${shots}/50-ed-question.png` });
      for (const [i, p] of phones.entries()) await p.getByTestId(`choice-${i}`).click();
      await host.getByTestId('ed-correct').waitFor({ timeout: 10000 });
      await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
      if (r === 1) {
        await host.waitForTimeout(1200);
        await host.screenshot({ path: `${shots}/51-ed-reveal.png` });
        await phones[0].screenshot({ path: `${shots}/52-phone-ed-result.png` });
      }
      log('emoji decode', r, (await host.getByTestId('ed-emojis').innerText()).trim(), '=', (await host.getByTestId('ed-correct').innerText()).split('\n')[0]);
      await host.getByTestId('ed-correct').waitFor({ state: 'detached', timeout: 15000 });
    }
    await until(finished);
    log('emoji decode finished');
  }

  // ---------------- Hive Mind (leader Aina merges two groups)
  if (want('hive-mind')) {
    await begin('Knowledge', 'hive-mind', ['Prompts', 'Answer time']);
    const answers = [
      ['Banana', 'bananas', 'Lemon', 'Corn'],
      ['Dog', 'dogs', 'Cat', 'Kitten'],
      ['Red', 'red', 'Blue', 'Green'],
    ];
    for (let r = 0; r < 3; r++) {
      await phones[0].getByTestId('hm-input').waitFor({ timeout: 20000 });
      log('hive mind prompt:', (await host.getByTestId('hm-prompt').innerText()).trim());
      for (const [i, p] of phones.entries()) {
        await p.getByTestId('hm-input').fill(answers[r][i]);
        await p.getByTestId('hm-submit').click();
      }
      await phones[0].getByTestId('hm-merge').waitFor({ timeout: 10000 });
      if (r === 0) {
        await host.screenshot({ path: `${shots}/53-hm-review.png` });
        await phones[0].screenshot({ path: `${shots}/54-phone-hm-merge.png` });
      }
      await phones[0].getByTestId('hive-group-2').click();
      await phones[0].getByTestId('hive-group-1').click();
      await host.waitForTimeout(400);
      if (await vis(phones[0], 'hive-group-2')) throw new Error('merge did not happen');
      await phones[0].getByTestId('hm-done').click();
      await phones[3].getByTestId('hm-result').waitFor({ timeout: 10000 });
      await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
      if (r === 0) {
        await host.waitForTimeout(1200);
        await host.screenshot({ path: `${shots}/55-hm-reveal.png` });
        await phones[3].screenshot({ path: `${shots}/56-phone-hm-result.png` });
      }
      log('hive mind round', r + 1, 'Devi:', (await phones[3].getByTestId('hm-result').innerText()).replace(/\n/g, ' | '));
    }
    await until(finished);
    log('hive mind finished');
  }

  // ---------------- Odd One Out
  if (want('odd-one-out')) {
    await begin('Creative', 'odd-one-out', ['Rounds', 'Clue time']);
    const clueWords = ['sunny', 'fluffy', 'loud', 'tiny'];
    for (let r = 1; r <= 2; r++) {
      await phones[0].getByTestId('ooo-word').waitFor({ timeout: 20000 });
      const words = await Promise.all(phones.map(async (p) => (await p.getByTestId('ooo-word').innerText()).trim()));
      log('odd one out words:', words.join(', '));
      if (r === 1) await phones[0].screenshot({ path: `${shots}/57-phone-ooo-word.png` });
      for (const [i, p] of phones.entries()) {
        await p.getByTestId('ooo-input').fill(clueWords[i]);
        await p.getByTestId('ooo-submit').click();
      }
      await phones[0].locator('[data-testid^=vote-]').first().waitFor({ timeout: 10000 });
      if (r === 1) await host.screenshot({ path: `${shots}/58-ooo-vote.png` });
      for (const p of phones) await p.locator('[data-testid^=vote-]').first().click();
      await host.getByTestId('ooo-odd').waitFor({ timeout: 10000 });
      await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
      if (r === 1) {
        await host.waitForTimeout(1200);
        await host.screenshot({ path: `${shots}/59-ooo-reveal.png` });
      }
      log('odd one out round', r, 'odd one:', (await host.getByTestId('ooo-odd').innerText()).trim());
      await host.getByTestId('ooo-odd').waitFor({ state: 'detached', timeout: 20000 });
    }
    await until(finished);
    log('odd one out finished');
  }

  // ---------------- Fake Artist (1 round, 1 line each)
  if (want('fake-artist')) {
    await begin('Creative', 'fake-artist', ['Rounds', 'Lines per player', 'Time per line']);
    let lines = 0;
    await phones[0].getByTestId('fa-pad').waitFor({ timeout: 20000 });
    const roles = await Promise.all(phones.map(async (p) => ((await vis(p, 'fa-secret')) ? 'artist' : 'faker')));
    log('fake artist roles:', roles.join(', '));
    await until(async () => {
      if (await phones[0].locator('[data-testid^=vote-]').first().isVisible().catch(() => false)) return true;
      for (const p of phones) {
        if (await p.getByText('Your turn: draw ONE line').isVisible().catch(() => false)) {
          const box = await p.getByTestId('fa-pad').boundingBox();
          const x0 = box.x + box.width * (0.2 + 0.15 * lines);
          await p.mouse.move(x0, box.y + box.height * 0.3);
          await p.mouse.down();
          for (let k = 1; k <= 8; k++) await p.mouse.move(x0 + k * 8, box.y + box.height * (0.3 + k * 0.05));
          await p.mouse.up();
          lines++;
          if (lines === 2) await host.screenshot({ path: `${shots}/60-fa-drawing.png` });
          if (lines === 2) await p.screenshot({ path: `${shots}/61-phone-fa-turn.png` });
          await host.waitForTimeout(900);
        }
      }
      return false;
    }, 120000);
    log('fake artist lines drawn:', lines);
    for (const p of phones) await p.locator('[data-testid^=vote-]').first().click();
    const faker = phones[roles.indexOf('faker')];
    await host.waitForTimeout(800);
    if (await vis(faker, 'fa-guess')) {
      await faker.getByTestId('fa-guess').fill('banana');
      await faker.getByRole('button', { name: 'Guess' }).click();
    }
    await host.getByTestId('fa-word').waitFor({ timeout: 40000 });
    await host.getByTestId('reveal-scoreboard').waitFor({ timeout: 5000 });
    await host.waitForTimeout(1200);
    await host.screenshot({ path: `${shots}/62-fa-reveal.png` });
    log('fake artist word', (await host.getByTestId('fa-word').innerText()).trim(), 'faker', (await host.getByTestId('fa-faker').innerText()).trim());
    await until(finished);
    log('fake artist finished');
  }

  // ---------------- Bomb Pass
  if (want('bomb-pass')) {
    await begin('Arcade', 'bomb-pass', ['Bombs']);
    let shotTaken = false;
    let answered = 0;
    let booms = 0;
    await until(async () => {
      if (await finished()) return true;
      if (await vis(host, 'bp-loser')) {
        booms++;
        if (booms === 1) {
          await host.waitForTimeout(1000);
          await host.screenshot({ path: `${shots}/65-bp-boom.png` });
        }
        log('bomb pass boom:', (await host.getByTestId('bp-loser').innerText()).trim());
        await host.getByTestId('bp-loser').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
        return false;
      }
      for (const p of phones) {
        if (await vis(p, 'bp-holding')) {
          if (!shotTaken) {
            shotTaken = true;
            await host.screenshot({ path: `${shots}/63-bp-live.png` });
            await p.screenshot({ path: `${shots}/64-phone-bp-holding.png` });
          }
          const btn = p.getByTestId(`bp-choice-${answered % 3}`);
          if (await btn.isEnabled().catch(() => false)) {
            await btn.click().catch(() => {});
            answered++;
          }
        }
      }
      await host.waitForTimeout(500);
      return false;
    }, 240000);
    log('bomb pass finished after', booms, 'booms and', answered, 'answers');
  }

  await host.screenshot({ path: `${shots}/69-final.png` });
  log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
