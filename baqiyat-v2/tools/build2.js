// Re-renders the «باقيات» queue in the new style: animated nature background + navy/gold glass + logo at the bottom.
//   node build2.js <shard> <shards> [key,key...]
// Audio is taken from the reels already rendered in ../ (same recitation, same timing), so nothing is fetched.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const W = __dirname, IC = path.join(W, 'ic'), OLD = path.join(W, '..'), OUT = path.join(W, 'out3'), AUD = path.join(W, 'aud');
const { verse, surahName, BASMALA, forFont } = require(path.join(IC, 'lib-quran.js'));
const PLAN = require('./plan.json');
const FROM = process.env.FROM || '2026-12-07-0200';
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(AUD, { recursive: true });
const FPS = 30, SHOT_FPS = 15;
const [shard, shards] = [+(process.argv[2] || 0), +(process.argv[3] || 1)];
const only = process.argv[4] ? process.argv[4].split(',') : null;
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const dur = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const refText = ([s, a, b]) => `سورة ${surahName(s)} - ${a === b ? 'الآية ' + ar(a) : 'الآيات ' + ar(a) + '–' + ar(b)}`;
const range = ([s, a, b]) => { const t = []; for (let i = a; i <= b; i++) t.push(verse(s, i)); return t.join(' '); };
// qiyam rows (02:00) now go out the evening before at 21:30, so they carry that day's date
const LABEL = Object.fromEntries(PLAN.map(p => [p.date, p.label]));
const prevDay = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const postLabel = p => p.type === 'qiyam' ? LABEL[prevDay(p.date)] : p.label;
const seedOf = key => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };

// pull the clean recitation back out of the old reel: [from, to] seconds
function audio(key, from, to) {
  const o = path.join(AUD, key + '.wav');
  if (!fs.existsSync(o)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-to', String(to), '-i', path.join(OLD, key + '.mp4'), '-vn', '-ac', '2', '-ar', '44100', o]);
  return o;
}

function chunk(text, max = 150) {
  if (text.length <= max) return [text];
  const words = text.split(' '), out = []; let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length > max && cur) { out.push(cur); cur = w; } else cur = next;
    if (/[ۖ-ۛ]$/.test(w) && cur.length > max * 0.55) { out.push(cur); cur = ''; }
  }
  if (cur) { if (cur.length < 25 && out.length) out[out.length - 1] += ' ' + cur; else out.push(cur); }
  return out;
}
function splitAt(wav, weights) {
  const total = dur(wav);
  if (weights.length === 1) return [total];
  const log = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', 'silencedetect=noise=-30dB:d=0.12', '-f', 'null', '-']).stderr.toString();
  let r; const st = [], en = [];
  const re1 = /silence_start: ([\d.]+)/g, re2 = /silence_end: ([\d.]+)/g;
  while ((r = re1.exec(log))) st.push(+r[1]);
  while ((r = re2.exec(log))) en.push(+r[1]);
  const mids = st.map((s, i) => (s + (en[i] ?? total)) / 2).filter(m => m > 0.5 && m < total - 0.5);
  const sum = weights.reduce((a, b) => a + b, 0); const cuts = []; let acc = 0, last = 0;
  for (let i = 0; i < weights.length - 1; i++) {
    acc += weights[i]; const want = total * acc / sum;
    const c = mids.filter(m => m > last + 1).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
    const pick = c !== undefined && Math.abs(c - want) < total / weights.length * 0.6 ? c : want;
    cuts.push(pick); last = pick;
  }
  const ds = []; let p = 0; for (const c of [...cuts, total]) { ds.push(c - p); p = c; }
  return ds;
}

async function frames(page, T, setT, args, outFile) {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(SHOT_FPS), '-i', '-', ...args,
    '-vf', `fps=${FPS}`, '-t', T.toFixed(2), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0, n = Math.ceil(T * SHOT_FPS); f < n; f++) {
    await setT(f / SHOT_FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  if (await new Promise(r => ff.on('close', r)) !== 0) throw new Error('ffmpeg failed ' + outFile);
}
const open = async page => { await page.goto('file://' + path.join(W, 'reel.html')); };

async function night(page, p, base) {
  const [s, a, b] = p.ayah, To = dur(path.join(OLD, p.key + '.mp4'));
  const wav = audio(p.key, 0.3, To - 1.8);
  const basmala = p.ayah[1] === 1 && s !== 9 && s !== 1;   // the old reel opened with the basmala on the first ayah of a surah
  const pieces = [];
  if (basmala) pieces.push({ texts: [BASMALA], basmala: true });
  for (let i = a; i <= b; i++) pieces.push({ texts: chunk(verse(s, i)), n: i });
  const ds = splitAt(wav, pieces.map(x => x.texts.join(' ').length));
  const INTRO = 0.3, OUTRO = 1.8, label = `سورة ${surahName(s)}`, sub = 'بصوت الشيخ محمد صديق المنشاوي';
  const segs = []; let t = INTRO;
  pieces.forEach((pc, j) => {
    const len = pc.texts.reduce((x, y) => x + y.length, 0);
    pc.texts.forEach((tx, k) => { const d = ds[j] * tx.length / len;
      segs.push({ text: forFont(tx), quran: true, label, sub, start: t, end: t + d, open: k === 0, close: k === pc.texts.length - 1,
        source: pc.basmala ? '' : `الآية ${ar(pc.n)}` }); t += d; });
  });
  segs[0].start = 0; const T = t + OUTRO; segs[segs.length - 1].end = T;
  await open(page);
  await page.evaluate(([q, d, sg]) => window.setupSegments(q, d, sg), [{ mode: 'asr', seed: seedOf(p.key), pill: 'بعد صلاة العصر' }, p.label, segs]);
  await frames(page, T, x => page.evaluate(y => window.setSegT(y), x),
    ['-i', wav, '-filter_complex', `[1:a]aresample=44100,adelay=${INTRO * 1000}:all=1,apad,afade=t=out:st=${(T - 1).toFixed(2)}:d=1[a]`, '-map', '0:v', '-map', '[a]'], base + '.mp4');
  await page.evaluate(x => window.setSegT(x), Math.max(segs[0].end - 0.5, 3));
  await page.screenshot({ path: base + '-cover.jpg', type: 'jpeg', quality: 90 });
  return T;
}

async function qiyam(page, p, base) {
  const To = dur(path.join(OLD, p.key + '.mp4')), D0 = 1.0;
  const wav = audio(p.key, D0, To - 1.8), T = To;
  await open(page);
  await page.evaluate(([q, d]) => window.setup(q, d), [{ mode: 'qiyam', seed: seedOf(p.key), pill: 'قيام الليل', label: 'دعاء من القرآن',
    text: forFont(range(p.ayah)), source: refText(p.ayah), font: 'quran' }, postLabel(p)]);
  await frames(page, T, x => page.evaluate(y => window.setT(y, false), x),
    ['-i', wav, '-filter_complex', `[1:a]aresample=44100,adelay=${D0 * 1000}:all=1,apad,afade=t=out:st=${(T - 1.2).toFixed(2)}:d=1.2[a]`, '-map', '0:v', '-map', '[a]'], base + '.mp4');
  await page.evaluate(() => window.setT(99, true));
  await page.screenshot({ path: base + '-cover.jpg', type: 'jpeg', quality: 90 });
  return T;
}

async function hadith(page, p, base, seed) {
  const T = 20;
  await open(page);
  await page.evaluate(([q, d]) => window.setup(q, d), [{ mode: 'dawn', seed: seedOf(p.key), pill: 'حديث اليوم', label: 'قال رسول الله ﷺ',
    text: p.hadith.text, source: p.hadith.source }, p.label]);
  // soft rain and wind only: no music, no voice
  const rain = `anoisesrc=color=pink:amplitude=0.5:seed=${seed * 7 + 1}:r=44100:d=${T}`;
  const rain2 = `anoisesrc=color=pink:amplitude=0.5:seed=${seed * 7 + 2}:r=44100:d=${T}`;
  const wind = `anoisesrc=color=brown:amplitude=0.7:seed=${seed * 7 + 3}:r=44100:d=${T}`;
  await frames(page, T, x => page.evaluate(y => window.setT(y, false), x),
    ['-f', 'lavfi', '-i', rain, '-f', 'lavfi', '-i', rain2, '-f', 'lavfi', '-i', wind, '-filter_complex',
      `[1:a]highpass=f=400,lowpass=f=5200,volume=0.62[l];[2:a]highpass=f=400,lowpass=f=5200,volume=0.62[r];[l][r]join=inputs=2:channel_layout=stereo[rn];` +
      `[3:a]lowpass=f=320,volume=0.9,aformat=channel_layouts=stereo,tremolo=f=0.12:d=0.5[w];` +
      `[rn][w]amix=inputs=2:normalize=0,afade=t=in:d=2,afade=t=out:st=${T - 2}:d=2[a]`, '-map', '0:v', '-map', '[a]'], base + '.mp4');
  await page.evaluate(() => window.setT(19, true));
  await page.screenshot({ path: base + '-cover.jpg', type: 'jpeg', quality: 90 });
  return T;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.error('page error', e.message));
  const todo = PLAN.filter(p => p.key >= FROM).filter((p, i) => only ? only.includes(p.key) : i % shards === shard);
  for (const [i, p] of todo.entries()) {
    const base = path.join(OUT, p.key);
    if (!only && fs.existsSync(base + '.mp4') && fs.existsSync(base + '-cover.jpg')) continue;
    const t0 = Date.now();
    const T = p.type === 'night' ? await night(page, p, base) : p.type === 'qiyam' ? await qiyam(page, p, base) : await hadith(page, p, base, PLAN.indexOf(p));
    console.log(`[${shard}] ${i + 1}/${todo.length} ${p.key} ${p.type} ${T.toFixed(1)}s in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
