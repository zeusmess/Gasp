// Builds one day of the series for @baqiiyaat (Instagram + TikTok): 2 Reels, 4 images and 5 stories a day:
//
//   prayer duas   5 Instagram Stories, one after each prayer (times follow the prayer)
//   reels         2 Reels with Sheikh al-Minshawi's recitation at 10:00 and 18:00 (Instagram + TikTok)
//   images        4 a day (sunrise, 09:00, before sunset, 20:00): Instagram post; on TikTok the same
//                 design as a short video with a recitation, reciters taking turns
//
//   node build_day.js 2026-11-07                 -> out/2026-11-07/*, posts.json
//   node build_day.js 2026-11-07 --only reel1,hadith
//
// Quran text always comes from quran-json. Audio comes from everyayah.com; if it cannot
// be downloaded the Reel is rendered silent and posts.json records audio:false.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const adhan = require('adhan');
const { AYAT, FRIDAY, ADHKAR, QDUAS, HADITH } = require('./plan-data');
const { verse, surahName, BASMALA, forFont } = require('./lib-quran');
const BG = require('./bg');
const fileUrl = f => f ? 'file://' + f : null;   // null: no clip, the colour background is used

const START = '2026-11-05', END = '2026-12-31';
const TZ = 'Africa/Cairo';
const FPS = 30, INTRO = 0, OUTRO = 1.8;   // recitation starts on the first frame
const TK_MIN = 10, TK_MAX = 15;          // TikTok videos are 10–15 seconds
const RECITER = 'Minshawy_Murattal_128kbps';
const AUDIO_URL = (f, r = RECITER) => `https://everyayah.com/data/${r}/${f}`;
// reciters that take turns under the TikTok photo-videos
const RECITERS = [ // Egyptian reciters only
  { dir: 'Minshawy_Murattal_128kbps', name: 'الشيخ محمد صديق المنشاوي' },
  { dir: 'Abdul_Basit_Murattal_192kbps', name: 'الشيخ عبد الباسط عبد الصمد' },
  { dir: 'Husary_128kbps', name: 'الشيخ محمود خليل الحصري' },
  { dir: 'Mustafa_Ismail_48kbps', name: 'الشيخ مصطفى إسماعيل' },
  { dir: 'Mohammad_al_Tablaway_128kbps', name: 'الشيخ محمد محمود الطبلاوي' },
  { dir: 'Minshawy_Mujawwad_192kbps', name: 'الشيخ محمد صديق المنشاوي (مجوّد)' },
  { dir: 'Muhammad_Jibreel_128kbps', name: 'الشيخ محمد جبريل' },
  { dir: 'Abdul_Basit_Mujawwad_128kbps', name: 'الشيخ عبد الباسط عبد الصمد (مجوّد)' },
  { dir: 'mahmoud_ali_al_banna_32kbps', name: 'الشيخ محمود علي البنا' },
  { dir: 'Ahmed_Neana_128kbps', name: 'الشيخ أحمد نعينع' },
  { dir: 'Husary_128kbps_Mujawwad', name: 'الشيخ محمود خليل الحصري (مجوّد)' },
  { dir: 'Ali_Hajjaj_AlSuesy_128kbps', name: 'الشيخ علي حجاج السويسي' },
];
const CAIRO = new adhan.Coordinates(30.0444, 31.2357);

const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const pad3 = n => String(n).padStart(3, '0');
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const PRAYERS = [
  { id: 'fajr', key: 'F', prayer: 'الفجر' }, { id: 'dhuhr', key: 'D', prayer: 'الظهر' },
  { id: 'asr', key: 'A', prayer: 'العصر' }, { id: 'maghrib', key: 'M', prayer: 'المغرب' },
  { id: 'isha', key: 'I', prayer: 'العشاء' },
];

const pick = (arr, n) => arr[n % arr.length];
const CTAS = [
  '📌 احفظ البوست وارجعله.', '🔁 شاركه، وليك أجر كل حد يقرأه بسببك.', '✍️ اكتب «آمين» في الكومنتات.',
  '💬 ابعته لحد بتحبه.', '🤍 تابع الحساب عشان يوصلك كل يوم.',
];
const TAGS = {
  // the page is «باقيات»: #باقيات plus three topic tags
  dua: '#باقيات #دعاء #أدعية #ذكر_الله',
  reel: '#باقيات #قرآن #تلاوة_خاشعة #قرآن_كريم',
  hadith: '#باقيات #حديث_شريف #سنة_نبوية #حديث_اليوم',
  qdua: '#باقيات #دعاء #أدعية_قرآنية #قرآن',
  ayah: '#باقيات #آية #قرآن #تدبر',
};
const REEL_HOOKS = ['اسمعها للآخر 🎧', 'تلاوة تريّح القلب 🤍', 'آية النهارده 🎧', 'خد دقيقة مع كلام الله 🤍', 'تلاوة خاشعة 🎧'];

function cairoMinutes(date) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
  const [h, m] = f.format(date).split(':').map(Number); return h * 60 + m;
}
const hhmm = mins => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
const round5 = m => Math.round(m / 5) * 5;
const dayNumber = s => Math.floor(new Date(s + 'T12:00:00Z') / 864e5);

function planFor(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  const idx = dayNumber(dateStr) - dayNumber(START);
  if (idx < 0 || dateStr > END) return null;
  const friday = d.getUTCDay() === 5;
  let fridaysBefore = 0;
  for (let i = 0; i < idx; i++) if (new Date((dayNumber(START) + i) * 864e5 + 432e5).getUTCDay() === 5) fridaysBefore++;
  const pt = new adhan.PrayerTimes(CAIRO, new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), adhan.CalculationMethod.Egyptian());
  const pmin = { F: cairoMinutes(pt.fajr), D: cairoMinutes(pt.dhuhr), A: cairoMinutes(pt.asr), M: cairoMinutes(pt.maghrib), I: cairoMinutes(pt.isha) };
  const after = { F: round5(pmin.F + 20), D: friday ? 12 * 60 + 45 : round5(pmin.D + 20), A: round5(pmin.A + 20), M: round5(pmin.M + 15), I: round5(pmin.I + 15) };

  // Reels: morning one from the fajr/dhuhr pools, evening one from maghrib/isha pools
  const morning = AYAT.filter(a => a[3] === 'F' || a[3] === 'D'), evening = AYAT.filter(a => a[3] === 'M' || a[3] === 'I');
  const ayahImgs = AYAT.filter(a => a[3] === 'A');
  const posts = [];
  for (const p of PRAYERS) posts.push({ id: `dua-${p.id}`, kind: 'story', type: 'prayerDua', time: hhmm(after[p.key]), theme: p.id,
    pill: `بعد صلاة ${p.key === 'D' && friday ? 'الجمعة' : p.prayer}`, item: pick(ADHKAR[p.key], idx) });
  posts.push({ id: 'reel1', kind: 'video', type: 'reel', time: '10:00', theme: 'dhuhr', pill: 'تلاوة اليوم',
    ayah: friday ? pick(FRIDAY, fridaysBefore) : pick(morning, idx * 2) });
  posts.push({ id: 'reel2', kind: 'video', type: 'reel', time: '18:00', theme: 'maghrib', pill: 'تلاوة المساء', ayah: pick(evening, idx * 2) });
  // four images a day (sunrise, morning, sunset, evening): an Instagram post, and on TikTok
  // the same design as a short video with a recitation underneath (reciters take turns)
  const sunrise = cairoMinutes(pt.sunrise), sunset = pmin.M;
  const bg = AYAT.filter(a => a[1] === a[2] && verse(a[0], a[1]).length < 140);
  const dual = (id, n, extra) => ({ id, kind: 'dual', ...extra,
    bgAyah: pick(bg, idx * 4 + n), reciter: pick(RECITERS, idx * 5 + n) });
  posts.push(dual('sunrise', 0, { type: 'dhikr', time: hhmm(round5(sunrise + 10)), theme: 'fajr', pill: 'مع الشروق', item: pick(ADHKAR.F, idx + 3) }));
  // one hadith a day, read by a narrator voice over a soft rain ambience (no music), near TikTok's midday peak
  posts.push(dual('hadith', 1, { type: 'hadith', time: friday ? '13:30' : '12:30', theme: 'dhuhr', pill: 'حديث اليوم', item: pick(HADITH, idx) }));
  posts.push(dual('sunset', 2, { type: 'ayah', time: hhmm(round5(sunset - 20)), theme: 'asr', pill: 'قبل الغروب', ayah: pick(ayahImgs, idx) }));
  posts.push(dual('evening', 3, { type: 'qdua', time: '20:00', theme: 'isha', pill: 'دعاء المساء', ayah: pick(QDUAS, idx) }));
  posts.sort((x, y) => x.time.localeCompare(y.time));
  return { date: dateStr, idx, friday, label: `${DAYS_AR[d.getUTCDay()]} · ${ar(d.getUTCDate())} ${MONTHS_AR[d.getUTCMonth()]}`, posts };
}

function chunk(text, max = 150) {
  if (text.length <= max) return [text];
  const words = text.split(' '), out = []; let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length > max && cur) { out.push(cur); cur = w; } else cur = next;
    if (/[ۖ-ۛ]$/.test(w) && cur.length > max * 0.55) { out.push(cur); cur = ''; }
  }
  if (cur) { if (cur.length < 25 && out.length) out[out.length - 1] += ' ' + cur; else out.push(cur); }
  return out;
}

async function fetchAudio(file, cache) {
  const p = path.join(cache, file);
  if (fs.existsSync(p) && fs.statSync(p).size > 1000) return p;
  try {
    // curl honours the environment's HTTPS proxy settings (Node's fetch does not)
    execFileSync('curl', ['-sSf', '--max-time', '60', '--retry', '3', '-o', p, AUDIO_URL(file)]);
    if (fs.statSync(p).size < 1000) throw new Error('file too small');
    return p;
  } catch (e) { console.warn('audio unavailable', file, e.message); return null; }
}
const duration = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const ayahRange = ([s, a, b]) => { const t = []; for (let i = a; i <= b; i++) t.push(verse(s, i)); return t.join(' '); };
const refText = ([s, a, b]) => `سورة ${surahName(s)} - ${a === b ? 'الآية ' + ar(a) : 'الآيات ' + ar(a) + '–' + ar(b)}`;
const refShort = ([s, a, b]) => `[${surahName(s)}: ${a === b ? a : a + '-' + b}]`;

async function buildReel(page, plan, post, base, cache) {
  const [s, a, b] = post.ayah;
  const pieces = [];
  if (a === 1 && s !== 1 && s !== 9) pieces.push({ file: '001001.mp3', texts: [BASMALA], basmala: true });
  for (let i = a; i <= b; i++) pieces.push({ file: `${pad3(s)}${pad3(i)}.mp3`, texts: chunk(verse(s, i)), n: i });
  let audio = true;
  for (const p of pieces) { p.path = await fetchAudio(p.file, cache); if (!p.path) audio = false; }

  const label = `سورة ${surahName(s)}`, sub = '';  // no reciter name on the design
  const segs = []; let t = INTRO;
  for (const p of pieces) {
    p.t0 = t;
    const total = audio ? duration(p.path) : p.texts.reduce((x, y) => x + Math.max(3.5, y.length * 0.11), 0);
    const len = p.texts.reduce((x, y) => x + y.length, 0);
    p.texts.forEach((tx, k) => {
      const d = total * tx.length / len;
      segs.push({ text: forFont(tx), quran: true, label, sub, start: t, end: t + d, open: k === 0, close: k === p.texts.length - 1,
        source: p.basmala ? '' : (a === b ? `الآية ${ar(a)}` : `الآية ${ar(p.n)}`) });
      t += d;
    });
    p.t1 = t;
  }
  segs[0].start = 0;
  segs[segs.length - 1].end = t + OUTRO;
  const T = t + OUTRO;
  const bgf = BG.frames(post.bg, 1080, 1920);
  await page.evaluate(s => window.setBg(s), fileUrl(bgf.at(0)));
  await page.evaluate(([p, d, sg]) => window.setupSegments(p, d, sg), [{ theme: post.theme, pill: post.pill, font: 'quran' }, plan.label, segs]);

  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'];
  if (audio) {
    const list = path.join(cache, `list-${post.id}.txt`);
    fs.writeFileSync(list, pieces.map(p => `file '${p.path}'`).join('\n'));
    args.push('-f', 'concat', '-safe', '0', '-i', list,
      '-filter_complex', `[1:a]aresample=44100,adelay=${Math.round(INTRO * 1000)}:all=1,apad,afade=t=out:st=${(T - 1.0).toFixed(2)}:d=1.0[a]`,
      '-map', '0:v', '-map', '[a]');
  } else args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a');
  args.push('-t', T.toFixed(2), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '19',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', base + '.mp4');
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0, n = Math.ceil(T * FPS); f < n; f++) {
    await page.evaluate(([s, x]) => window.setBg(s).then(() => window.setSegT(x)), [fileUrl(bgf.at(f / FPS)), f / FPS]);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  if (await new Promise(r => ff.on('close', r)) !== 0) throw new Error('ffmpeg failed for ' + post.id);
  await page.evaluate(x => window.setSegT(x), Math.max(segs[0].end - 0.5, 3));
  await page.screenshot({ path: base + '-cover.png' });

  // TikTok cut: 10–15 s from the first frame, ending on an ayah boundary when one falls in that window
  const ends = pieces.map(p => p.t1 + 0.6).filter(e => e >= TK_MIN && e <= TK_MAX);
  const cut = T <= TK_MAX ? T : ends.length ? ends[ends.length - 1] : TK_MAX;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', base + '.mp4', '-t', cut.toFixed(2),
    '-af', `afade=t=out:st=${(cut - 1).toFixed(2)}:d=1`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '19',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', base + '-tiktok.mp4']);
  const heard = pieces.filter(p => !p.basmala && p.t0 < cut - 1).map(p => p.n);
  const tkAyah = [s, heard[0] || a, heard[heard.length - 1] || a];
  const tiktokCaption = [pick(REEL_HOOKS, plan.idx + 2), '', `﴿${ayahRange(tkAyah)}﴾`, refShort(tkAyah).replace('[', '[سورة '),
    '', pick(CTAS, plan.idx + 1), '', TAGS.reel].join('\n');
  fs.writeFileSync(base + '-tiktok.txt', tiktokCaption + '\n');

  const caption = [pick(REEL_HOOKS, plan.idx + (post.id === 'reel2' ? 2 : 0)), '',
    `﴿${ayahRange(post.ayah)}﴾`, refShort(post.ayah).replace('[', '[سورة '),
    '',
    pick(CTAS, plan.idx + (post.id === 'reel2' ? 1 : 0)), '', TAGS.reel].filter(x => x !== null).join('\n');
  return { audio, seconds: +T.toFixed(1), caption, file: path.basename(base) + '.mp4', cover: path.basename(base) + '-cover.png',
    tiktokFile: path.basename(base) + '-tiktok.mp4', tiktokCaption, tiktokSeconds: +cut.toFixed(1),
    title: `${label} | تلاوة خاشعة` };
}

async function buildImage(page, plan, post, base) {
  let card, caption, title;
  const n = plan.idx + post.id.length;
  if (post.type === 'prayerDua' || post.type === 'dhikr') {
    const it = post.item;
    card = { label: it.label, text: it.text, note: it.note, source: it.source, font: 'dhikr' };
    caption = [`${post.pill} 🤲`, '', `«${it.text}»${it.note ? ` (${it.note})` : ''}`, `(${it.source})`, '', pick(CTAS, n), '', TAGS.dua].join('\n');
    title = `${post.pill} | ${it.label}`;
  } else if (post.type === 'hadith') {
    const it = post.item;
    card = { label: 'قال رسول الله ﷺ', text: it.text, note: it.note, source: it.source, font: 'dhikr' };
    caption = ['حديث اليوم 🤍', '', `قال رسول الله ﷺ: «${it.text}»`, `(${it.source})`, it.note ? `${it.note}` : null, '', pick(CTAS, n), '', TAGS.hadith].filter(x => x !== null).join('\n');
    title = 'حديث اليوم';
  } else {
    const isDua = post.type === 'qdua';
    card = { label: isDua ? 'دعاء من القرآن' : `سورة ${surahName(post.ayah[0])}`, text: forFont(ayahRange(post.ayah)), source: refText(post.ayah), font: 'quran' };
    caption = [isDua ? 'دعاء من القرآن… ردّده معانا 🤲' : 'آية اليوم 🤍 اقرأها بتدبر', '', `﴿${ayahRange(post.ayah)}﴾`, refShort(post.ayah).replace('[', '[سورة '),
      '', pick(CTAS, n), '', isDua ? TAGS.qdua : TAGS.ayah].join('\n');
    title = isDua ? 'دعاء من القرآن' : 'آية اليوم';
  }
  await page.evaluate(s => window.setBg(s), fileUrl(BG.still(post.bg, 1080, post.kind === 'story' ? 1920 : 1350)));
  await page.evaluate(([p, d, v]) => window.setup(p, d, v), [{ theme: post.theme, pill: post.pill, prayer: '', ...card }, plan.label, post.kind === 'story']);
  await page.evaluate(() => window.setT(99, 99));
  await page.screenshot({ path: base + '.png' });
  await page.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 95 });  // TikTok photo posts accept only JPEG/WebP
  return { caption, file: path.basename(base) + '.png', jpg: path.basename(base) + '.jpg', title, card };
}

// TikTok version of a feed image: the vertical design, gently moving, with a recitation underneath
async function buildPhotoVideo(page, plan, post, base, cache, card, caption) {
  if (post.type === 'hadith' && fs.existsSync(voiceoverPath(plan.date))) return buildVoiceVideo(page, plan, post, base, card, caption);
  const [s, a] = post.bgAyah;
  const file = `${pad3(s)}${pad3(a)}.mp3`;
  // the day's reciter; if his recording of this ayah is missing, the next Egyptian reciter in the list
  let rc = post.reciter, audioPath = null;
  for (let k = 0, i0 = RECITERS.indexOf(post.reciter); k < RECITERS.length && !audioPath; k++) {
    rc = RECITERS[(i0 + k) % RECITERS.length];
    const local = path.join(cache, rc.dir); fs.mkdirSync(local, { recursive: true });
    const f = path.join(local, file);
    if (fs.existsSync(f) && fs.statSync(f).size > 1000) { audioPath = f; break; }
    try { execFileSync('curl', ['-sSf', '--max-time', '60', '--retry', '3', '-o', f, AUDIO_URL(file, rc.dir)], { stdio: 'ignore' }); audioPath = f; }
    catch (e) { fs.rmSync(f, { force: true }); console.warn('audio unavailable', rc.dir, file); }
  }
  if (!audioPath) rc = post.reciter;
  const T = Math.min(TK_MAX, Math.max(TK_MIN, (audioPath ? duration(audioPath) : 0) + 1.2));
  await page.setViewportSize({ width: 1080, height: 1920 });
  const bgf = BG.frames(post.bg, 1080, 1920);
  await page.evaluate(s => window.setBg(s), fileUrl(bgf.at(0)));
  await page.evaluate(([p, d]) => window.setup(p, d, true), [{ theme: post.theme, pill: post.pill, prayer: '', ...card }, plan.label]);
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'];
  if (audioPath) args.push('-i', audioPath, '-filter_complex', `[1:a]aresample=44100,apad,afade=t=out:st=${(T - 1).toFixed(2)}:d=1[a]`, '-map', '0:v', '-map', '[a]');
  else args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a');
  args.push('-t', T.toFixed(2), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', base + '-tiktok.mp4');
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0, n = Math.ceil(T * FPS); f < n; f++) {
    await page.evaluate(([s, x]) => window.setBg(s).then(() => window.setT(x + 10, 1e9)), [fileUrl(bgf.at(f / FPS)), f / FPS]);   // text fully shown, background moves
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  if (await new Promise(r => ff.on('close', r)) !== 0) throw new Error('ffmpeg failed for ' + post.id);
  await page.screenshot({ path: base + '-tiktok-cover.png' });
  const lines = caption.split('\n'), tags = lines.pop();
  const tkCaption = [...lines, audioPath ? `🎧 في الخلفية: ${refShort(post.bgAyah).replace('[', '[سورة ')}` : null, '', tags]
    .filter(x => x !== null).join('\n').replace(/\n{3,}/g, '\n\n');
  return { tiktokFile: path.basename(base) + '-tiktok.mp4', tiktokCover: path.basename(base) + '-tiktok-cover.png',
    tiktokCaption: tkCaption, audio: !!audioPath, reciter: rc.name, bgAyah: post.bgAyah.slice(0, 2).join(':'), seconds: +T.toFixed(1) };
}

// the narrator's script for a hadith post (spoken in full: «صلى الله عليه وسلم», source at the end)
const voiceoverText = it => `قالَ رسولُ اللهِ صلى اللهُ عليه وسلم: «${it.text.replace(/ﷺ/g, 'صلى اللهُ عليه وسلم')}». ${it.source.replace(/^\(|\)$/g, '')}.`;
const voiceoverPath = date => path.join(__dirname, 'cache', 'voiceover', `${date}.mp3`);

// hadith of the day: the vertical design, words appearing, a narrator reading it over soft rain (no music)
async function buildVoiceVideo(page, plan, post, base, card, caption) {
  const vo = voiceoverPath(plan.date), D0 = 0.1, T = duration(vo) + D0 + 2.2;
  await page.setViewportSize({ width: 1080, height: 1920 });
  const bgf = BG.frames(post.bg, 1080, 1920);
  await page.evaluate(s => window.setBg(s), fileUrl(bgf.at(0)));
  await page.evaluate(([p, d]) => window.setup(p, d, true), [{ theme: post.theme, pill: post.pill, prayer: '', ...card }, plan.label]);
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', vo,
    '-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.6:r=44100:d=${T.toFixed(2)}`,
    '-filter_complex', `[1:a]aresample=44100,adelay=${D0 * 1000}:all=1,apad[v];` +
      `[2:a]highpass=f=150,lowpass=f=2200,volume=0.10,afade=t=in:d=1.2[r];` +
      `[v][r]amix=inputs=2:duration=longest:normalize=0,afade=t=out:st=${(T - 1.2).toFixed(2)}:d=1.2[a]`,
    '-map', '0:v', '-map', '[a]', '-t', T.toFixed(2), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', base + '-tiktok.mp4'];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0, n = Math.ceil(T * FPS); f < n; f++) {
    await page.evaluate(([s, x]) => window.setBg(s).then(() => window.setT(x + 2.3, 1e9)), [fileUrl(bgf.at(f / FPS)), f / FPS]);   // words appear one by one from the first second, with the voice
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  if (await new Promise(r => ff.on('close', r)) !== 0) throw new Error('ffmpeg failed for ' + post.id);
  await page.evaluate(() => window.setT(99, 1e9));
  await page.screenshot({ path: base + '-tiktok-cover.png' });
  const lines = caption.split('\n'), tags = lines.pop();
  const tkCaption = [...lines, '🎙️ بصوت راوٍ (صوت مُولَّد) مع صوت المطر', '', tags]
    .join('\n').replace(/\n{3,}/g, '\n\n');
  return { tiktokFile: path.basename(base) + '-tiktok.mp4', tiktokCover: path.basename(base) + '-tiktok-cover.png',
    tiktokCaption: tkCaption, audio: true, reciter: 'voiceover', bgAyah: '-', voiceover: true, seconds: +T.toFixed(1) };
}

async function main() {
  const date = process.argv[2];
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  const plan = planFor(date);
  if (plan && process.argv.includes('--voiceover-text')) {   // print what the narrator should read today
    console.log(voiceoverText(plan.posts.find(p => p.type === 'hadith').item)); return;
  }
  if (!plan) {
    if (date < START) { console.log(`Series starts ${START}; nothing to build for ${date}.`); process.exit(4); }
    console.log(`No plan for ${date} (series runs ${START} to ${END}).`); process.exit(3);
  }
  const outDir = path.join(__dirname, 'out', date), cache = path.join(__dirname, 'cache');
  fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(cache, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  await page.goto('file://' + path.join(__dirname, 'template.html'));
  const done = [];
  plan.posts.forEach((p, i) => { p.bg = BG.pickBg(p.theme, plan.idx * 3 + i); });
  for (const post of plan.posts) {
    if (only && !only.includes(post.id)) continue;
    const base = path.join(outDir, `${post.time.replace(':', '')}-${post.id}`);
    await page.setViewportSize({ width: 1080, height: post.kind === 'image' || post.kind === 'dual' ? 1350 : 1920 });
    let r = post.kind === 'video' ? await buildReel(page, plan, post, base, cache) : await buildImage(page, plan, post, base);
    if (post.kind === 'dual') { const v = await buildPhotoVideo(page, plan, post, base, cache, r.card, r.caption); r = { ...r, ...v }; fs.writeFileSync(base + '-tiktok.txt', v.tiktokCaption + '\n'); }
    delete r.card;
    fs.writeFileSync(base + '.txt', r.caption + '\n');
    done.push({ id: post.id, kind: post.kind, time: post.time, background: `mixkit ${post.bg}`, ...r });
    console.log(`${post.time} ${post.id}${post.kind === 'video' ? `  ${post.ayah.slice(0, 3).join(':')}  ${r.seconds}s  audio=${r.audio}` : ''}  bg=${post.bg}${post.kind === 'dual' ? `  tiktok ${r.bgAyah} ${r.reciter} ${r.seconds}s audio=${r.audio}` : ''}`);
  }
  await browser.close();
  BG.cleanup();
  // merge with posts already built for this date (when --only is used)
  const pj = path.join(outDir, 'posts.json');
  let prev = []; try { prev = JSON.parse(fs.readFileSync(pj, 'utf8')).posts.filter(p => p.version === 2); } catch {}
  const all = [...prev.filter(p => !done.some(d => d.id === p.id)), ...done.map(d => ({ ...d, version: 2 }))].sort((x, y) => x.time.localeCompare(y.time));
  fs.writeFileSync(pj, JSON.stringify({ date, version: 2, posts: all }, null, 2));
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { planFor };
