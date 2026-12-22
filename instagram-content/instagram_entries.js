// Instagram posts for Buffer: node instagram_entries.js <date> <sha>
// Per day (Cairo time), from the day's posts.json:
//   5 dua/dhikr Stories, one after each prayer (no caption; the JPEG, Instagram does not take PNG)
//   3 Reels: hadith of the day at 12:30 (Friday 13:30), the motion video at 19:00 (out/<date>/motion.json,
//   made by motion_day.js), and a recitation at 21:00 (the evening Reel)
// Prints one JSON entry per post still in the future: { id, dueAt, type: 'story'|'reel', url, text }
const fs = require('fs');
const path = require('path');
const [date, sha] = process.argv.slice(2);
if (!date || !sha) { console.error('usage: node instagram_entries.js <date> <commit-sha>'); process.exit(2); }
const { posts } = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', date, 'posts.json'), 'utf8'));
const base = `https://raw.githubusercontent.com/zeusmess/Gasp/${sha}/instagram-content/out/${date}`;
const list = [];
for (const p of posts.filter(p => p.kind === 'story'))
  list.push({ id: p.id, time: p.time, type: 'story', url: `${base}/${p.jpg || p.file.replace(/\.png$/, '.jpg')}`, text: '' });
const hadith = posts.find(p => p.id === 'hadith'), reel = posts.find(p => p.id === 'reel2');
if (hadith) list.push({ id: 'hadith', time: hadith.time, type: 'reel', url: `${base}/${hadith.tiktokFile}`, text: hadith.tiktokCaption });
const motionJson = path.join(__dirname, 'out', date, 'motion.json');
if (fs.existsSync(motionJson)) { const m = JSON.parse(fs.readFileSync(motionJson, 'utf8'));
  list.push({ id: 'motion', time: m.time, type: 'reel', url: `${base}/${m.file}`, text: m.caption }); }
if (reel) list.push({ id: 'reel2', time: '21:00', type: 'reel', url: `${base}/${reel.file}`, text: reel.caption });
const res = [];
for (const e of list.sort((x, y) => x.time.localeCompare(y.time))) {
  const dueAt = `${date}T${e.time}:00+02:00`;
  if (Date.parse(dueAt) < Date.now() + 3 * 60e3) { console.error(`skip ${e.id}: ${e.time} already passed`); continue; }
  const { time, ...rest } = e; res.push({ ...rest, dueAt });
}
console.log(JSON.stringify(res, null, 1));
