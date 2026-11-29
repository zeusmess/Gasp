// node render.js [key,...] [--stills t1,t2,...]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const SPECS = require(process.env.SPECS || './specs.js'), VO = process.env.VO || 'vo', SUFFIX = process.env.SUFFIX || '-vo', OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), si = args.indexOf('--stills');
const stills = si >= 0 ? args[si + 1].split(',').map(Number) : null;
const only = args[0] && !args[0].startsWith('--') ? args[0].split(',') : null;
const FPS = 30;
function timed(spec) {
  const { K, T } = JSON.parse(fs.readFileSync(path.join(__dirname, VO, spec.key + '.json')));
  const cues = spec.cues.map(c => { const nx = (K[c.seg + 1] ? K[c.seg + 1][0] : T) - .15;
    return c.off !== undefined ? { ...c, a: K[c.seg][0] + c.off - .2, b: Math.min(nx, K[c.seg][0] + c.end) } : { ...c, a: K[c.seg][0] - .25, b: nx }; });
  const words = spec.dua.words.filter(w => w !== '|').length, [a, b] = K[spec.dua.seg];
  return { ...spec, K, T, cues, dua: { ...spec.dua, at: a + .1, per: Math.min(.9, (b - a) * .82 / words) }, cover: K[spec.dua.seg + 1][0] + 1 };
}
async function load(page, spec, seed) {
  await page.goto('file://' + path.join(__dirname, 'dua.html'));
  const { run, ...data } = spec;
  await page.evaluate(async ([d, src]) => { d.run = src.startsWith('function') ? eval('(' + src + ')') : eval('({' + src + '})').run; await window.setup(d, 3); }, [data, run.toString()]);
}
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [i, raw] of SPECS.entries()) {
    if (only && !only.includes(raw.key)) continue;
    const spec = timed(raw);
    await load(page, spec, i + 1);
    const base = path.join(OUT, spec.key + SUFFIX);
    if (stills) { for (const t of stills) { await page.evaluate(x => window.setT(x), t); await page.screenshot({ path: `${base}-t${t}.jpg`, type: 'jpeg', quality: 85 }); } continue; }
    const T = spec.T, seed = i + 3;
    const rain = `anoisesrc=color=pink:amplitude=0.5:seed=${seed * 7 + 1}:r=44100:d=${T}`, rain2 = `anoisesrc=color=pink:amplitude=0.5:seed=${seed * 7 + 2}:r=44100:d=${T}`, wind = `anoisesrc=color=brown:amplitude=0.7:seed=${seed * 7 + 3}:r=44100:d=${T}`;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-f', 'lavfi', '-i', rain, '-f', 'lavfi', '-i', rain2, '-f', 'lavfi', '-i', wind, '-i', path.join(__dirname, VO, spec.key + '.wav'), '-filter_complex',
      `[1:a]highpass=f=400,lowpass=f=5200,volume=0.12[l];[2:a]highpass=f=400,lowpass=f=5200,volume=0.12[r];[l][r]join=inputs=2:channel_layout=stereo[rn];` +
      `[3:a]lowpass=f=320,volume=0.25,aformat=channel_layouts=stereo,tremolo=f=0.12:d=0.5[w];[4:a]aformat=channel_layouts=stereo,apad[v];` +
      `[rn][w][v]amix=inputs=3:normalize=0,afade=t=in:d=1.5,afade=t=out:st=${(T - 1.5).toFixed(2)}:d=1.5[a]`,
      '-map', '0:v', '-map', '[a]', '-t', T.toFixed(2), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', base + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = 0, n = Math.ceil(T * FPS); f < n; f++) {
      await page.evaluate(x => window.setT(x), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
    await page.evaluate(x => window.setT(x), spec.cover || 15); await page.screenshot({ path: base + '-cover.jpg', type: 'jpeg', quality: 90 });
    console.log(spec.key, T + 's', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
