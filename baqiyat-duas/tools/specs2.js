// Dua explainers voiced by real recordings (vo2/<key>.json): this.K[i] = [start, end] of segment i.
// cues: { seg, text, src, off?, end? } -> off/end are seconds inside that segment; otherwise the whole segment.
const P5 = [[180, 1060], [300, 850], [540, 770], [780, 850], [900, 1060]];
const P3 = [[230, 960], [540, 790], [850, 960]];
const P4 = [[190, 1050], [330, 830], [750, 830], [890, 1050]];
const SHAARAWI = '— الشيخ محمد متولي الشعراوي', SHINQITI = '— الشيخ محمد المختار الشنقيطي';
const ABUU = '«وأبوءُ لك بذنبي، فاغفر لي<br><em>فإنه لا يغفرُ الذنوبَ إلا أنت</em>»';

module.exports = [
  {
    key: 'dua-01-hasanah',
    hook: { text: 'أكثرُ دعاءٍ كان يدعو به <em>النبيُّ ﷺ</em>', sub: '(متفق عليه — عن أنس رضي الله عنه)' },
    dua: { words: 'رَبَّنَا آتِنَا | فِي الدُّنْيَا حَسَنَةً | وَفِي الْآخِرَةِ حَسَنَةً | وَقِنَا عَذَابَ النَّارِ'.split(' '), source: '[سورة البقرة: ٢٠١]', seg: 1 },
    chips: [
      { id: 'a1', icon: 'health', label: 'عافية', x: P5[0][0], y: P5[0][1] },
      { id: 'a2', icon: 'house', label: 'بيت واسع', x: P5[1][0], y: P5[1][1] },
      { id: 'a3', icon: 'family', label: 'زوجة صالحة', x: P5[2][0], y: P5[2][1] },
      { id: 'a4', icon: 'wheat', label: 'رزق', x: P5[3][0], y: P5[3][1] },
      { id: 'a5', icon: 'book', label: 'علم نافع', x: P5[4][0], y: P5[4][1] },
      { id: 'b1', icon: 'garden', label: 'الجنة', x: P3[1][0], y: P3[1][1] },
      { id: 'b2', icon: 'shield', label: 'أمن يوم الفزع', x: P3[0][0], y: P3[0][1] },
      { id: 'b3', icon: 'scale', label: 'حساب يسير', x: P3[2][0], y: P3[2][1] },
    ],
    cues: [
      { seg: 2, text: '«لا ينبغي أن تكونَ الدنيا أكبرَ الهم…<br><em>قدِّم النجاةَ من سخطِ الله، وسؤالَه العافية</em>»', src: SHINQITI },
      { seg: 3, text: '«من أجمعِ الدعاء… ما جمع اللهُ لعبدٍ بين هذه الثلاث<br><em>إلا أفلحَ وأنجحَ في دينه ودنياه وآخرته</em>»', src: SHINQITI },
      { seg: 4, text: '«كان أكثرُ دعاءِ النبيِّ ﷺ:<br><em>ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة…</em>»', src: '(متفق عليه)' },
      { seg: 5, text: ABUU, src: SHAARAWI },
      { seg: 6, text: 'دعوةٌ واحدة جمعت الخيرَ كلَّه 🤍<br>قُلها الآن… واكتب «آمين»' },
    ],
    run(t, S, { win, bell }) {
      const K = this.K, s = i => K[i][0], e = i => K[i][1], T = this.T;
      S.hook = bell(.4, 1.2, e(0) - .3, e(0) + .3);
      S.dua = win(s(1) - .5, s(1)) * (1 - win(T - .6, T)); S.duaSmall = win(s(2) - .8, s(2)) * (1 - win(s(6) - .8, s(6)));
      S.arms = win(s(1) - .3, s(1) + 1.6); S.glow = .45 + .5 * win(s(1), s(1) + 3); S.halo = win(e(1) - 4, e(1));
      S.beam = Math.max(bell(e(1) - 4, e(1) - 2.5, e(1), e(1) + 1), bell(s(5) - .3, s(5) + .6, e(5), e(5) + .8)); S.up = S.beam;
      const third = (e(3) - s(3)) / 3, a = s(3), b = a + third, c = b + third;
      S.hl = t < b ? 1 : t < c ? 2 : 3; S.hlK = bell(a - .5, a, e(3), e(3) + .6);
      // seg 2: the world is not the biggest worry -> worldly chips glow faintly; seg 3 fills the full picture
      ['a1', 'a2', 'a3', 'a4', 'a5'].forEach((id, i) => S.chips[id] = Math.max(.0, win(s(2) + 1 + i * .9, s(2) + 1.8 + i * .9)) * (1 - win(b - .5, b)));
      ['b1', 'b2', 'b3'].forEach((id, i) => S.chips[id] = win(b + .2 + i * 1.2, b + 1 + i * 1.2) * (1 - win(c - .5, c)));
      S.fire = bell(c - .2, c + .8, e(3) - .4, e(3) + .6); S.dome = win(c + 1.2, c + 2.6) * (1 - win(e(3) + .2, e(3) + 1.2)); S.ground = bell(c + 1.2, c + 2.2, e(3), e(3) + 1);
      S.down = bell(s(4) - .2, s(4) + 1, e(4) - .4, e(4) + .4);
      S.end = win(s(6) - .5, s(6) + 1); S.figure = 1 - .5 * win(s(6) - .5, s(6) + .5);
    },
  },
  {
    key: 'dua-02-istighfar',
    hook: { text: 'ما الذي <em>يحجبُ</em> دعاءَك؟', sub: '' },
    dua: { words: 'رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا | وَثَبِّتْ أَقْدَامَنَا | وَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ'.split(' '), source: '[سورة آل عمران: ١٤٧]', seg: 2, size: 68 },
    chips: [
      { id: 'm', icon: 'mountain', label: 'ثبات', x: 860, y: 900 },
      { id: 's', icon: 'shield', label: 'نصر', x: 220, y: 900 },
    ],
    cues: [
      { seg: 1, text: '«الدعاءُ له شروط… يدعو أحدُكم ومطعمُه من حرام،<br><em>ومشربُه من حرام… فأنَّى يُستجابُ له؟</em>»', src: SHAARAWI },
      { seg: 3, off: 0, end: 9.8, text: '«اللهمَّ أنت ربي لا إله إلا أنت<br><em>خلقتني وأنا عبدُك</em>»', src: SHAARAWI + ' — سيد الاستغفار' },
      { seg: 3, off: 9.8, end: 18.2, text: '«وأنا على عهدِك ووعدِك ما استطعت<br><em>أعوذُ بك من شرِّ ما صنعت</em>»', src: SHAARAWI + ' — سيد الاستغفار' },
      { seg: 3, off: 18.2, end: 27.4, text: '«أبوءُ لك بنعمتِك عليَّ، وأبوءُ لك بذنبي<br><em>فاغفر لي، فإنه لا يغفرُ الذنوبَ إلا أنت</em>»', src: SHAARAWI + ' — سيد الاستغفار' },
      { seg: 4, text: 'مَن قالها موقنًا بها فمات من يومه<br><em>فهو من أهل الجنة</em> 🤍', src: '(رواه البخاري)' },
    ],
    run(t, S, { win, bell }) {
      const K = this.K, s = i => K[i][0], e = i => K[i][1], T = this.T;
      S.hook = bell(.4, 1.2, e(0) - .3, e(0) + .3);
      const third = (e(2) - s(2)) / 3, a = s(2), b = a + third, c = b + third;
      const sin = win(s(1) + .5, e(1) - 1) * (1 - win(a + 2, b));
      S.dots = win(s(1) + .5, e(1) - 1); S.clean = win(a + 2, b + 1); S.dim = sin; S.smog = sin; S.shade = .55 * sin; S.starsK = 1 - .7 * sin;
      S.glow = .45 * (1 - win(s(1), s(1) + 4)) + win(a + 2, b + 1);
      S.arms = win(e(1) - .5, a + 1.2);
      S.dua = win(a - .5, a) * (1 - win(T - .6, T)); S.duaSmall = win(e(2) - .4, e(2) + .4) * (1 - win(s(4) - .8, s(4)));
      S.beam = Math.max(bell(a + 1, a + 2.5, b + 1, b + 2), bell(s(3) - .3, s(3) + .8, e(3) - .5, e(3) + .5)); S.up = S.beam;
      S.halo = win(a + 2, b + 1);
      S.hl = t < b ? 0 : t < c ? 1 : 2; S.hlK = bell(a + 1, a + 1.6, e(2), e(2) + .6) * (t > a + 4 ? 1 : 0);
      S.wind = bell(b - .2, b + .8, c - .3, c + .5); S.ground = Math.max(bell(b, b + 1, e(2), e(2) + .8), bell(s(3), s(3) + 1, e(3), e(3) + .8));
      S.chips.m = win(b + .5, b + 1.5) * (1 - win(e(2), e(2) + .6)); S.chips.s = win(c + .5, c + 1.5) * (1 - win(e(2), e(2) + .6));
      S.end = win(s(4) - .5, s(4) + 1); S.figure = 1 - .45 * win(s(4) - .5, s(4) + .5);
    },
  },
  {
    key: 'dua-03-faqir',
    hook: { text: 'نبيٌّ… <em>غريبٌ</em> متعبٌ جائع<br>جلس تحت ظلِّ شجرةٍ وقال:', sub: '' },
    dua: { words: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ'.split(' '), source: '[سورة القصص: ٢٤]', seg: 1, size: 78 },
    chips: [
      { id: 'c1', icon: 'shield', label: 'أمان', x: P4[0][0], y: P4[0][1] },
      { id: 'c2', icon: 'house', label: 'مأوى', x: P4[1][0], y: P4[1][1] },
      { id: 'c3', icon: 'staff', label: 'عمل', x: P4[2][0], y: P4[2][1] },
      { id: 'c4', icon: 'rings', label: 'زواج', x: P4[3][0], y: P4[3][1] },
    ],
    cues: [
      { seg: 2, off: 0, end: 7, text: '«مِن عبادي مَن أحبُّ دعاءَهم<br><em>فأبتليهم ليقولوا: يا رب</em>»', src: SHAARAWI },
      { seg: 2, off: 7, end: 99, text: 'خلِّيه يناجيني…<br><em>يا رب… يا رب</em>', src: SHAARAWI },
      { seg: 3, off: 0, end: 8.2, text: '«حين يحجبُ اللهُ عنك ما تشاء<br><em>اعلم أنه ادَّخر لك ما يشاء</em>»', src: SHAARAWI },
      { seg: 3, off: 8.2, end: 17.2, text: 'مش حرمان…<br><em>ده فيه عطاء تاني</em>', src: SHAARAWI },
      { seg: 3, off: 17.2, end: 99, text: 'أنا همنعك دي…<br><em>عشان أدّيك اللي أحسن</em>', src: SHAARAWI },
      { seg: 4, text: ABUU, src: SHAARAWI },
      { seg: 5, text: 'اعترِفْ بفقرك إلى الله… <em>يُغْنِك</em> 🤍<br>واكتب «آمين»' },
    ],
    run(t, S, { win, bell }) {
      const K = this.K, s = i => K[i][0], e = i => K[i][1], T = this.T;
      S.tree = win(.3, 1.8) * (1 - .6 * win(s(2) - .5, s(2) + .8)); S.well = win(.8, 2.2) * (1 - .65 * win(s(2) - .5, s(2) + .8));
      S.hook = bell(.6, 1.4, e(0) - .3, e(0) + .3); S.dim = .35 * (1 - win(e(1) - 2, e(1) + 1)); S.glow = .3 + .7 * win(e(1) - 2, e(1) + 2);
      S.dua = win(s(1) - .5, s(1)) * (1 - win(T - .6, T)); S.duaSmall = win(s(2) - .8, s(2)) * (1 - win(s(5) - .8, s(5)));
      S.arms = win(s(1) - .3, s(1) + 1.6);
      S.beam = Math.max(bell(e(1) - 4, e(1) - 2.5, e(1), e(1) + .8), bell(s(4) - .3, s(4) + .5, e(4), e(4) + .8)); S.up = S.beam;
      S.down = bell(s(2) - .2, s(2) + .8, s(2) + 7, s(2) + 8); S.halo = win(s(2), s(2) + 2.5);
      const out = 1 - win(e(3) - .2, e(3) + .5), st = s(2) + 8;
      ['c1', 'c2', 'c3', 'c4'].forEach((id, i) => S.chips[id] = win(st + i * 2.2, st + .8 + i * 2.2) * out);
      S.end = win(s(5) - .5, s(5) + 1); S.figure = 1 - .45 * win(s(5) - .5, s(5) + .5);
    },
  },
  {
    key: 'dua-04-ilm',
    hook: { text: 'الشيءُ الوحيدُ الذي أُمِر النبيُّ ﷺ<br>أن <em>يطلبَ منه الزيادة</em>', sub: '(فتح الباري لابن حجر)' },
    dua: { words: 'وَقُلْ رَبِّ زِدْنِي عِلْمًا'.split(' '), source: '[سورة طه: ١١٤]', seg: 1, size: 92 },
    chips: [
      { id: 'k1', icon: 'health', label: 'قلبٌ منكسر لله', x: 200, y: 1010 },
      { id: 'k2', icon: 'lamp', label: 'معرفة الله', x: 300, y: 790 },
      { id: 'k3', icon: 'shield', label: 'تقوى', x: 780, y: 790 },
      { id: 'k4', icon: 'key', label: 'فاتحة كل خير', x: 880, y: 1010 },
    ],
    cues: [
      { seg: 2, off: 0, end: 8.5, text: '«العلمُ نورٌ ورحمة…<br><em>نورٌ في القلوب، ونورٌ لأهله في القبور</em>»', src: SHINQITI },
      { seg: 2, off: 8.5, end: 99, text: '«يذهبُ اللهُ به عن أهله ظلمةَ القبور…<br><em>حتى ينتهيَ بهم إلى الجنة</em>»', src: SHINQITI },
      { seg: 3, off: 0, end: 15, text: '«فمن تعلَّم انكسر قلبُه لربه<br><em>ومن تعلَّم عرف اللهَ بأسمائه وصفاته</em>»', src: SHINQITI },
      { seg: 3, off: 15, end: 99, text: '«ومن تعلَّم عرف حدودَه فاتقاها…<br><em>العلمُ فاتحةُ كلِّ خير، وأساسُ كلِّ طاعة</em>»', src: SHINQITI },
      { seg: 4, text: ABUU, src: SHAARAWI },
      { seg: 5, text: 'قُلها قبل كلِّ درس 🤍<br><em>ربِّ زِدْني علمًا</em>' },
    ],
    run(t, S, { win, bell }) {
      const K = this.K, s = i => K[i][0], e = i => K[i][1], T = this.T;
      S.hook = bell(.4, 1.2, e(0) - .3, e(0) + .3);
      S.dua = win(s(1) - .5, s(1)) * (1 - win(T - .6, T)); S.duaSmall = win(s(2) - .8, s(2)) * (1 - win(s(5) - .8, s(5)));
      S.arms = win(s(1) - .4, s(1) + 1.4); S.glow = .45 + .9 * win(s(2), s(2) + 3); S.halo = win(s(2), s(2) + 3);
      S.beam = Math.max(bell(s(1), s(1) + 1, e(1) + .4, e(1) + 1.4), bell(s(4) - .3, s(4) + .5, e(4), e(4) + .8)); S.up = S.beam;
      const mid = s(2) + 8.5;
      S.road = win(mid - 1, mid + 2) * (1 - win(e(2), e(2) + 1)); S.goal = win(mid + 1.5, mid + 3.2) * (1 - win(e(2), e(2) + 1));
      S.up = Math.max(S.up, .6 * bell(mid, mid + 1.5, e(2) - .5, e(2) + .5));
      const st = [0, 3.5, 7.5, 15][0];
      [0, 4, 9, 17].forEach((o, i) => S.chips['k' + (i + 1)] = win(s(3) + o, s(3) + o + .8) * (1 - win(e(3), e(3) + .6)));
      S.end = win(s(5) - .5, s(5) + 1); S.figure = 1 - .45 * win(s(5) - .5, s(5) + .5);
    },
  },
];
