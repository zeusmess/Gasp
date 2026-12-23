// Instagram posts for Buffer: node instagram_entries.js <date> <sha>
// Same posts and times as TikTok (Youssef, 2026-12-23: more posts a day were lowering reach), all Reels, no Stories:
//   12:30 (Friday 13:30)  hadith of the day
//   17:00                 verse of the day (even days) or a dua from the Quran (odd days)
//   19:00                 motion video (out/<date>/motion.json, made by motion_day.js), when there is one
//   21:00                 recitation (the evening Reel, full length)
// Prints one JSON entry per post still in the future: { id, dueAt, type: 'reel', url, text }
const fs = require('fs');
const path = require('path');
const [date, sha] = process.argv.slice(2);
if (!date || !sha) { console.error('usage: node instagram_entries.js <date> <commit-sha>'); process.exit(2); }
const { posts } = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', date, 'posts.json'), 'utf8'));
const base = `https://raw.githubusercontent.com/zeusmess/Gasp/${sha}/instagram-content/out/${date}`;
const byId = id => posts.find(p => p.id === id);
const even = Math.floor(Date.parse(date + 'T12:00:00Z') / 864e5) % 2 === 0;
const list = [];
const hadith = byId('hadith'), verse = byId(even ? 'sunset' : 'evening'), reel = byId('reel2');
if (hadith && hadith.tiktokFile) list.push({ id: 'hadith', time: hadith.time, url: `${base}/${hadith.tiktokFile}`, text: hadith.tiktokCaption });
if (verse && verse.tiktokFile) list.push({ id: verse.id, time: '17:00', url: `${base}/${verse.tiktokFile}`, text: verse.tiktokCaption });
const motionJson = path.join(__dirname, 'out', date, 'motion.json');
if (fs.existsSync(motionJson)) { const m = JSON.parse(fs.readFileSync(motionJson, 'utf8'));
  list.push({ id: 'motion', time: m.time, url: `${base}/${m.file}`, text: m.caption }); }
if (reel) list.push({ id: 'reel2', time: '21:00', url: `${base}/${reel.file}`, text: reel.caption });
const res = [];
for (const e of list.sort((x, y) => x.time.localeCompare(y.time))) {
  const dueAt = `${date}T${e.time}:00+02:00`;
  if (Date.parse(dueAt) < Date.now() + 3 * 60e3) { console.error(`skip ${e.id}: ${e.time} already passed`); continue; }
  const { time, ...rest } = e; res.push({ ...rest, type: 'reel', dueAt });
}
console.log(JSON.stringify(res, null, 1));
