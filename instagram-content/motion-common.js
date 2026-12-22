// Shared helpers for the motion-video templates (motion-*.html).
// A template defines window.TPL = { setup(spec), frame(t, ctx) } and gets setBg/setup/setT from here.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const easeIO = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x, c = 1.6) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b) => ease((t - a) / (b - a));
function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const $ = id => document.getElementById(id);

// words of a text as spans; optional opening/closing ornaments around the whole text
const wordsHtml = (txt, open = '', close = '') => { const ws = txt.split(' ');
  return ws.map((w, i) => `<span class="w">${i === 0 && open ? `<span class="orn">${open}</span>` : ''}${w}${i === ws.length - 1 && close ? `<span class="orn">${close}</span>` : ''}</span>`).join(' '); };

// index of the word being spoken at local time lt (-1 before the first)
const spoken = (sc, lt) => { let k = -1; (sc.words || []).forEach((w, i) => { if (lt >= w.t - 0.05) k = i; }); return k; };

// phrases of a hadith, split after "،" ":" "؛" "." : [{ from, to, text }]
function phrases(text) {
  const ws = text.split(' '), out = []; let from = 0;
  ws.forEach((w, i) => { if (/[،:؛.]$/.test(w) || i === ws.length - 1) { out.push({ from, to: i, text: ws.slice(from, i + 1).join(' ') }); from = i + 1; } });
  return out;
}

let SPEC = null;
window.setBg = async src => { const img = $('bgimg'); if (!img || !src) return;
  if (img.getAttribute('src') !== src) { img.src = src; try { await img.decode(); } catch (e) {} } };
window.setup = async spec => {
  SPEC = spec;
  for (const sc of spec.scenes) if (sc.type === 'hadith') sc.phrases = phrases(sc.text);
  await TPL.setup(spec);
  await document.fonts.ready;
  if (TPL.fit) await TPL.fit(spec);
};
window.setT = t => {
  const ctx = { T: SPEC.total, scenes: SPEC.scenes.map(sc => {
    const lt = t - sc.start, on = t >= sc.start - 0.01 && t <= sc.end + 0.01;
    return { sc, lt, on, out: sc.last ? 1 : clamp((sc.end - t) / 0.45), k: spoken(sc, lt) };
  }) };
  TPL.frame(t, ctx);
};
