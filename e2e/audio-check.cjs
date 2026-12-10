/**
 * Renders every sound effect and every music theme/mood offline (OfflineAudioContext) and reports loudness, to prove
 * the generated audio produces sound and never NaN/silence. Needs the Vite dev server: npm run dev -w frontend
 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:5173') + '/how-to-play');
  const res = await p.evaluate(async () => {
    const { SFX } = await import('/src/audio/sfx.ts');
    const { SequencerTrack, buildSpec } = await import('/src/audio/music.ts');
    const rms = (buf) => { const d = buf.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); };
    const out = { sfx: {}, music: {} };
    for (const [name, fn] of Object.entries(SFX)) {
      const ctx = new OfflineAudioContext(1, 44100 * 1.5, 44100);
      fn(ctx, ctx.destination, 0.01);
      out.sfx[name] = +rms(await ctx.startRendering()).toFixed(4);
    }
    for (const theme of ['platform', 'knowledge', 'creative', 'arcade']) for (const mood of ['lobby', 'active', 'reveal', 'leaderboard', 'winner']) {
      const spec = buildSpec(theme, mood);
      const secs = (60 / spec.bpm / 4) * 64 + 1;
      const ctx = new OfflineAudioContext(1, Math.ceil(44100 * secs), 44100);
      const t = new SequencerTrack(ctx, ctx.destination, spec, `${theme}.${mood}`);
      const step = 60 / spec.bpm / 4;
      for (let i = 0; i < 64; i++) t.schedule(i, 0.01 + i * step);
      const buf = await ctx.startRendering();
      const d = buf.getChannelData(0); let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      out.music[`${theme}.${mood}`] = { rms: +rms(buf).toFixed(4), peak: +peak.toFixed(2), secs: +secs.toFixed(1) };
    }
    return out;
  });
  console.log(JSON.stringify(res, null, 1));
  console.log('errors', errs);
  await b.close();
})();
