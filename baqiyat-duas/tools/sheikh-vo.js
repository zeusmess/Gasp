// Voice track from real recordings: Minshawi (everyayah) for verses, sheikh clips (archive.org) for the talk.
// node sheikh-vo.js [key]  ->  vo2/<key>.wav + vo2/<key>.json  ({ K: [[start,end],...], T })
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const SH = path.join(__dirname, '..', 'sheikh'), OUT = path.join(__dirname, 'vo2'); fs.mkdirSync(OUT, { recursive: true });
const RECITER = 'https://everyayah.com/data/Minshawy_Murattal_128kbps/';
const GAP = 0.7;
const SHAARAWI_ISTIGHFAR = path.join(SH, '0139__202306.src');

const SEGS = {
  'dua-01-hasanah': [
    { silence: 3.4 },
    { ayah: [2, 201] },
    { clip: path.join(SH, 'alfirdwsiy1433_gmail_0617_20190527.src'), from: 84.4, to: 98.4 },
    { clip: path.join(SH, 'alfirdwsiy1433_gmail_0617_20190527.src'), from: 98.4, to: 113.7 },
    { clip: path.join(SH, 'alfirdwsiy1433_gmail_0617_20190527.src'), from: 113.9, to: 122.2 },
    { clip: SHAARAWI_ISTIGHFAR, from: 18.2, to: 27.3 },
    { silence: 3.2 },
  ],
  'dua-02-istighfar': [
    { silence: 3.4 },
    { clip: path.join(SH, '195__20230525.src'), from: 0, to: 13.4 },
    { ayah: [3, 147] },
    { clip: SHAARAWI_ISTIGHFAR, from: 0, to: 27.3 },
    { silence: 3.2 },
  ],
  'dua-04-ilm': [
    { silence: 3.6 },
    { ayah: [20, 114], tail: true },
    { clip: path.join(SH, 'ilm.src'), from: 154.5, to: 176.4 },
    { clip: path.join(SH, 'ilm.src'), from: 202.6, to: 239.0 },
    { clip: SHAARAWI_ISTIGHFAR, from: 18.2, to: 27.3 },
    { silence: 3.2 },
  ],
  'dua-03-faqir': [
    { silence: 3.6 },
    { ayah: [28, 24] },
    { clip: path.join(SH, '194__20230525.src'), from: 0.1, to: 25.4 },
    { clip: path.join(SH, '0853__202306.src'), from: 0.3, to: 29.8 },
    { clip: SHAARAWI_ISTIGHFAR, from: 18.2, to: 27.3 },
    { silence: 3.2 },
  ],
};

const dur = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
// snap a cut point to the quietest moment within ±w seconds
function snap(file, t, w = 0.5) {
  const a = Math.max(0, t - w);
  const raw = spawnSync('ffmpeg', ['-loglevel', 'error', '-ss', String(a), '-t', String(2 * w), '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-']).stdout;
  const s = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2)), win = 400; let best = t, bv = Infinity;
  for (let i = 0; i + win <= s.length; i += 80) { let e = 0; for (let j = i; j < i + win; j++) e += s[j] * s[j]; if (e < bv) { bv = e; best = a + (i + win / 2) / 8000; } }
  return best;
}

for (const [key, segs] of Object.entries(SEGS)) {
  if (process.argv[2] && process.argv[2] !== key) continue;
  const dir = path.join(OUT, key); fs.mkdirSync(dir, { recursive: true });
  const files = [];
  segs.forEach((s, i) => {
    const out = path.join(dir, `s${i}.wav`);
    if (s.silence) ff('-f', 'lavfi', '-i', `anullsrc=r=44100:cl=mono`, '-t', String(s.silence), out);
    else if (s.ayah) {
      const id = String(s.ayah[0]).padStart(3, '0') + String(s.ayah[1]).padStart(3, '0'), mp3 = path.join(dir, id + '.mp3');
      if (!fs.existsSync(mp3)) execFileSync('curl', ['-sSfL', '-o', mp3, RECITER + id + '.mp3']);
      let pre = [];
      if (s.tail) { const log = spawnSync('ffmpeg', ['-hide_banner', '-i', mp3, '-af', 'silencedetect=noise=-32dB:d=0.35', '-f', 'null', '-']).stderr.toString();
        const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]).filter(x => x < dur(mp3) - 1.5); pre = ['-ss', String(ends[ends.length - 1] - 0.15)]; }
      ff(...pre, '-i', mp3, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '44100', '-ac', '1', out);
    } else {
      const a = s.from > 0 ? snap(s.clip, s.from) : 0, b = snap(s.clip, s.to);
      ff('-ss', a.toFixed(3), '-to', b.toFixed(3), '-i', s.clip, '-vn', '-af', 'highpass=f=70,afade=t=in:d=0.08,areverse,afade=t=in:d=0.25,areverse,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '44100', '-ac', '1', out);
    }
    files.push(out);
  });
  const K = []; let t = 0;
  files.forEach((f, i) => { const d = dur(f); K.push([+t.toFixed(2), +(t + d).toFixed(2)]); t += d + (segs[i].silence || segs[i + 1]?.silence ? 0 : GAP); });
  const filter = files.map((f, i) => `[${i}:a]adelay=${Math.round(K[i][0] * 1000)}:all=1[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${files.length}:normalize=0[o]`;
  ff(...files.flatMap(f => ['-i', f]), '-filter_complex', filter, '-map', '[o]', '-ar', '44100', '-ac', '1', path.join(OUT, key + '.wav'));
  const T = +t.toFixed(2);
  fs.writeFileSync(path.join(OUT, key + '.json'), JSON.stringify({ K, T }));
  console.log(key, K.map(k => k.join('-')).join(' | '), 'T', T);
}
