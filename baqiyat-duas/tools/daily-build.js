// Builds the daily dua schedule (07:30 + 22:30 Cairo, 2026-11-30 .. 2027-01-01):
//   node daily-build.js vo      -> voice tracks vo3/<key>.wav + .json
//   require('./daily-build.js') -> { plan, specs }  (specs for render.js via SPECS=./specs3.js)
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const Q = require('../qj/package/dist/quran.json');
const SN = require('./snips.js'), D = require('./dailies.js');
const AY = path.join(__dirname, 'ayat'), VO = path.join(__dirname, 'vo3'), SNW = path.join(__dirname, 'snips');
const ISTI = path.join(__dirname, 'vo2', 'dua-01-hasanah', 's5.wav'); // Sha'rawi: «وأبوء لك بذنبي فاغفر لي…»
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const parse = r => { const [s, x] = r.split(':'); const [a, b] = x.split('-').map(Number); return [+s, a, b || a]; };
const ayText = ([s, a, b]) => { const v = []; for (let i = a; i <= b; i++) v.push(Q[s - 1].verses[i - 1].text); return v.join(' '); };
const surah = s => Q[s - 1].name;
const refAr = ([s, a, b]) => `[سورة ${surah(s)}: ${a === b ? ar(a) : ar(a) + '–' + ar(b)}]`;
const refPlain = ([s, a, b]) => `[سورة ${surah(s)}: ${a === b ? a : a + '-' + b}]`;

// ---- schedule ----
const QIYAM = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bq', 'tools', 'plan.json'))).filter(p => p.type === 'qiyam').map(p => ({ date: p.date, ref: p.ayah }));
const days = []; for (let d = new Date('2026-11-30T12:00:00Z'); d <= new Date('2027-01-01T12:00:00Z'); d = new Date(+d + 864e5)) days.push(d.toISOString().slice(0, 10));
const slots = []; days.forEach(d => { slots.push({ date: d, slot: '07:30' }); slots.push({ date: d, slot: '22:30' }); });
const SHEIKH = ['dua-01-hasanah', 'dua-02-istighfar', 'dua-03-faqir', 'dua-04-ilm'];
const clash = (ref, date) => QIYAM.some(q => q.ref[0] === ref[0] && q.ref[1] <= ref[2] && q.ref[2] >= ref[1] && Math.abs((new Date(q.date) - new Date(date)) / 864e5) <= 4);
const pool = D.map((e, i) => ({ i, ref: parse(e[0]) }));
const plan = [];
slots.forEach((sl, n) => {
  if (n < SHEIKH.length) { plan.push({ ...sl, key: SHEIKH[n], sheikhVideo: true }); return; }
  let j = pool.findIndex(p => !clash(p.ref, sl.date) && !(plan.length && plan[plan.length - 1].snip === D[p.i][3]));
  if (j < 0) j = pool.findIndex(p => !clash(p.ref, sl.date)); if (j < 0) j = 0;
  const p = pool.splice(j, 1)[0], e = D[p.i];
  plan.push({ ...sl, key: `dua-${sl.date}-${sl.slot.replace(':', '')}`, ref: p.ref, hook: e[1], chips: e[2], snip: e[3] });
});

// ---- voice tracks ----
const dur = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
function buildVO(p) {
  const dir = path.join(VO, p.key); fs.mkdirSync(dir, { recursive: true });
  const sil = (f, t) => ff('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(t), f);
  const [s, a, b] = p.ref, mp3s = []; for (let i = a; i <= b; i++) mp3s.push(path.join(AY, String(s).padStart(3, '0') + String(i).padStart(3, '0') + '.mp3'));
  const ay = path.join(dir, 'ayah.wav');
  ff(...mp3s.flatMap(m => ['-i', m]), '-filter_complex', mp3s.map((_, i) => `[${i}:a]`).join('') + `concat=n=${mp3s.length}:v=0:a=1,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=9[o]`, '-map', '[o]', '-ar', '44100', '-ac', '1', ay);
  const s0 = path.join(dir, 's0.wav'), s4 = path.join(dir, 's4.wav'); sil(s0, 3.2); sil(s4, 3.0);
  const files = [s0, ay, path.join(SNW, p.snip + '.wav'), ISTI, s4], gaps = [0, .8, .7, 0, 0];
  const K = []; let t = 0;
  files.forEach((f, i) => { t += gaps[i]; const d = dur(f); K.push([+t.toFixed(2), +(t + d).toFixed(2)]); t += d; });
  ff(...files.flatMap(f => ['-i', f]), '-filter_complex', files.map((f, i) => `[${i}:a]adelay=${Math.round(K[i][0] * 1000)}:all=1[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${files.length}:normalize=0[o]`, '-map', '[o]', '-ar', '44100', '-ac', '1', path.join(VO, p.key + '.wav'));
  fs.writeFileSync(path.join(VO, p.key + '.json'), JSON.stringify({ K, T: +t.toFixed(2) }));
  return { K, T: t };
}

// ---- specs for render.js ----
const P3 = [[230, 960], [540, 790], [850, 960]];
const ABUU = '«وأبوءُ لك بذنبي، فاغفر لي<br><em>فإنه لا يغفرُ الذنوبَ إلا أنت</em>»';
function run(t, S, { win, bell }) {
  const K = this.K, s = i => K[i][0], e = i => K[i][1], T = this.T;
  S.hook = bell(.4, 1.2, e(0) - .3, e(0) + .3);
  S.dua = win(s(1) - .5, s(1)) * (1 - win(T - .6, T)); S.duaSmall = win(e(1) - .2, e(1) + .6) * (1 - win(s(4) - .8, s(4)));
  S.arms = win(s(1) - .3, s(1) + 1.6); S.glow = .45 + .5 * win(s(1), s(1) + 3); S.halo = win(e(1) - 3, e(1) + 1);
  S.beam = Math.max(bell(e(1) - 3, e(1) - 1.8, e(1), e(1) + .8), bell(s(3) - .3, s(3) + .5, e(3), e(3) + .8)); S.up = S.beam;
  const c0 = s(1) + (e(1) - s(1)) * .45;
  ['c0', 'c1', 'c2'].forEach((id, i) => S.chips[id] = win(c0 + i * 1.2, c0 + .8 + i * 1.2) * (1 - win(e(2) - .3, e(2) + .4)));
  S.down = bell(s(2) - .2, s(2) + .8, e(2) - .6, e(2) + .2);
  S.end = win(s(4) - .5, s(4) + 1); S.figure = 1 - .45 * win(s(4) - .5, s(4) + .5);
}
const specs = plan.filter(p => !p.sheikhVideo).map(p => {
  const sn = SN[p.snip], morning = p.slot === '07:30';
  return {
    key: p.key, run,
    hook: { text: p.hook, sub: morning ? 'دعاءُ الصباح 🤲' : 'قبل أن تنام 🤲' },
    dua: { words: ayText(p.ref).split(' '), source: refAr(p.ref), seg: 1, quran: true, size: 70 },
    chips: p.chips.map(([icon, label], i) => ({ id: 'c' + i, icon, label, x: P3[i][0], y: P3[i][1] })),
    cues: [...sn.cues.map(([a, b, text]) => ({ seg: 2, off: a, end: b, text, src: sn.by })),
      { seg: 3, text: ABUU, src: '— الشيخ محمد متولي الشعراوي' },
      { seg: 4, text: 'قُلها الآن… واكتب «آمين» 🤍' }],
  };
});

// ---- captions ----
const CTAS = ['✍️ اكتب «آمين» في الكومنتات.', '🔁 شاركه، وليك أجر كل حد يدعي بيه بسببك.', '📌 احفظ البوست وادعي بيه كل يوم.', '💬 ابعته لحد بتحبه.', '🤍 تابع الحساب عشان يوصلك كل يوم.'];
const SHEIKH_CAP = {
  'dua-01-hasanah': { ref: [2, 201, 201], with: 'الشيخ محمد المختار الشنقيطي والشيخ محمد متولي الشعراوي' },
  'dua-02-istighfar': { ref: [3, 147, 147], with: 'الشيخ محمد متولي الشعراوي (سيد الاستغفار)' },
  'dua-03-faqir': { ref: [28, 24, 24], with: 'الشيخ محمد متولي الشعراوي' },
  'dua-04-ilm': { ref: [20, 114, 114], with: 'الشيخ محمد المختار الشنقيطي والشيخ محمد متولي الشعراوي' },
};
plan.forEach((p, n) => {
  const ref = p.sheikhVideo ? SHEIKH_CAP[p.key].ref : p.ref, w = p.sheikhVideo ? SHEIKH_CAP[p.key].with : SN[p.snip].name;
  const head = p.slot === '07:30' ? 'دعاء الصبح 🤲' : 'قبل ما تنام… ادعي بيه 🤲';
  p.caption = `${head}\n\n﴿${ayText(ref)}﴾\n${refPlain(ref)}\n🎧 بصوت الشيخ محمد صديق المنشاوي\n🎙️ مع ${w}\n\n${CTAS[n % CTAS.length]}\n\n#دعاء #أدعية_قرآنية #دعاء_من_القرآن #قرآن_كريم #باقيات`;
});

module.exports = { plan, specs };
if (require.main === module && process.argv[2] === 'vo') {
  for (const p of plan) if (!p.sheikhVideo) { const r = buildVO(p); console.log(p.key, refPlain(p.ref), p.snip, r.T.toFixed(1) + 's'); }
}
if (require.main === module && process.argv[2] === 'plan') plan.forEach(p => console.log(p.date, p.slot, p.key, p.ref ? refPlain(p.ref) : '', p.snip || ''));
