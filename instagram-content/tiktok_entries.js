// TikTok posts for Buffer: node tiktok_entries.js <date> <sha>
// Prints one JSON entry per TikTok post still in the future: { id, dueAt, kind: 'video'|'image', url, text, altText }.
// Uses payloads.js so captions and media are exactly the ones prepared for Metricool.
const { execFileSync } = require('child_process');
const [date, sha] = process.argv.slice(2);
const out = execFileSync('node', [__dirname + '/payloads.js', date, sha], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const list = JSON.parse(out.slice(out.indexOf('[')));
const res = list.filter(e => e.info.providers.some(p => p.network === 'tiktok')).map(e => {
  const url = e.info.media[0];
  return { id: e.id, dueAt: e.date, kind: /\.mp4$/.test(url) ? 'video' : 'image', url, text: e.info.text,
    altText: e.info.text.split('\n').filter(Boolean).slice(0, 2).join(': ').replace(/[🤲🤍🎧]/g, '').trim() };
});
console.log(JSON.stringify(res, null, 1));
