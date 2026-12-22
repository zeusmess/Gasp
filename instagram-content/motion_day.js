// The day's motion video (posted 19:00 on Instagram and TikTok): node motion_day.js <date>
// Reads motion/days.json, checks the hadith against plan-data (wording must match exactly),
// renders it with the bold-glass template and a rotating narrator, and writes
// out/<date>/motion.mp4, motion-cover.jpg and motion.json (the caption).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { HADITH } = require('./plan-data');

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) { console.error('usage: node motion_day.js <YYYY-MM-DD>'); process.exit(2); }
const day = JSON.parse(fs.readFileSync(path.join(__dirname, 'motion', 'days.json'), 'utf8'))[date];
if (!day) { console.error('no motion entry for', date); process.exit(1); }

const dn = s => Math.floor(Date.parse(s + 'T12:00:00Z') / 864e5);
const idx = dn(date) - dn('2026-11-05');
const H = HADITH[(idx + 26) % HADITH.length];
if (H.text !== day.hadith || H.source !== day.source) { console.error('hadith does not match plan-data:', H); process.exit(1); }
const strip = s => s.replace(/[\u064B-\u0652\u0670]/g, '').replace(/[.،,:؛]/g, '').replace(/[إأآ]/g, 'ا').trim().split(/\s+/);
const a = strip(day.spoken), b = strip(day.hadith);
if (a.length !== b.length || a.some((w, i) => w !== b[i].replace(/[إأآ]/g, 'ا'))) { console.error('spoken hadith differs from the text:', a, b); process.exit(1); }

// the free narrator voices chosen by the user, one per day in turn
// (Microsoft Edge); with MOTION_VOICE=gemini, Google's Gemini voices (needs the AI Studio key saved as a
// network secret for generativelanguage.googleapis.com)
const VOICES = process.env.MOTION_VOICE === 'gemini' ? ['gemini:Charon', 'gemini:Orus', 'gemini:Algenib']
  : ['ar-SA-HamedNeural', 'ar-AE-HamdanNeural', 'ar-SY-LaithNeural'];
const spec = {
  id: 'motion', template: 'motion-glass.html', theme: 'dhuhr', bg: day.bg, voice: VOICES[idx % VOICES.length], topic: day.topic,
  scenes: [
    { type: 'hook', kicker: day.hook.kicker, big: day.hook.big, mid: day.hook.mid, speak: [day.hook.spoken] },
    { type: 'hadith', pill: 'قال رسول الله ﷺ', source: day.source, text: day.hadith, icons: [], iconsEnd: 99,
      speak: ['قالَ رَسُولُ اللهِ صَلّى اللهُ عَلَيْهِ وَسَلَّمَ:', day.spoken, day.sourceSpoken], sync: 1 },
    { type: 'cta', kicker: day.cta.kicker, say: day.cta.say, line: day.cta.line, speak: [day.cta.spoken], last: true },
  ],
};
const out = path.join(__dirname, 'out', date); fs.mkdirSync(out, { recursive: true });
const specFile = path.join(__dirname, 'cache', 'motion', `day-${date}.json`);
fs.mkdirSync(path.dirname(specFile), { recursive: true });
fs.writeFileSync(specFile, JSON.stringify(spec, null, 1));
execFileSync('node', [path.join(__dirname, 'make_motion.js'), specFile, out], { stdio: 'inherit' });

const text = [
  `${day.topic} 🤍`, '',
  `قال رسول الله ﷺ: «${day.hadith}»`, `(${day.source})`, '',
  `${day.cta.say}… وشاركها مع من تحب 🤍`, '',
  '🎙️ بصوت راوٍ (صوت مُولَّد)', '',
  `#باقيات ${day.tags}`,
].join('\n');
fs.writeFileSync(path.join(out, 'motion.json'), JSON.stringify({ file: 'motion.mp4', cover: 'motion-cover.jpg', time: '19:00', caption: text }, null, 1));
console.log(JSON.stringify({ date, voice: spec.voice, file: path.join(out, 'motion.mp4') }));
