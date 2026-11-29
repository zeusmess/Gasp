// node mkqueue.js <commitSha>  -> writes ../../repo path baqiyat-duas/queue.json
const fs = require('fs'), path = require('path');
const { plan } = require('./daily-build.js');
const sha = process.argv[2], dir = process.argv[3];
const q = plan.map(p => ({ date: p.date, slot: p.slot,
  video_url: `https://raw.githubusercontent.com/zeusmess/Gasp/${sha}/baqiyat-duas/${p.key}.mp4`, caption: p.caption }));
fs.writeFileSync(path.join(dir, 'queue.json'), JSON.stringify(q, null, 1));
console.log(q.length, 'rows');
