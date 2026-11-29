const { execFileSync, spawnSync } = require('child_process'); const fs = require('fs'), path = require('path');
const S = require('./snips.js'), OUT = path.join(__dirname, 'snips'); fs.mkdirSync(OUT, { recursive: true });
function snap(file, t, w = 0.5) { const a = Math.max(0, t - w);
  const raw = spawnSync('ffmpeg', ['-loglevel', 'error', '-ss', String(a), '-t', String(2 * w), '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-']).stdout;
  const s = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2)), win = 400; let best = t, bv = Infinity;
  for (let i = 0; i + win <= s.length; i += 80) { let e = 0; for (let j = i; j < i + win; j++) e += s[j] * s[j]; if (e < bv) { bv = e; best = a + (i + win / 2) / 8000; } } return best; }
for (const [k, s] of Object.entries(S)) { const a = s.from > 0 ? snap(s.file, s.from, .3) : 0, b = snap(s.file, s.to, .3);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', a.toFixed(3), '-to', b.toFixed(3), '-i', s.file, '-vn', '-af', 'highpass=f=70,afade=t=in:d=0.08,areverse,afade=t=in:d=0.25,areverse,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '44100', '-ac', '1', path.join(OUT, k + '.wav')]);
  console.log(k, a.toFixed(2), b.toFixed(2)); }
