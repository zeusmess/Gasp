// Instagram posts for Buffer: node instagram_entries.js <date> <sha>
// Prints one JSON entry per Instagram post still in the future:
//   { id, dueAt, type: 'story'|'reel', url, text }
// Uses payloads.js so captions and media are exactly the ones prepared for Metricool.
// Stories carry no caption on Instagram, so their text is empty; they use the JPEG (Instagram does not take PNG).
const { execFileSync } = require('child_process');
const [date, sha] = process.argv.slice(2);
const out = execFileSync('node', [__dirname + '/payloads.js', date, sha], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const list = JSON.parse(out.slice(out.indexOf('[')));
const res = list.filter(e => e.info.providers.some(p => p.network === 'instagram')).map(e => {
  const story = e.info.instagramData.type === 'STORY';
  const url = story ? e.info.media[0].replace(/\.png$/, '.jpg') : e.info.media[0];
  return { id: e.id.replace(/-instagram$/, ''), dueAt: e.date, type: story ? 'story' : 'reel', url, text: story ? '' : e.info.text };
});
console.log(JSON.stringify(res, null, 1));
