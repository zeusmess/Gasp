// Moving nature backgrounds for the glass designs.
// Clips are free stock videos from Mixkit (mixkit.co, Mixkit Stock Video Free License: free for
// social media use, no attribution required). They are downloaded into cache/ (never committed),
// cut into frames at the size a design needs, and played back and forth so short clips loop smoothly.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// per theme: nature scenes with no people; the ones marked "m" show a mosque
const LIB = {
  fajr:    [1086, 4695, 9736, 3308, 9998, 1085, 9805, 1704, 44370],
  dhuhr:   [11060, 26112, 11922, 45315, 10993, 4070, 34295, 51102, 14319, 41545, 9595, 50847, 4132, 39195, 5016, 44392, 15694],
  asr:     [4149, 4205, 9739, 40657, 4881, 25375, 35472, 47724, 529, 48006, 572, 9760],
  maghrib: [2168, 4119, 9799, 1170, 3100, 4999, 9805, 44370],
  isha:    [4148, 4312, 46119, 46061, 17255, 46203, 4433, 1704],
};
const MOSQUE = new Set([11922, 34295, 9595, 39195, 15694, 9739, 35472, 9760, 9799, 9805, 9736, 9998, 4312, 17255]);
const FPS = 30;
const CACHE = path.join(__dirname, 'cache');

const pickBg = (theme, seed) => { const l = LIB[theme] || LIB.dhuhr; return l[((seed % l.length) + l.length) % l.length]; };

function clip(id) {
  const dir = path.join(CACHE, 'bg'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `${id}.mp4`);
  if (!(fs.existsSync(f) && fs.statSync(f).size > 10000))
    execFileSync('curl', ['-sSf', '--max-time', '180', '--retry', '3', '-o', f, `https://assets.mixkit.co/videos/${id}/${id}-720.mp4`]);
  return f;
}

// cover-crop to w x h, a touch of sharpening after the upscale, a slow drift (0.85x speed)
const vf = (w, h) => `setpts=PTS/0.85,scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},unsharp=5:5:0.6:5:5:0.0,fps=${FPS}`;

// frames for a video: returns { at(t) -> file path }
function frames(id, w, h, maxSec = 20) {
  try { return framesOrThrow(id, w, h, maxSec); }
  catch (e) { console.warn('background unavailable', id, e.message.split('\n')[0]); return { n: 0, at: () => null }; }
}
function framesOrThrow(id, w, h, maxSec) {
  const dir = path.join(CACHE, 'bgframes', `${id}-${w}x${h}`);
  if (!fs.existsSync(path.join(dir, 'done'))) {
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', clip(id), '-t', String(maxSec), '-vf', vf(w, h), '-q:v', '2', path.join(dir, '%05d.jpg')]);
    fs.writeFileSync(path.join(dir, 'done'), '');
  }
  const n = fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).length;
  const at = t => {   // ping-pong so the loop has no jump
    const k = Math.floor(t * FPS), p = 2 * (n - 1) || 1, i = k % p;
    return path.join(dir, String((i < n ? i : p - i) + 1).padStart(5, '0') + '.jpg');
  };
  return { n, at };
}

// one still frame for an image post
function still(id, w, h, sec = 3) {
  try { return stillOrThrow(id, w, h, sec); }
  catch (e) { console.warn('background unavailable', id, e.message.split('\n')[0]); return null; }
}
function stillOrThrow(id, w, h, sec) {
  const dir = path.join(CACHE, 'bgframes'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `${id}-${w}x${h}-still.jpg`);
  if (!fs.existsSync(f)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(sec), '-i', clip(id), '-frames:v', '1', '-vf', vf(w, h), '-q:v', '1', f]);
  return f;
}

// frame folders are large: drop them after a build (the downloaded clips stay cached)
const cleanup = () => fs.rmSync(path.join(CACHE, 'bgframes'), { recursive: true, force: true });

module.exports = { LIB, MOSQUE, pickBg, frames, still, cleanup };
