// TikTok posts for Buffer: node tiktok_entries.js <date> <sha>
// Four posts a day (Cairo time), from the day's posts.json (and motion.json):
//   12:30 (Friday 13:30)  hadith of the day
//   17:00                 verse of the day (even days) or a dua from the Quran (odd days)
//   19:00                 motion video (made by motion_day.js)
//   21:00                 recitation (the evening Reel, cut to 10–15 s)
// Prints one JSON entry per post still in the future: { id, dueAt, kind: 'video', url, text, altText }.
const fs = require('fs');
const path = require('path');
const [date, sha] = process.argv.slice(2);
if (!date || !sha) { console.error('usage: node tiktok_entries.js <date> <commit-sha>'); process.exit(2); }
const { posts } = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', date, 'posts.json'), 'utf8'));
const base = `https://raw.githubusercontent.com/zeusmess/Gasp/${sha}/instagram-content/out/${date}`;
const byId = id => posts.find(p => p.id === id);
const even = Math.floor(Date.parse(date + 'T12:00:00Z') / 864e5) % 2 === 0;
const hadith = byId('hadith');
const plan = [
  [hadith, hadith && hadith.time],
  [byId(even ? 'sunset' : 'evening'), '17:00'],
  [byId('reel2'), '21:00'],
];
const res = [];
for (const [p, time] of plan) {
  if (!p || !p.tiktokFile) { console.error('missing TikTok video for', p ? p.id : '?'); continue; }
  const dueAt = `${date}T${time}:00+02:00`;
  if (Date.parse(dueAt) < Date.now() + 3 * 60e3) { console.error(`skip ${p.id}: ${time} already passed`); continue; }
  const text = p.tiktokCaption;
  res.push({ id: `${p.id}-tiktok`, dueAt, kind: 'video', url: `${base}/${p.tiktokFile}`, text,
    altText: text.split('\n').filter(Boolean).slice(0, 2).join(': ').replace(/[🤲🤍🎧]/g, '').trim() });
}
const motionJson = path.join(__dirname, 'out', date, 'motion.json');
if (fs.existsSync(motionJson)) {
  const m = JSON.parse(fs.readFileSync(motionJson, 'utf8')), dueAt = `${date}T${m.time}:00+02:00`;
  if (Date.parse(dueAt) < Date.now() + 3 * 60e3) console.error(`skip motion: ${m.time} already passed`);
  else res.push({ id: 'motion-tiktok', dueAt, kind: 'video', url: `${base}/${m.file}`, text: m.caption,
    altText: m.caption.split('\n').filter(Boolean).slice(0, 2).join(': ').replace(/[🤲🤍🎧]/g, '').trim() });
  res.sort((x, y) => x.dueAt.localeCompare(y.dueAt));
}
console.log(JSON.stringify(res, null, 1));
