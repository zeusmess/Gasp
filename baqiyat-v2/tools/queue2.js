// Builds the new queues for the re-timed schedule.   node queue2.js <commit-sha>
//   main:  hadith 12:30, Minshawi 15:30, qiyam 21:30 the evening before its old 02:00 slot
//   duas:  morning 07:30 -> 08:30, before-sleep 22:30 -> 23:30
const fs = require('fs'), path = require('path');
const SHA = process.argv[2]; if (!SHA) throw new Error('sha?');
const PLAN = require('./plan.json');
const OLDQ = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'queue.json'), 'utf8'));
const cap = Object.fromEntries(OLDQ.map(r => [r.date + ' ' + r.slot, r.caption]));
const prevDay = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const SLOT = { hadith: '12:30', night: '15:30', qiyam: '21:30' };
const rows = [];
for (const p of PLAN.filter(p => p.key >= '2026-12-07-0900')) {
  if (!fs.existsSync(path.join(__dirname, 'out3', p.key + '.mp4'))) throw new Error('missing ' + p.key);
  const c = cap[p.date + ' ' + p.slot]; if (!c) throw new Error('no caption ' + p.key);
  rows.push({ date: p.type === 'qiyam' ? prevDay(p.date) : p.date, slot: SLOT[p.type], type: p.type,
    video_url: `https://raw.githubusercontent.com/zeusmess/Gasp/${SHA}/baqiyat-v2/${p.key}.mp4`, caption: c });
}
rows.sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
fs.writeFileSync(path.join(__dirname, '..', '..', 'queue-v2.json'), JSON.stringify(rows, null, 1));

const DUAS = JSON.parse(fs.readFileSync('/tmp/duas.json', 'utf8'));
const MOVE = { '07:30': '08:30', '22:30': '23:30' };
const duas = DUAS.filter(r => r.date >= '2026-12-07').map(r => Object.assign({}, r, { slot: MOVE[r.slot] || r.slot }));
fs.writeFileSync(path.join(__dirname, '..', '..', 'duas-v2.json'), JSON.stringify(duas, null, 1));
console.log('main', rows.length, rows[0].date, rows[0].slot, '->', rows.at(-1).date, rows.at(-1).slot, '| duas', duas.length, duas[0].date, duas[0].slot, '->', duas.at(-1).date, duas.at(-1).slot);
