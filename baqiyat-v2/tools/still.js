// quick look: node still.js <mode> <t> <out.jpg> [seed]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const [mode, t, out, seed] = [process.argv[2], +process.argv[3], process.argv[4], +(process.argv[5] || 0.37)];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('console', m => console.log('page:', m.text())); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('file://' + path.join(__dirname, 'reel.html'));
  await pg.evaluate(([m, s]) => window.setup({ mode: m, seed: s, pill: 'تلاوة الليل', label: 'سورة هود', sub: 'بصوت الشيخ محمد صديق المنشاوي',
    text: 'قَالَ يَٰقَوۡمِ أَرَءَيۡتُمۡ إِن كُنتُ عَلَىٰ بَيِّنَةٖ مِّن رَّبِّي وَرَزَقَنِي مِنۡهُ رِزۡقًا حَسَنٗاۚ', source: 'الآية ٨٨', quran: true }, 'الاثنين · ٧ ديسمبر'), [mode, seed]);
  let t0 = Date.now();
  for (let i = 0; i < 5; i++) { await pg.evaluate(x => window.setT(x, true), t + i / 15); await pg.screenshot({ type: 'jpeg', quality: 92 }); }
  console.log('ms/frame', (Date.now() - t0) / 5);
  await pg.screenshot({ path: out, type: 'jpeg', quality: 90 });
  await b.close();
})();
