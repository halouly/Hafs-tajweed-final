// --- HAFS TAJWEED ENGINE ---
// Riwayah: Hafs 'an 'Asim, by way of ash-Shatibiyyah.
// Text: King Fahd Glorious Quran Printing Complex, Uthmanic Hafs 3.0. This file only reads the text; it never changes it.
// Reference for the rules: "Ghayat al-Murid fi 'Ilm at-Tajwid", Atiyyah Qabil Nasr (https://shamela.ws/book/7311), cited below as GM + page.
// Only pages that were opened and checked are cited. Rules with no page follow the marks of the mushaf and were compared with github.com/cpfair/quran-tajweed.
//
// The Madinah mushaf already marks most rulings, and the engine reads those marks:
//   small head of khah  = pronounced sukun      no mark on a noon, meem or other consonant = merged or hidden
//   two stacked tanween = clear (izhar)         two staggered tanween = merged or hidden      small meem = iqlab
//   maddah sign         = longer than 2 counts  small circle = written but not pronounced

// ===== 1. MARKS AND LETTERS =====
const FATHA = '\u064E', DAMMA = '\u064F', KASRA = '\u0650', SHADDA = '\u0651', MADDAH = '\u0653';
const SUKUN = '\u06E1', SILENT = '\u0652', DAGGER = '\u0670', SMALL_WAW = '\u06E5', SMALL_YA = '\u06E6', HIGH_YA = '\u06E7', HIGH_NOON = '\u06E8';
const TANWEEN_FATH = ['\u064B', '\u08F0'], TANWEEN_DAMM = ['\u064C', '\u08F1'], TANWEEN_KASR = ['\u064D', '\u08F2'], TANWEEN_OPEN = ['\u08F0', '\u08F1', '\u08F2'];
const IQLAB_MEEM = ['\u06E2', '\u06ED'], HAMZA_MARK = ['\u0654', '\u0655'], SMALL_SEEN = ['\u06DC', '\u06E3'];
const IMALAH_DOT = '\u065C', FILLED_DOT = '\u06EC', TATWEEL = '\u0640', WASLA = '\u0671';

function isDiac(c) {
  const x = c.charCodeAt(0);
  return (x >= 0x064B && x <= 0x065F) || x === 0x0670 || (x >= 0x06D6 && x <= 0x06ED && x !== 0x06DE && x !== 0x06E9) || (x >= 0x08F0 && x <= 0x08F2);
}
function isLtr(c) {
  const x = c.charCodeAt(0);
  return (x >= 0x0621 && x <= 0x063A) || (x >= 0x0640 && x <= 0x064A) || x === 0x0671;
}

// ===== 2. RULES, COLORS AND SWITCHES =====
// Each rule: color, bold, the letters it looks at (when they can be edited) and its patterns (each can be switched off in Dev Mode)
const DEFAULT_RULES = [
  { id: 'tj-ghunnah', name: 'Ghunnah', nameAr: 'غنة', color: '#16a34a', bold: false,
    patterns: { mushaddad: true, ikhfa: true, iqlab: true, idghamGhunnah: true, meemSakinah: true } },
  { id: 'tj-silent', name: 'Merged or silent', nameAr: 'مدغم أو لا ينطق', color: '#9ca3af', bold: false,
    patterns: { lamShamsiyyah: true, idghamNoGhunnah: true, idghamOther: true, notPronounced: true } },
  { id: 'tj-qalqalah', name: 'Qalqalah', nameAr: 'قلقلة', color: '#0fa5f0', bold: false, letters: 'قطبجد',
    patterns: { withSukun: true, ayahEnd: true } },
  { id: 'tj-heavy', name: 'Heavy letters', nameAr: 'تفخيم', color: '#0630a2', bold: true, letters: 'خصضغطقظ',
    patterns: { letters: true, lamOfAllah: true } },
  { id: 'tj-ra-heavy', name: 'Heavy ra', nameAr: 'راء مفخمة', color: '#0331b0', bold: true, patterns: { voweled: true, sakin: true, ayahEnd: true } },
  { id: 'tj-ra-light', name: 'Light ra', nameAr: 'راء مرققة', color: '#3a8592', bold: false, patterns: { voweled: true, sakin: true, ayahEnd: true } },
  { id: 'tj-madd', name: 'Madd lazim (6)', nameAr: 'مد لازم', color: '#b50d0d', bold: true, patterns: { word: true, letters: true } },
  { id: 'tj-madd-muttasil', name: 'Madd muttasil (4 or 5)', nameAr: 'مد متصل', color: '#e8505b', bold: true, patterns: { muttasil: true } },
  { id: 'tj-madd-jaiz', name: "Madd ja'iz", nameAr: 'مد جائز', color: '#ea580c', bold: true,
    patterns: { munfasil: true, silahKubra: true, arid: true, leen: true } },
  { id: 'tj-madd-tabii', name: "Madd tabi'i (2)", nameAr: 'مد طبيعي', color: '#7c3aed', bold: false,
    patterns: { letter: true, silahSughra: true } },
  { id: 'tj-special', name: 'Special places', nameAr: 'مواضع خاصة', color: '#d97706', bold: true,
    patterns: { saktah: true, imalah: true, tashil: true, ishmam: true, seenSad: true, daf: true } }
];
const DEFAULT_SETS = {
  idghamWithGhunnah: 'ينمو',
  idghamNoGhunnah: 'لر',
  ikhfa: 'تثجدذزسشصضطظفقك'
};
const copy = x => JSON.parse(JSON.stringify(x));

let tajweedRules = copy(DEFAULT_RULES), tajweedSets = copy(DEFAULT_SETS), letterOverrides = [], devMode = false;

function isPatternEnabled(ruleId, pattern) {
  const r = tajweedRules.find(x => x.id === ruleId);
  return !r || !r.patterns || r.patterns[pattern] !== false;
}

// ===== 3. READING THE TEXT =====
// Splits an ayah into units: a letter with its marks. A tatweel with nothing on it belongs to the letter before it.
function readUnits(t) {
  const units = [];
  let word = 0;
  for (let i = 0; i < t.length;) {
    if (/\s/.test(t[i])) { if (units.length && units[units.length - 1].w === word) word++; i++; continue; }
    if (!isLtr(t[i])) { i++; continue; }
    let e = i + 1;
    while (e < t.length && isDiac(t[e])) e++;
    const m = t.slice(i + 1, e), prev = units[units.length - 1];
    if (t[i] === TATWEEL && !m && prev && prev.w === word) prev.e = e;
    else units.push({ c: t[i], m, i, e, w: word });
    i = e;
  }
  units.forEach((u, k) => {
    const has = l => [].concat(l).some(x => u.m.includes(x));
    u.k = k;
    u.shadda = has(SHADDA); u.sukun = has(SUKUN); u.silent = has(SILENT);
    u.tanween = has(TANWEEN_FATH) ? 'a' : has(TANWEEN_DAMM) ? 'u' : has(TANWEEN_KASR) ? 'i' : '';
    u.open = has(TANWEEN_OPEN);
    u.v = u.tanween || (has(FATHA) ? 'a' : has(DAMMA) ? 'u' : has(KASRA) ? 'i' : '');
    u.maddah = has(MADDAH); u.dagger = has(DAGGER); u.small = has([SMALL_WAW, SMALL_YA, HIGH_YA]);
    u.iqlab = has(IQLAB_MEEM);
    if (u.iqlab && u.v && !u.tanween) u.tanween = u.v; // before a ba, tanween is written as a vowel with a small meem
    u.hamza = 'ءأإؤئ'.includes(u.c) || has(HAMZA_MARK);
    u.bare = !u.v && !u.shadda && !u.sukun && !u.silent && !u.maddah && !u.dagger && !u.small && !u.iqlab; // stopping signs do not count
    u.first = !k || units[k - 1].w !== u.w;
    u.last = !units[k + 1] || units[k + 1].w !== u.w;
  });
  return units;
}

// Surah openings read as letter names (الٓمٓ ...): "surah:ayah"
const OPENINGS = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68].map(s => s + ':1').concat('42:2'));

// Which long vowel, if any, this unit holds: 'a', 'i', 'u' or ''
function longVowel(U, k) {
  const u = U[k], p = U[k - 1];
  if (u.dagger) return 'a';
  if (u.small) return u.m.includes(SMALL_WAW) ? 'u' : 'i';
  if (u.v || u.shadda || u.sukun || u.silent || u.hamza || u.first || !p) return '';
  if ('اى'.includes(u.c) && p.v === 'a' && !p.tanween) return 'a';
  if (u.c === 'و' && p.v === 'u' && !p.tanween) return 'u';
  if ('يى'.includes(u.c) && p.v === 'i' && !p.tanween) return 'i';
  return '';
}

// ===== 4. DETECTION =====
// Returns [{ s, e, cls, why }], at most one entry for each letter: the strongest rule wins (the order of ORDER)
const ORDER = ['tj-special', 'tj-madd', 'tj-madd-muttasil', 'tj-madd-jaiz', 'tj-ghunnah', 'tj-silent', 'tj-qalqalah', 'tj-ra-heavy', 'tj-ra-light', 'tj-heavy', 'tj-madd-tabii'];

function detect(t, surah, ayah) {
  const U = readUnits(t), found = new Map();
  if (!U.length) return [];
  const add = (k, cls, why) => {
    if (!isPatternEnabled(cls, why)) return;
    const old = found.get(k);
    if (!old || ORDER.indexOf(cls) < ORDER.indexOf(old.cls)) found.set(k, { cls, why });
  };
  const HEAVY = (tajweedRules.find(r => r.id === 'tj-heavy') || {}).letters || 'خصضغطقظ';
  const QALQ = (tajweedRules.find(r => r.id === 'tj-qalqalah') || {}).letters || 'قطبجد';
  const { ikhfa: IKHFA, idghamWithGhunnah: YNMW, idghamNoGhunnah: LR } = tajweedSets;
  const opening = OPENINGS.has(surah + ':' + ayah);
  const nextWord = k => { let j = k + 1; while (U[j] && U[j].w === U[k].w) j++; return U[j]; };
  // The next letter that is pronounced after a noon or tanween: skips the alif of tanween and silent letters
  const after = k => { let j = k + 1; while (U[j] && U[j].w === U[k].w && (U[j].silent || (U[k].tanween && U[j].bare))) j++; return U[j]; };
  // The vowel heard just before unit k (skips silent letters, long vowels and dropped ones)
  const vowelBefore = k => { let j = k - 1; while (j >= 0 && !U[j].v) j--; return j < 0 ? '' : U[j].tanween ? 'i' : U[j].v; };

  // The last letter pronounced when stopping at the end of the ayah
  let z = U.length - 1;
  while (z > 0 && (U[z].silent || (U[z].bare && U[z - 1].tanween === 'a' && U[z - 1].w === U[z].w))) z--;
  const last = U[z];
  const stopsOnLong = (last.tanween === 'a' && last.c !== 'ة') || (!!longVowel(U, z) && !last.m.includes(SMALL_WAW) && !last.m.includes(SMALL_YA));
  const stopsSakin = !stopsOnLong && !(opening && last.w === 0);

  U.forEach((u, k) => {
    const n = U[k + 1], inOpening = opening && u.w === 0;

    // ----- Surah openings: letter names of three letters with a madd are 6 counts (GM 107), the two-letter names 2 counts
    if (inOpening) {
      if (u.maddah) add(k, 'tj-madd', 'letters');
      else if ('حيطه'.includes(u.c)) add(k, 'tj-madd-tabii', 'letter');
      if (u.c === 'ر') add(k, 'tj-ra-heavy', 'voweled');
      if (HEAVY.includes(u.c) && !u.maddah) add(k, 'tj-heavy', 'letters');
      return;
    }

    // ----- Madd (GM 92; muttasil GM 97; munfasil GM 99; lazim GM 107; silah GM 217) -----
    const long = longVowel(U, k), badal = u.c === 'أ' && u.maddah && !u.dagger; // لۡأٓخِرَةِ: hamza then alif, 2 counts
    if (u.maddah && !badal) {
      let j = k + 1;
      while (U[j] && U[j].w === u.w && U[j].silent) j++;
      const nx = U[j] && U[j].w === u.w ? U[j] : null;
      // يَٰٓأَيُّهَا and هَٰٓؤُلَآءِ are written as one word but are two, so the madd is munfasil
      const particle = u.dagger && 'يه'.includes(u.c) && nx && nx.hamza && (u.first || (U[k - 1].first && 'أوف'.includes(U[k - 1].c)));
      if (nx && nx.hamza && !particle) add(k, 'tj-madd-muttasil', 'muttasil');
      else if (nx && !particle) add(k, 'tj-madd', 'word');
      else add(k, 'tj-madd-jaiz', u.small ? 'silahKubra' : 'munfasil');
    } else if (surah === 17 && ayah === 7 && u.c === TATWEEL && u.hamza && U[k - 1].c === 'س') {
      for (let j = k - 3; j <= k + 1; j++) add(j, 'tj-madd-muttasil', 'muttasil'); // لِيَسُـُٔواْ: the font draws the small waw and its maddah inside one shape with these letters
    } else if (badal) add(k, 'tj-madd-tabii', 'letter');
    else if (long) {
      const nw = nextWord(k), dropped = u.last && nw && nw.c === WASLA; // فِي ٱلۡأَرۡضِ: not pronounced when joined
      const silahAtEnd = k === z && u.small && u.c === 'ه';
      if (!dropped && !silahAtEnd) add(k, 'tj-madd-tabii', u.small ? 'silahSughra' : 'letter');
    } else if (u.bare && u.c === 'ا' || u.bare && u.c === 'ى') {
      if (U[k - 1] && U[k - 1].tanween === 'a' && k > z) add(k, 'tj-madd-tabii', 'letter'); // tanween fath at a stop: 2 counts ('iwad)
    }

    // ----- Noon sakinah and tanween (iqlab GM 64; ghunnah GM 72). Ayah ends are read as stops, so nothing carries over to the next ayah
    const noon = u.c === 'ن' && u.bare, x = after(k);
    const smallNoon = u.c === TATWEEL && u.m.includes(HIGH_NOON); // نُـۨجِي (21:88)
    if ((noon || (u.tanween && u.open) || smallNoon) && x) {
      if (YNMW.includes(x.c) && x.w !== u.w) { add(k, 'tj-ghunnah', 'idghamGhunnah'); add(x.k, 'tj-ghunnah', 'idghamGhunnah'); }
      else if (LR.includes(x.c) && x.w !== u.w) { if (noon) add(k, 'tj-silent', 'idghamNoGhunnah'); }
      else if (IKHFA.includes(x.c)) add(k, 'tj-ghunnah', 'ikhfa');
    }
    if (u.iqlab && x) add(k, 'tj-ghunnah', 'iqlab');

    // ----- Meem sakinah, and mushaddad noon and meem (GM 72) -----
    if (u.c === 'م' && u.bare && n) {
      if (n.c === 'ب') add(k, 'tj-ghunnah', 'meemSakinah');
      if (n.c === 'م') { add(k, 'tj-ghunnah', 'meemSakinah'); add(k + 1, 'tj-ghunnah', 'meemSakinah'); }
    }
    if ('نم'.includes(u.c) && u.shadda) add(k, 'tj-ghunnah', 'mushaddad');

    // ----- Merged into the next letter, or written and not pronounced -----
    if (u.silent) add(k, 'tj-silent', 'notPronounced');
    if (u.bare && n && n.shadda && !'اىونم'.includes(u.c) && !long && u.c !== WASLA) {
      if (u.c === 'ل' && n.w === u.w) add(k, 'tj-silent', 'lamShamsiyyah');
      else if (!(u.c === 'ي')) add(k, 'tj-silent', 'idghamOther'); // قَد تَّبَيَّنَ، قُل رَّبِّ، يَلۡهَث ذَّٰلِكَ، ٱرۡكَب مَّعَنَا
    }

    // ----- Qalqalah -----
    if (QALQ.includes(u.c)) {
      if (u.sukun) add(k, 'tj-qalqalah', 'withSukun');
      if (k === z && stopsSakin) add(k, 'tj-qalqalah', 'ayahEnd');
    }

    // ----- Tafkhim (GM 158-159) -----
    if (HEAVY.includes(u.c)) add(k, 'tj-heavy', 'letters');

    // ----- Ra (GM 162, 164, 169) -----
    if (u.c === 'ر') {
      const p = U[k - 1];
      let heavy, why = 'voweled';
      if (k === z && stopsSakin) {
        why = 'ayahEnd';
        if (p && 'يى'.includes(p.c) && (p.sukun || longVowel(U, k - 1) === 'i')) heavy = false;       // قَدِيرٌ، خَيۡرٌ
        else if (surah === 54 && p && p.c === 'ذ' && u.v === 'i' && U[k - 3] && U[k - 3].c === 'و') heavy = false; // وَنُذُرِ: both allowed, light preferred (GM 162)
        else if (surah === 89 && ayah === 4) heavy = false;                                            // يَسۡرِ: the same (GM 162)
        else {
          const b = p && p.sukun ? U[k - 2] : p;
          heavy = longVowel(U, k - 1) ? longVowel(U, k - 1) !== 'i' : !(b && b.v === 'i');              // ٱلذِّكۡرِ light, وَٱلۡعَصۡرِ heavy
        }
      } else if (u.v) heavy = u.v !== 'i';
      else if (u.sukun) {
        why = 'sakin';
        const kasraBefore = p && p.w === u.w && p.v === 'i' && p.c !== WASLA;                           // ٱرۡجِعُوٓاْ is always heavy
        const strong = n && n.w === u.w && 'خصضغطقظ'.includes(n.c) && !(surah === 26 && ayah === 63);   // قِرۡطَاس heavy; فِرۡق both, light preferred (GM 164)
        heavy = !kasraBefore || strong;
      }
      if (heavy !== undefined) add(k, heavy ? 'tj-ra-heavy' : 'tj-ra-light', why);
    }
  });

  // ----- The lam of "Allah": heavy after fatha or damma, light after kasra (GM 159) -----
  for (let k = 0; k < U.length;) {
    let e = k;
    while (U[e] && U[e].w === U[k].w) e++;
    const letters = U.slice(k, e).map(u => u.c).join('');
    if (/ٱلله(?:م)?$/.test(letters) || /^[وف]?لله$/.test(letters) || letters === 'ءالله') {
      const h = letters.lastIndexOf('لله') + k;
      if (U[h].bare && U[h + 1].shadda) {
        found.delete(h);
        const vowel = vowelBefore(h); // at the start of an ayah the hamza itself has a fatha
        if (vowel !== 'i') { add(h, 'tj-heavy', 'lamOfAllah'); add(h + 1, 'tj-heavy', 'lamOfAllah'); }
      }
    }
    k = e;
  }

  // ----- Stopping at the end of the ayah: madd 'arid and leen, 2, 4 or 6 counts (GM 112) -----
  if (stopsSakin && z > 0 && !last.sukun && U[z - 1].w === last.w && !last.hamza) {
    const p = U[z - 1], long = longVowel(U, z - 1);
    if (long && !p.maddah) add(z - 1, 'tj-madd-jaiz', 'arid');
    else if ('وي'.includes(p.c) && p.sukun && U[z - 2] && U[z - 2].v === 'a') add(z - 1, 'tj-madd-jaiz', 'leen');
    else if (last.c === 'ه' && p.c === 'ل' && p.shadda && U[z - 2] && U[z - 2].c === 'ل' && U[z - 2].bare) add(z - 1, 'tj-madd-jaiz', 'arid'); // ending with "Allah": its long vowel is not written
  }

  // ----- Special places in Hafs -----
  const at = s => s === surah + ':' + ayah;
  U.forEach((u, k) => {
    if (SMALL_SEEN.some(x => u.m.includes(x))) add(k, 'tj-special', at('2:245') || at('7:69') || at('52:37') ? 'seenSad' : 'saktah'); // GM 235, 291
    if (at('11:41') && u.m.includes(IMALAH_DOT)) { add(k, 'tj-special', 'imalah'); add(k + 1, 'tj-special', 'imalah'); }                 // GM 290
    if (at('41:44') && u.m.includes(FILLED_DOT)) add(k, 'tj-special', 'tashil');                                                       // GM 290
    if (at('12:11') && u.m.includes(FILLED_DOT)) { add(k, 'tj-special', 'ishmam'); add(k + 1, 'tj-special', 'ishmam'); }               // GM 101
    if (at('30:54') && u.c === 'ض' && U[k + 1] && U[k + 1].c === 'ع') add(k, 'tj-special', 'daf');                                     // GM 291
  });

  // ----- Rules added in Dev Mode: their letters, where nothing else applies -----
  tajweedRules.filter(r => r.id.startsWith('tj-custom-') && r.letters).forEach(r => U.forEach((u, k) => { if (!found.has(k) && r.letters.includes(u.c)) found.set(k, { cls: r.id, why: 'letters' }); }));

  return [...found].sort((a, b) => a[0] - b[0]).map(([k, f]) => ({ s: U[k].i, e: U[k].e, ...f }));
}

// ===== 5. DRAWING =====
// Readable shades. The saved colors never change: this only picks a lighter or darker shade of the
// same hue when a color is too faint on the page background.
const THEME_CONTRAST = { light: { bg: '#fffcf2', min: 4.5 }, dark: { bg: '#121212', min: 6 } };
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function readableShade(hex, theme) {
  const { bg } = THEME_CONTRAST[theme], back = luminance(bg);
  let min = THEME_CONTRAST[theme].min;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255);
  const max = Math.max(r, g, b), low = Math.min(r, g, b), d = max - low;
  let l = (max + low) / 2;
  let sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (theme === 'dark' && sat > 0.6) sat = 1;
  const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  if (theme === 'dark' && hue > 0.2 && hue < 0.8) min = 9;
  if (theme === 'light' && (sat < 0.2 || (hue > 0.2 && hue < 0.8))) min = 4.1; // gray stays softer than the text, orange stays apart from the red
  if (theme === 'light' && sat >= 0.2 && (hue > 5.8 || hue < 0.05) && l > 0.55) min = 3.6; // the lighter red stays apart from the red (it is drawn thick)
  if (theme === 'dark' && sat >= 0.2 && (hue > 5.8 || hue < 0.05) && l > 0.55) min = 9.5;
  for (let c = hex; ; l += theme === 'dark' ? 0.01 : -0.01) {
    if (c !== hex || l < 0 || l > 1) {
      const a = sat * Math.min(l, 1 - l), f = n => { const k = (n + hue * 2) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
      c = '#' + f(0) + f(8) + f(4);
    }
    const x = luminance(c);
    if ((Math.max(x, back) + 0.05) / (Math.min(x, back) + 0.05) >= min || l <= 0 || l >= 1) return c;
    if (c === hex) c = '';
  }
}
function colorVar(color) {
  return /^#[0-9a-f]{6}$/i.test(color) ? `var(--c${color.slice(1).toLowerCase()}, ${color})` : color;
}
// The mushaf font has one weight. A real bold would change the letters' widths and break their joins, so "bold" is an outline in the same color.
function styleOf(color, bold) { return `color: ${colorVar(color)};${bold ? ' -webkit-text-stroke: 0.035em currentColor;' : ''}`; }

function renderVerse(text, surahNum, verseNum) {
  const styles = new Map();
  detect(text, surahNum || 1, verseNum || 1).forEach(a => {
    const r = tajweedRules.find(x => x.id === a.cls);
    if (r) styles.set(a.s, styleOf(r.color, r.bold));
  });
  const overrides = new Map(letterOverrides.filter(o => o.surah === surahNum && o.verse === verseNum).map(o => [o.charIndex, o]));
  let out = '', open = '', pos = 0;
  const units = readUnits(text);
  const close = () => { if (open) out += '</span>'; open = ''; };
  units.forEach((u, k) => {
    if (u.i > pos) { close(); out += text.slice(pos, u.i); }
    const o = overrides.get(k), style = o ? styleOf(o.color, o.bold) : styles.get(u.i) || '', unit = text.slice(u.i, u.e);
    if (devMode) out += `<span class="letter-unit" style="${style}cursor: pointer;" data-letter-index="${k}" data-surah="${surahNum}" data-verse="${verseNum}" data-letter="${u.c}">${unit}</span>`;
    else {
      if (style !== open) { close(); if (style) out += `<span style="${style}">`; open = style; }
      out += unit;
    }
    pos = u.e;
  });
  close();
  return out + text.slice(pos);
}

// ===== 6. SAVED SETTINGS (this browser only) =====
// tajweed-config.json in the app's folder holds the starting colors. Changes made in Dev Mode are kept in the browser and win over the file.
const CONFIG_KEY = 'hafs_tajweed_config';
function getConfig() { return { rules: tajweedRules, sets: tajweedSets, overrides: letterOverrides }; }
function applyConfig(config) {
  if (!config) return;
  if (Array.isArray(config.rules)) {
    tajweedRules = copy(DEFAULT_RULES).map(d => { const r = config.rules.find(x => x && x.id === d.id); return r ? { ...d, ...r, patterns: { ...d.patterns, ...r.patterns } } : d; })
      .concat(config.rules.filter(r => r && /^tj-custom-\d+$/.test(r.id)));
  }
  if (config.sets) tajweedSets = { ...DEFAULT_SETS, ...config.sets };
  if (Array.isArray(config.overrides)) letterOverrides = config.overrides;
}
function saveConfig() { try { localStorage.setItem(CONFIG_KEY, JSON.stringify(getConfig())); } catch (e) { console.warn('Settings not saved', e); } }
function savedConfig() { try { return JSON.parse(localStorage.getItem(CONFIG_KEY)); } catch (e) { return null; } }
let fileConfig = null;
function setFileConfig(config) { fileConfig = config; if (!savedConfig()) applyConfig(config); }
function resetConfig() { // back to the app's own colors and rules
  try { localStorage.removeItem(CONFIG_KEY); } catch (e) {}
  tajweedRules = copy(DEFAULT_RULES); tajweedSets = copy(DEFAULT_SETS); letterOverrides = [];
  applyConfig(fileConfig);
}

function getRules() { return tajweedRules; }
function getSets() { return tajweedSets; }
function getOverrides() { return letterOverrides; }
function setDevMode(on) { devMode = on; }
function isDevMode() { return devMode; }
function updateRule(id, changes) { const r = tajweedRules.find(x => x.id === id); if (r) { Object.assign(r, changes); saveConfig(); } }
function updateRulePattern(id, pattern, on) { const r = tajweedRules.find(x => x.id === id); if (r) { r.patterns = { ...r.patterns, [pattern]: on }; saveConfig(); } }
function updateSet(key, value) { tajweedSets[key] = value; saveConfig(); }
function addNewRule(name, nameAr, color, letters) { tajweedRules.push({ id: 'tj-custom-' + Date.now(), name, nameAr: nameAr || name, color, bold: false, letters }); saveConfig(); }
function deleteRule(id) { tajweedRules = tajweedRules.filter(r => r.id !== id || !id.startsWith('tj-custom-')); saveConfig(); }
function setLetterOverride(surah, verse, charIndex, letter, color, bold) { removeLetterOverride(surah, verse, charIndex); letterOverrides.push({ surah, verse, charIndex, letter, color, bold }); saveConfig(); }
function removeLetterOverride(surah, verse, charIndex) { letterOverrides = letterOverrides.filter(o => !(o.surah === surah && o.verse === verse && o.charIndex === charIndex)); saveConfig(); }
function clearAllOverrides() { letterOverrides = []; saveConfig(); }

function injectDynamicCSS() {
  let el = document.getElementById('tajweed-dynamic-styles');
  if (!el) { el = document.createElement('style'); el.id = 'tajweed-dynamic-styles'; document.head.appendChild(el); }
  const colors = [...new Set([...tajweedRules, ...letterOverrides].map(x => x.color).filter(c => /^#[0-9a-f]{6}$/i.test(c)).map(c => c.toLowerCase()))];
  const shades = theme => colors.map(c => `--c${c.slice(1)}: ${readableShade(c, theme)};`).join(' ');
  el.textContent = `:root { ${shades('light')} }\nbody.dark { ${shades('dark')} }\n`;
}

applyConfig(savedConfig());
