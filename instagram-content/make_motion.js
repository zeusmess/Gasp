// Daily motion-graphics video for @baqiiyaat: glass scenes over a moving Mixkit background,
// an Arabic narrator (free Microsoft Edge neural voices via tts.py) and a soft ambience, no music.
//
//   node make_motion.js motion/<id>.json [outDir]
//
// The spec lists scenes (hook / hadith / cta). Each scene's "speak" parts are voiced separately;
// the part marked "sync" drives the word-by-word highlight of the hadith, so its words must be the
// displayed text's words in the same order (tashkeel added, nothing else changed).
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const BG = require('./bg');

const FPS = 30, LEAD = 0.45, GAP = 0.3, TAIL = 0.6, HOLD = 1.4;
const dur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

// "el:<voiceId>" parts are recorded beforehand with ElevenLabs (the agent makes them through its connector and
// saves them at the cache path); a missing one is listed and the run stops with exit code 5.
const missing = [];
function tts(text, voice, out) {
  if (fs.existsSync(out) && fs.statSync(out).size > 1000) {
    if (!fs.existsSync(out + '.json')) execFileSync('python3', ['-I', path.join(__dirname, 'align.py'), out, text]);
    return JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  }
  if (voice.startsWith('el:')) { missing.push({ file: out, text }); return null; }
  for (let i = 0; i < 8; i++) {
    // "gemini:<Voice>" uses Google's Gemini voices (tts_gemini.py), anything else Microsoft Edge (tts.py)
    const [py, v] = voice.startsWith('gemini:') ? ['tts_gemini.py', voice.slice(7)] : ['tts.py', voice];
    try { execFileSync('python3', ['-I', path.join(__dirname, py), text, v, out], { stdio: ['ignore', 'ignore', 'pipe'] }); break; }
    catch (e) { if (i === 7) throw e; execFileSync("sleep", [String(3 + i * 4)]); }
  }
  return JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
}

async function main() {
  const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf('--' + k); return i >= 0 ? argv.splice(i, 2)[1] : null; };
  const template = opt('template'), voice = opt('voice'), id = opt('id'), stills = opt('stills'), bg = opt('bg');
  const specFile = argv[0], spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
  if (template) spec.template = template; if (voice) spec.voice = voice; if (id) spec.id = id; if (bg) spec.bg = +bg;
  const outDir = argv[1] || path.join(__dirname, 'out', 'motion'); fs.mkdirSync(outDir, { recursive: true });
  const work = path.join(__dirname, 'cache', 'motion', path.basename(specFile, '.json')); fs.mkdirSync(work, { recursive: true });

  // 1) voice every part, lay the scenes out on a timeline
  let t = 0; const parts = [];
  spec.scenes.forEach((sc, si) => {
    sc.start = t; let at = t + LEAD; sc.words = [];
    sc.speak.forEach((txt, pi) => {
      const f = path.join(work, `${si}-${pi}-${spec.voice.replace(':', '_')}-${require('crypto').createHash('sha1').update(txt).digest('hex').slice(0, 8)}.mp3`);
      const wb = tts(txt, spec.voice, f); if (!wb) return;
      const d = dur(f); sc.parts = sc.parts || []; sc.parts.push({ t: at - sc.start, d, text: txt, words: wb.map(w => ({ t: at - sc.start + w.t, d: w.d })) });
      if (pi === sc.sync) sc.words = wb.map(w => ({ t: at - sc.start + w.t, d: w.d }));
      parts.push({ f, at }); at += d + GAP;
    });
    sc.end = at - GAP + TAIL + (sc.last ? HOLD : 0); t = sc.end;
  });
  if (missing.length) { console.log(JSON.stringify({ missing }, null, 1)); process.exit(5); }
  const T = t;
  const hd = spec.scenes.find(s => s.type === 'hadith');
  if (hd && hd.words.length !== hd.text.split(' ').length) console.warn(`word sync: ${hd.words.length} spoken vs ${hd.text.split(' ').length} shown`);

  // 2) audio: voice parts + soft brown-noise ambience + a gentle whoosh on each scene change
  const a = path.join(work, `mix-${spec.voice.replace(':', '_')}.m4a`);
  const inputs = [], filt = [];
  parts.forEach((p, i) => { inputs.push('-i', p.f); filt.push(`[${i}:a]aresample=44100,adelay=${Math.round(p.at * 1000)}:all=1[v${i}]`); });
  const n = parts.length;
  inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.6:r=44100:d=${T.toFixed(2)}`);
  filt.push(`[${n}:a]highpass=f=150,lowpass=f=2000,volume=0.08,afade=t=in:d=1.5[amb]`);
  spec.scenes.forEach((sc, i) => {
    inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=0.5:r=44100:d=0.7`);
    filt.push(`[${n + 1 + i}:a]bandpass=f=900:width_type=o:w=2,afade=t=in:d=0.35,afade=t=out:st=0.35:d=0.35,volume=0.16,adelay=${Math.round(Math.max(0, sc.start - 0.2) * 1000)}:all=1[w${i}]`);
  });
  const mixIn = parts.map((_, i) => `[v${i}]`).join('') + '[amb]' + spec.scenes.map((_, i) => `[w${i}]`).join('');
  filt.push(`${mixIn}amix=inputs=${n + 1 + spec.scenes.length}:duration=longest:normalize=0,alimiter=limit=0.95,afade=t=out:st=${(T - 1.2).toFixed(2)}:d=1.2[a]`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filt.join(';'), '-map', '[a]', '-t', T.toFixed(2), '-c:a', 'aac', '-b:a', '192k', a]);

  // 3) frames
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, spec.template || 'motion.html'));
  const bgf = BG.frames(spec.bg, 1080, 1920);
  await page.evaluate(s => window.setBg(s), bgf.at(0) ? 'file://' + bgf.at(0) : null);
  await page.evaluate(s => window.setup(s), { theme: spec.theme, topic: spec.topic, total: T, scenes: spec.scenes });
  if (stills) {   // quick look: a few frames as one contact sheet instead of the video
    const ts = stills.split(',').map(Number), files = [];
    for (const x of ts) { const src = bgf.at(x); await page.evaluate(([s, x]) => window.setBg(s).then(() => window.setT(x)), [src ? 'file://' + src : null, x]);
      const f = path.join(work, `still-${x}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 85 }); files.push(f); }
    const sheet = path.join(outDir, `${spec.id}-sheet.jpg`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex',
      files.map((_, i) => `[${i}]scale=300:-1[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `hstack=${files.length}`, sheet]);
    await browser.close(); console.log(sheet); return;
  }
  const out = path.join(outDir, `${spec.id}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', a,
    '-map', '0:v', '-map', '1:a', '-t', T.toFixed(2), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '19',
    '-c:a', 'copy', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0, N = Math.ceil(T * FPS); f < N; f++) {
    const x = f / FPS, src = bgf.at(x);
    await page.evaluate(([s, x]) => window.setBg(s).then(() => window.setT(x)), [src ? 'file://' + src : null, x]);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  if (await new Promise(r => ff.on('close', r)) !== 0) throw new Error('ffmpeg failed');
  await page.evaluate(x => window.setT(x), (hd ? hd.end - 0.8 : T - 1));
  await page.screenshot({ path: path.join(outDir, `${spec.id}-cover.jpg`), type: 'jpeg', quality: 92 });
  await browser.close();
  console.log(JSON.stringify({ file: out, seconds: +T.toFixed(1), scenes: spec.scenes.map(s => [s.type, +s.start.toFixed(2), +s.end.toFixed(2)]) }));
}
main().catch(e => { console.error(e); process.exit(1); });
