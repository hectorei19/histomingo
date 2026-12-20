/* Histomingo: Time-Traveler Mingo, the ChronoPass, shared header, result card and the list of games.
   Every page loads it in its <head> (before its own scripts) from ../brand/mingo.js.
   Everything lives in window.Histomingo (and alias window.Geomingo). */
window.EU = (n, d) => Number(n || 0).toLocaleString('de-DE', d == null ? { maximumFractionDigits: 3 } : { minimumFractionDigits: d, maximumFractionDigits: d });
window.EUT = s => String(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1\u0001').replace(/(\d)\.(?=\d)/g, '$1,').replace(/\u0001/g, '.');

(function () {
  'use strict';
  let FRESH = false; try { FRESH = !localStorage.length; } catch (e) {}
  const SRC = document.currentScript && document.currentScript.src || location.href;
  const IS_FILE = location.protocol === 'file:';
  const fileURL = u => IS_FILE ? u.replace(/\/([?#]|$)/, '/index.html$1') : u;
  const ROOT = new URL('../', SRC).href;
  const HOME = fileURL(ROOT);
  const HOME_PATH = (() => { try { return new URL(ROOT).pathname.replace(/\/+$/, ''); } catch (e) { return ''; } })();
  const REL_PATH = location.pathname.startsWith(HOME_PATH) ? location.pathname.slice(HOME_PATH.length) : location.pathname;
  const _seg = (REL_PATH.split('/').filter(Boolean)[0] || 'home').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20);
  const PAGE = !_seg || _seg === 'indexhtml' ? 'home' : _seg;

  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  };
  const json = k => { try { return JSON.parse(store.get(k) || 'null'); } catch (e) { return null; } };
  const fmt = n => EU(Math.round(Number(n || 0)));

  /* ---------- the 9 games of Histomingo (each one a trip through time) ---------- */
  const GAMES = [
    { id: 'figures', first: '2026-12-05', arch: 'hf-arch', name: 'Figures', path: 'figures/', gate: '1', hint: 'Fill the grid with historical figures' },
    { id: 'events', first: '2026-12-05', arch: 'he-arch', name: 'Events', path: 'events/', gate: '2', hint: 'Fill the grid with turning points' },
    { id: 'connections', first: '2026-12-05', arch: 'hcx-arch', name: 'Connections', path: 'connections/', gate: '3', hint: 'Find 4 hidden historical groups' },
    { id: 'top10', first: '2026-12-05', arch: 'ht10-arch', name: 'Top 10', path: 'top10/', gate: '4', hint: 'Name the top 10 in history' },
    { id: 'monuments', first: '2026-12-05', arch: 'hmw-arch', name: 'Monuments', path: 'monuments/', gate: '5', hint: 'Match each monument to its photo' },
    { id: 'customs', first: '2026-12-05', arch: 'hcu-arch', name: 'Time Desk', path: 'customs/', gate: '6', hint: 'Guess the historical figure from clues' },
    { id: 'chronicle', first: '2026-12-05', arch: 'hch-arch', name: 'Chronicle', path: 'chronicle/', gate: '7', hint: 'Guess the event from its era dial' },
    { id: 'impostor', first: '2026-12-05', arch: 'him-arch', name: 'Impostor', path: 'impostor/', gate: '8', hint: 'Spot the historical lie' },
    { id: 'compass', first: '2026-12-05', arch: 'htc-arch', name: 'Time Compass', path: 'compass/', gate: '9', hint: 'Triangulate the event by years' },
    { id: 'portraits', first: '2026-12-05', arch: 'hpo-arch', name: 'Portraits', path: 'portraits/', gate: '10', hint: 'Match each name to its portrait' },
    { id: 'timeline', first: '2026-12-05', arch: 'htl-arch', name: 'Timeline', path: 'timeline/', gate: '11', hint: 'Put 7 moments of history in order' },
    { id: 'quiz', first: '2026-12-05', arch: 'hqz-arch', name: 'Events Quiz', path: 'quiz/', gate: '12', hint: '5 events, 3 questions each' }
  ];
  const ARCH_FROM = '2026-12-05';
  const archNo = n => typeof n === 'string' && !/^\d+$/.test(n) ? n : '#' + n;
  GAMES.forEach(g => { g.href = fileURL(ROOT + g.path); });
  const live = () => GAMES.filter(g => !g.soon);
  const game = id => GAMES.find(g => g.id === id);

  /* ---------- Madrid calendar day (midnight CET reset) ---------- */
  function madridParts(t) {
    const o = {};
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(t).forEach(p => { o[p.type] = p.value; });
    return o;
  }
  function dayKey(t) { const p = madridParts(t == null ? Date.now() : t); return p.year + '-' + p.month + '-' + p.day; }
  const dayStarts = {};
  function dayStart(d) {
    if (dayStarts[d] == null) {
      const u = Date.parse(d + 'T00:00:00Z');
      dayStarts[d] = dayKey(u - 72e5) === d ? u - 72e5 : dayKey(u - 36e5) === d ? u - 36e5 : u;
    }
    return dayStarts[d];
  }
  function fairRows(rows, d) {
    if (!rows || typeof rows !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return rows;
    const from = dayStart(d) - 6e5, out = {};
    for (const id in rows) {
      const r = rows[id], t = r && typeof r === 'object' ? +r.t || 0 : 0;
      if (t && t < from) continue;
      out[id] = r;
    }
    return out;
  }
  function msToMidnight() {
    const p = madridParts(Date.now());
    return (24 * 3600 - (+p.hour * 3600 + +p.minute * 60 + +p.second)) * 1000;
  }
  const dateText = (k, o) => new Date(k + 'T12:00Z').toLocaleDateString('en-GB', Object.assign({ timeZone: 'UTC' }, o || { day: 'numeric', month: 'short', year: 'numeric' })).replace(',', '');

  /* ---------- scoring formulas (100 yrs max + 20 perfect + 50 Grand Tour) ---------- */
  const KM_FROM = '2026-12-05', KMSQ_FROM = '2026-12-05', IMP3_FROM = '2026-12-05', IMP5_FROM = '2026-12-05', CL3_FROM = '2026-12-05';
  const newKm = () => true, imp3 = () => true, impNew = () => true, imp5 = () => true, cl3 = () => true, clNew = () => true;
  const CL3 = [20, 15, 10, 5, 3], IMP3 = [20, 15, 10, 5, 3];
  const clFlag = q => q.st !== 'right' ? 0 : q.x3 ? CL3[q.k - 1] || 0 : 6 - q.k;
  const impRound = q => q.st !== 'right' ? 0 : q.x5 ? [20, 15, 10, 5, 3][q.k - 1] || 0 : q.x3 ? IMP3[q.k - 1] || 0 : 6 - q.k;
  const cxPts = (f, m, h) => {
    f = Math.max(0, Math.min(4, +f || 0)); m = +m || 0; h = +h || 0;
    const k = Math.max(10 * f, 25 * f - 10 * m - 10 * h);
    return Math.max(0, k) + (f >= 4 && !m && !h ? 20 : 0);
  };
  const pf = (all, m) => all && !(+m) ? 20 : 0;
  const pts = f => { f = Math.max(0, Math.min(1, +f || 0)); return Math.round(f * 100) + (f >= 1 ? 20 : 0); };
  const clPts = (r, p, n) => { r = +r || 0; p = +p || 0; n = +n || 0; if (!n) return 0; const f = Math.max(0, Math.min(1, (.75 * r + .05 * p) / n)); return Math.round(f * 100) + (r >= n ? 20 : 0); };
  const KM = {
    grid: (s, c, n, w) => { n = (+n || 4) * (+n || 4); return Math.min(100, Math.round(+s || 0)) + pf((+c || 0) >= n, w); },
    top10: (f, m) => { f = Math.min(+f || 0, 10); return 10 * f + pf(f >= 10, m); },
    sil: (r, m) => { r = Math.min(+r || 0, 9); return 10 * r + (r >= 9 ? 10 : 0) + pf(r >= 9, m); },
    clue: (r, p, n) => { r = +r || 0; p = +p || 0; n = +n || 5; return Math.round((15 * r + p) * 5 / n) + (p >= 5 * n ? 20 : 0); },
    imp: (r, p) => { p = +p || 0; return p + (p >= 100 ? 20 : 0); },
    cl3: (r, p) => { p = +p || 0; return p + (p >= 100 ? 20 : 0); }
  };

  /* ---------- today's result per game ---------- */
  const BOARD9 = { monuments: 'hmw', portraits: 'hpo' };
  const SIMPLE = { timeline: 'htl', quiz: 'hqz' };  // one-page games (shared/simple.js): the years are saved with the result  // the 3x3 photo-board games and their storage prefix
  function result(id, k) {
    k = k || dayKey();
    if (id === 'figures' || id === 'events') {
      const p = id === 'figures' ? 'hf' : 'he', h = json(p + '-hist') || {}, e = h[k];
      if (e && e.f !== 0) return { done: true, label: fmt(e.s) };
      const d = json(p + '-daily');
      if (d && d.date === k && d.S && d.S.over) return { done: true, label: fmt(d.S.players && d.S.players[0] ? d.S.players[0].score : 0) };
      return { done: false };
    }
    if (id === 'connections') {
      const d = json('hcx-daily'); if (!(d && d.date === k && d.over)) return { done: false };
      const s = d.S || {}; return { done: true, label: s.won ? 'Solved' : ((s.found || []).length + '/4') };
    }
    if (id === 'top10') {
      const d = json('ht10-daily'); if (!(d && d.date === k && d.over)) return { done: false };
      return { done: true, label: ((d.S && d.S.found || []).length) + '/10' };
    }
    if (id === 'monuments' || id === 'portraits') {
      const P = BOARD9[id], d = json(P + '-daily'); if (!(d && d.date === k && d.over)) return { done: false };
      const day = (json(P + '-hist') || {})[k] || {}, v = Object.values(day).filter(x => typeof x === 'number');
      return { done: true, label: v.length ? Math.max(...v) + '/9' : 'Done' };
    }
    if (SIMPLE[id]) {
      const d = json(SIMPLE[id] + '-daily'); if (!(d && d.date === k && d.S && d.S.over)) return { done: false };
      return { done: true, label: d.S.label || 'Done' };
    }
    if (id === 'customs') {
      const d = json('hcu-daily'); if (!(d && d.date === k && d.over && d.S)) return { done: false };
      return { done: true, label: (d.S.qs || []).reduce((n, q) => n + clFlag(q), 0) + '/100' };
    }
    if (id === 'chronicle') {
      const d = json('hch-daily'); if (!(d && d.date === k && d.over && d.S)) return { done: false };
      return { done: true, label: (d.S.qs || []).reduce((n, q) => n + clFlag(q), 0) + '/100' };
    }
    if (id === 'impostor') {
      const d = json('him-daily'); if (!(d && d.date === k && d.over && d.S && Array.isArray(d.S.qs))) return { done: false };
      return { done: true, label: d.S.qs.reduce((n, q) => n + impRound(q), 0) + '/100' };
    }
    if (id === 'compass') {
      const d = json('htc-daily'); if (!(d && d.date === k && d.over && d.S && Array.isArray(d.S.qs))) return { done: false };
      return { done: true, label: d.S.qs.reduce((n, q) => n + (q.st === 'right' ? +q.p || 0 : 0), 0) + '/100' };
    }
    return { done: false };
  }
  const playedToday = id => result(id).done;

  const HIST = {
    figures: 'hf-hist', events: 'he-hist', connections: 'hcx-hist', top10: 'ht10-hist',
    monuments: 'hmw-hist', customs: 'hcu-hist', chronicle: 'hch-hist', impostor: 'him-hist', compass: 'htc-hist', portraits: 'hpo-hist',
    timeline: 'htl-hist', quiz: 'hqz-hist'
  };
  function tried(id, d) {
    if (!d) return true;
    const e = (json(HIST[id]) || {})[d]; if (!e || typeof e !== 'object') return true;
    if (id === 'figures' || id === 'events') return !!(+e.c || +e.w);
    if (id === 'connections') return !!(+e.f || +e.m || e.w);
    if (id === 'top10') return !!(+e.f || e.l != null && +e.l < 5);
    if (id === 'monuments' || id === 'portraits') {
      const m = (json(BOARD9[id] + '-miss') || {})[d] || {};
      return Object.keys(e).some(k => typeof e[k] === 'number' && (e[k] > 0 || +m[k] > 0));
    }
    return !!(+e.r || +e.m || +e.p);
  }
  function nextGame(cur) {
    const L = live(), i = L.findIndex(g => g.id === cur);
    for (let s = 1; s <= L.length; s++) { const g = L[(i + s) % L.length]; if (g.id !== cur && !playedToday(g.id)) return g; }
    return null;
  }

  /* ---------- streak ---------- */
  function days() {
    let d = json('hm-days');
    if (!Array.isArray(d)) d = [];
    const k = dayKey();
    if (!d.includes(k) && GAMES.some(g => playedToday(g.id) && tried(g.id, k))) d.push(k);
    d = [...new Set(d)].filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort().slice(-400);
    store.set('hm-days', JSON.stringify(d));
    return d;
  }
  const dnum = k => Math.floor(Date.parse(k + 'T12:00Z') / 864e5), wnum = x => Math.floor((x + 3) / 7);
  function streakInfo() {
    const set = new Set(days().map(dnum)), t = dnum(dayKey()), used = new Set(), rest = new Set();
    const all = [...set].sort((a, b) => a - b); let now = 0, best = 0;
    if (all.length) for (let x = all[0]; x <= t; x++) {
      if (set.has(x)) now++;
      else if (x === t) {}
      else if (now > 0 && !used.has(wnum(x))) { used.add(wnum(x)); rest.add(x); }
      else now = 0;
      best = Math.max(best, now);
    }
    return { now, best, rest, restLeft: !used.has(wnum(t)) };
  }
  const streak = () => streakInfo().now;

  /* ---------- ChronoPass & Historical Chronicle Almanac ---------- */
  function pass() {
    let p = json('hm-pass');
    if (!p || typeof p.n !== 'number') { p = { n: 0, since: dayKey(), list: [], atlas: {} }; store.set('hm-pass', JSON.stringify(p)); }
    if (!Array.isArray(p.list)) p.list = [];
    return p;
  }
  const hsh = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };
  const INK = ['var(--green)', 'var(--blue)', 'var(--violet)', 'var(--coral-text)'];
  const stampHooks = [];

  /* Compact Almanac of 60 iconic historical milestones (10 per era) so ChronoPass works on every page */
  const ATLAS = {};
  (
    'KHUFU|Khufu|ANC|Old Kingdom;HAMMURABI|Hammurabi|ANC|Babylon;HATSHEPSUT|Hatshepsut|ANC|New Kingdom;TUTANKHAMUN|Tutankhamun|ANC|Egypt;RAMESSES2|Ramesses II|ANC|Egypt;CYRUS|Cyrus the Great|ANC|Persia;CONFUCIUS|Confucius|ANC|China;BUDDHA|Siddhartha Gautama|ANC|India;SUN_TZU|Sun Tzu|ANC|China;PYRAMID_GIZA|Great Pyramid Built|ANC|2560 BCE;' +
    'PERICLES|Pericles|CLA|Athens;SOCRATES|Socrates|CLA|Athens;PLATO|Plato|CLA|Athens;ARISTOTLE|Aristotle|CLA|Greece;ALEXANDER|Alexander the Great|CLA|Macedon;ASHOKA|Ashoka the Great|CLA|Maurya;QIN_SHI_HUANG|Qin Shi Huang|CLA|Qin China;HANNIBAL|Hannibal Barca|CLA|Carthage;CAESAR|Julius Caesar|CLA|Rome;CLEOPATRA|Cleopatra|CLA|Egypt;AUGUSTUS|Augustus|CLA|Rome;CONSTANTINE|Constantine the Great|CLA|Rome;' +
    'JUSTINIAN|Justinian I|MED|Byzantium;CHARLEMAGNE|Charlemagne|MED|Franks;AL_KHWARIZMI|Al-Khwarizmi|MED|Baghdad;MURASAKI|Murasaki Shikibu|MED|Japan;IBN_SINA|Ibn Sina|MED|Persia;WILLIAM_CONQ|William the Conqueror|MED|Normandy;SALADIN|Saladin|MED|Ayyubid;GENGHIS|Genghis Khan|MED|Mongolia;MANSA_MUSA|Mansa Musa|MED|Mali;MARCO_POLO|Marco Polo|MED|Venice;DANTE|Dante Alighieri|MED|Florence;ZHENG_HE|Zheng He|MED|Ming China;GUTENBERG|Johannes Gutenberg|MED|Mainz;JOAN_OF_ARC|Joan of Arc|MED|France;' +
    'COLUMBUS|Christopher Columbus|EAR|1492;DA_VINCI|Leonardo da Vinci|EAR|Florence;COPERNICUS|Nicolaus Copernicus|EAR|Poland;MICHELANGELO|Michelangelo|EAR|Florence;MAGELLAN|Ferdinand Magellan|EAR|1519;LUTHER|Martin Luther|EAR|Wittenberg;SULEIMAN|Suleiman the Magnificent|EAR|Ottoman;ELIZABETH1|Elizabeth I|EAR|England;AKBAR|Akbar the Great|EAR|Mughal;SHAKESPEARE|William Shakespeare|EAR|England;GALILEO|Galileo Galilei|EAR|Italy;LOUIS14|Louis XIV|EAR|France;NEWTON|Isaac Newton|EAR|England;WASHINGTON|George Washington|EAR|USA;MOZART|W. A. Mozart|EAR|Vienna;' +
    'NAPOLEON|Napoleon Bonaparte|MOD|France;BEETHOVEN|Ludwig van Beethoven|MOD|Vienna;BOLIVAR|Simón Bolívar|MOD|South America;LINCOLN|Abraham Lincoln|MOD|USA;DARWIN|Charles Darwin|MOD|Britain;VICTORIA|Queen Victoria|MOD|Britain;PASTEUR|Louis Pasteur|MOD|France;TESLA|Nikola Tesla|MOD|Electricity;CURIE|Marie Curie|MOD|Paris;EINSTEIN|Albert Einstein|MOD|Relativity;GANDHI|Mahatma Gandhi|MOD|India;CHURCHILL|Winston Churchill|MOD|Britain;TURING|Alan Turing|MOD|Bletchley;' +
    'MAO|Mao Zedong|CON|China;PARKS|Rosa Parks|CON|Montgomery;MANDELA|Nelson Mandela|CON|South Africa;ELIZABETH2|Elizabeth II|CON|Britain;MLK|Martin Luther King Jr.|CON|USA;ARMSTRONG|Neil Armstrong|CON|Apollo 11;GAGARIN|Yuri Gagarin|CON|Vostok 1;GORBACHEV|Mikhail Gorbachev|CON|USSR;HAWKING|Stephen Hawking|CON|Cambridge;MOON_LANDING|Apollo 11 Moon Landing|CON|1969;BERLIN_WALL|Fall of the Berlin Wall|CON|1989'
  ).split(';').forEach(r => { const [c, n, re, k] = r.split('|'); ATLAS[c] = { n, r: re, m: 15, k }; });

  const GBIT = { figures: 1, events: 2, monuments: 4, top10: 8, customs: 16, chronicle: 32, impostor: 64, compass: 128, portraits: 256 };
  const ABIT = g => GBIT[g] || 0;
  const EXPERT = 5, KNOWN = 3;
  const bits = m => { let n = 0; for (let b = 1; b <= 256; b <<= 1) if (m & b) n++; return n; };

  function stamp(g, t, s, code) {
    const p = pass(), x = { g, t: String(t), s: s ? String(s) : '', d: dayKey() };
    if (mode()) x.p = 1;
    else if (code && ABIT(g) && ATLAS[code]) { x.c = code; const a = atlas(p); a[code] = (a[code] || 0) | ABIT(g); }
    p.n++; p.list.push(x); p.list = p.list.slice(-240);
    store.set('hm-pass', JSON.stringify(p));
    refreshPass();
    stampHooks.forEach(f => { try { f(x); } catch (e) {} });
    return p.n;
  }
  function atlasFromList(list) {
    const a = {}, by = {};
    for (const c in ATLAS) by[ATLAS[c].n.toLowerCase()] = c;
    (list || []).forEach(x => {
      const b = ABIT(x.g); if (!b || x.p) return;
      const c = x.c && ATLAS[x.c] ? x.c : by[String(x.t || '').toLowerCase()];
      if (c) a[c] = (a[c] || 0) | b;
    });
    return a;
  }
  function atlas(p) {
    p = p || pass();
    if (!p.atlas || typeof p.atlas !== 'object') { p.atlas = atlasFromList(p.list); store.set('hm-pass', JSON.stringify(p)); }
    return p.atlas;
  }
  function country(code, a) {
    const h = (a || atlas())[code] || 0, n = bits(h), step = Math.min(n, EXPERT);
    return { have: h, n, seen: n > 0, step, of: EXPERT, known: step >= KNOWN, mine: step >= EXPERT };
  }
  function missing(h) { const k = Math.max(0, EXPERT - bits(h)); return k + ' more game' + (k === 1 ? '' : 's'); }
  const countriesMine = a => { a = a || atlas(); return Object.keys(ATLAS).filter(c => country(c, a).mine).length; };
  const countriesSeen = a => { a = a || atlas(); return Object.keys(ATLAS).filter(c => country(c, a).seen).length; };
  const countriesKnown = a => { a = a || atlas(); return Object.keys(ATLAS).filter(c => { const x = country(c, a); return x.known && !x.mine; }).length; };
  const stateOf = x => x.mine ? 'mastered' : x.known ? 'studied' : 'logged';

  /* ---------- Time-traveler levels & daily years ---------- */
  const LEVELS = [['Observer', 0], ['Chronicler', 2000], ['Archivist', 7500], ['Timewalker', 20000], ['Historian', 50000], ['Sage', 100000], ['Immortal', 250000]];
  const ALL5 = 50, ALLN = GAMES.filter(g => !g.soon).length, ALLW = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][ALLN] || String(ALLN);

  function ledger() {
    const L = {}, add = (d, id, mi) => { if (/^\d{4}-\d{2}-\d{2}$/.test(d)) (L[d] = L[d] || {})[id] = mi; };
    [['hf-hist', 'figures'], ['he-hist', 'events']].forEach(([k, id]) => {
      const h = json(k) || {};
      for (const d in h) { const e = h[d]; if (e && e.f !== 0) add(d, id, KM.grid(e.s, e.c, +e.n || 4, e.w, d)); }
    });
    const cx = json('hcx-hist') || {}; for (const d in cx) if (cx[d]) add(d, 'connections', cxPts(cx[d].f != null ? cx[d].f : cx[d].w ? 4 : 0, cx[d].m, cx[d].h, d));
    const t = json('ht10-hist') || {}; for (const d in t) if (t[d]) add(d, 'top10', KM.top10(t[d].f, t[d].l != null ? 5 - t[d].l : null));
    for (const id in BOARD9) {
      const s = json(BOARD9[id] + '-hist') || {}, sm = json(BOARD9[id] + '-miss') || {};
      for (const d in s) {
        const day = s[d] || {}, k = Object.keys(day).filter(x => typeof day[x] === 'number');
        if (!k.length) continue;
        add(d, id, Math.max(...k.map(x => KM.sil(day[x], (sm[d] || {})[x]))));
      }
    }
    const u = json('hcu-hist') || {}; for (const d in u) if (u[d]) add(d, 'customs', KM.cl3(u[d].r, u[d].p));
    const ch = json('hch-hist') || {}; for (const d in ch) if (ch[d]) add(d, 'chronicle', KM.cl3(ch[d].r, ch[d].p));
    const im = json('him-hist') || {}; for (const d in im) if (im[d]) add(d, 'impostor', KM.imp(im[d].r, im[d].p));
    const cm = json('htc-hist') || {}; for (const d in cm) if (cm[d]) add(d, 'compass', KM.cl3(cm[d].r, cm[d].p));
    for (const id in SIMPLE) { const h = json(SIMPLE[id] + '-hist') || {}; for (const d in h) if (h[d]) add(d, id, Math.max(0, Math.round(+h[d].p || 0))); }

    GAMES.forEach(g => {
      const f = ARL[g.id], a = f && g.arch && json(g.arch);
      if (!a || typeof a !== 'object') return;
      for (const d in a) { const S = a[d]; if (!archDone(S) || (L[d] && L[d][g.id] != null)) continue; add(d, g.id, rowKm(g.id, f[1](S), d)); }
    });
    return L;
  }
  const archDone = S => !!S && typeof S === 'object' && !!S.over;
  const gridRow = S => { const p = (S.players || [])[0] || {}; return { s: +p.score || 0, c: +p.cells || 0, n: +S.n || 4, w: S.lives != null ? Math.max(0, 5 - S.lives) : (+S.wrong || 0) }; };
  const qsOf = S => Array.isArray(S.qs) ? S.qs : [], rightN = S => qsOf(S).filter(q => q.st === 'right').length, triesN = S => qsOf(S).reduce((n, q) => n + (q.tries || []).length, 0);
  const x3Of = S => qsOf(S).some(q => q.x3) ? 1 : 0;
  const clRow = S => ({ x3: x3Of(S), s: qsOf(S).reduce((n, q) => n + clFlag(q), 0), r: rightN(S), m: triesN(S) });
  const ARL = {
    figures: [() => 'lb/figures', gridRow],
    events: [() => 'lb/events', gridRow],
    connections: [() => 'lb/connections', S => ({ s: (S.found || []).length, m: (+S.mistakes || 0) + (+S.hc || 0) })],
    top10: [() => 'lb/top10', S => ({ s: (S.found || []).length, m: (S.wrong || []).length })],
    monuments: [S => 'lb/mon-' + (S.diff || 'normal'), S => ({ s: rightN(S), m: triesN(S) })],
    portraits: [S => 'lb/por-' + (S.diff || 'normal'), S => ({ s: rightN(S), m: triesN(S) })],
    timeline: [() => 'lb/timeline', S => ({ p: +S.yrs || 0 })],
    quiz: [() => 'lb/quiz', S => ({ p: +S.yrs || 0 })],
    customs: [() => 'lb/customs', clRow],
    chronicle: [() => 'lb/chronicle', clRow],
    impostor: [() => 'lb/impostor', S => ({ x3: x3Of(S), s: qsOf(S).reduce((n, q) => n + impRound(q), 0), r: rightN(S), m: qsOf(S).filter(q => q.st === 'wrong' && q.pick).length })],
    compass: [() => 'lb/compass', S => ({ x3: x3Of(S), s: qsOf(S).reduce((n, q) => n + (q.st === 'right' ? +q.p || 0 : 0), 0), r: rightN(S), m: triesN(S) })]
  };
  function rowKm(id, r, d) {
    if (id === 'figures' || id === 'events') return KM.grid(r.s, r.c, +r.n || 4, r.w, d);
    if (id === 'connections') return cxPts(r.s, r.m, r.h, d);
    if (id === 'top10') return KM.top10(r.s, r.m);
    if (id === 'monuments' || id === 'portraits') return KM.sil(r.s, r.m);
    if (SIMPLE[id]) return Math.max(0, Math.round(+r.p || 0));
    if (id === 'impostor') return KM.imp(r.r, r.s, d, r.x3);
    return KM.cl3(r.r, r.s, d, r.x3, 5);
  }
  const dayTotal = day => { const v = Object.values(day || {}); return v.reduce((a, b) => a + b, 0) + (v.length >= ALLN ? ALL5 : 0); };
  function level(km) {
    let i = 0; LEVELS.forEach((l, k) => { if (km >= l[1]) i = k; }); const next = LEVELS[i + 1];
    return { i, name: LEVELS[i][0], next, pct: next ? Math.round((km - LEVELS[i][1]) / (next[1] - LEVELS[i][1]) * 100) : 100 };
  }
  function geo() {
    const L = ledger(), k = dayKey(); let km = 0, games = 0;
    for (const d in L) { km += dayTotal(L[d]); games += Object.keys(L[d]).length; }
    return { L, km, miles: km, games, today: L[k] || {}, todayKm: dayTotal(L[k]), todayMiles: dayTotal(L[k]), streak: streak() };
  }

  /* ---------- clock ---------- */
  const clockAll = () => { const T = json('hm-times'); return T && typeof T === 'object' ? T : {}; };
  function clockStart(g, d) {
    d = d || dayKey(); if (d !== dayKey()) return;
    const T = clockAll(), x = T[d] = T[d] || {}; if (x[g]) return; x[g] = { a: Date.now() };
    const ks = Object.keys(T).sort(); while (ks.length > 400) delete T[ks.shift()];
    store.set('hm-times', JSON.stringify(T));
  }
  function clockStop(g, d, f) {
    const T = clockAll(), x = T[d] && T[d][g]; if (!x || x.b) return;
    x.b = Date.now(); x.f = Math.max(0, Math.min(1, +f || 0));
    store.set('hm-times', JSON.stringify(T));
  }
  function clockSecs(g, d) {
    const x = (clockAll()[d] || {})[g];
    return x && x.b && x.b >= x.a ? Math.max(1, Math.round((x.b - x.a) / 1000)) : null;
  }
  const clock = { start: clockStart, stop: clockStop, secs: clockSecs };
  const mmss = ms => { const t = Math.max(0, Math.ceil((ms || 0) / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const secText = s => s < 60 ? s + '″' : Math.floor(s / 60) + '′' + String(s % 60).padStart(2, '0') + '″';

  /* ---------- ChronoPass badges (visas / seals) ---------- */
  const TIERS = [['Bronze', 1, '#C98B5A'], ['Silver', 7, '#B9C2CF'], ['Gold', 30, '#D4AD4B'], ['Platinum', 100, '#9FE3E0']];
  function gameVisas(L) {
    L = L || ledger();
    return live().map(g => {
      const n = Object.keys(L).filter(d => L[d][g.id] != null && tried(g.id, d)).length;
      let t = -1; TIERS.forEach((x, k) => { if (n >= x[1]) t = k; }); const next = TIERS[t + 1];
      const pf = Object.values(L).filter(d => d[g.id] >= 120).length;
      return { g, n, t, tier: t >= 0 ? TIERS[t] : null, next, pr: next ? Math.min(1, n / next[1]) : 1, left: next ? next[1] - n : 0, pf };
    });
  }
  function playedDays() {
    const s = new Set(days());
    Object.keys(HIST).forEach(id => {
      const h = json(HIST[id]) || {};
      Object.keys(h).forEach(x => { if (h[x] && h[x].f !== 0 && /^\d{4}-\d{2}-\d{2}$/.test(x) && tried(id, x)) s.add(x); });
    });
    return [...s];
  }
  const LAUNCH = '2027-02-01', LAUNCH_TXT = '1 February 2027', LAUNCH_WEEK = ['01', '02', '03', '04', '05', '06', '07'].map(x => '2027-02-' + x);
  function openGames() { return live().filter(g => { const h = json(HIST[g.id]) || {}; return h[LAUNCH] && h[LAUNCH].f !== 0 && tried(g.id, LAUNCH); }).length; }
  function betaGames() { return live().filter(g => { const h = json(HIST[g.id]) || {}; return Object.keys(h).filter(d => d < LAUNCH && h[d] && h[d].f !== 0 && tried(g.id, d)).length >= 3; }).length; }

  function specialVisas(L, S) {
    L = L || ledger(); S = S || streakInfo();
    const dd = playedDays(), beta = betaGames(), open = openGames(), H = k => json(k) || {}, a = atlas();
    const up = (n, of) => [n >= of, Math.min(1, n / of), fmt(Math.min(n, of)) + ' / ' + fmt(of)];
    const full = Object.values(L).filter(d => Object.keys(d).length >= ALLN);
    const perfect = full.some(d => Object.values(d).every(v => v >= 120));
    const seen = Object.keys(ATLAS).filter(c => country(c, a).seen), eras = new Set(seen.map(c => ATLAS[c].r)).size;
    const fa = json('hm-feats'), ac = json('hm-acct'), F = fa && ac && ac.u && fa.u === ac.u && fa.r ? fa.r : {};
    let gold = 0; for (const g in F) for (const d in F[g]) { const e = F[g][d]; if (Array.isArray(e) && e[1] >= 2 && e[0] === 1) gold++; }
    const fr = ['hcx', 'ht10', 'hmw', 'hpo', 'hcu', 'hch', 'him', 'htc'].some(k => (+H(k + '-friends').n || 0) > 0) ||
      ['hf-games', 'he-games'].some(k => { const g = json(k); return Array.isArray(g) && g.some(x => x && x.m === 'f'); });
    return [
      ['#D4AD4B', ALLN + '/' + ALLN, 'Grand tour', 'All ' + ALLW + ' dailies in one day', full.length > 0, null, ''],
      ['#F07884', '7', 'Week in time', '7 days in a row', ...up(S.best, 7)],
      ['#F07884', '30', 'Month in time', '30 days in a row', ...up(S.best, 30)],
      ['#F07884', '100', 'Centurion', '100 days in a row', ...up(S.best, 100)],
      ['#5FC28F', '★', 'Perfect day', 'All ' + ALLW + ' dailies with no mistakes', perfect, null, ''],
      ['#A98BE0', '6', 'Six eras', 'Log at least one entry in all 6 eras', ...up(eras, 6)],
      ['#6FC7C7', '50', 'Master archivist', '50 historical entries logged', ...up(seen.length, 50)],
      ['#D4AD4B', '1st', 'Gold seal', '1st in a daily ranking', gold > 0, null, ''],
      ['#7FA2F0', '2+', 'Time crew', 'A game with friends', fr, null, ''],
      ['#9FE3E0', 'β', 'Pioneer', 'Every game\'s daily 3 times before ' + LAUNCH_TXT, beta >= ALLN, dayKey() < LAUNCH ? beta / ALLN : null, beta + ' / ' + ALLN],
      ['#D4AD4B', '1/2', 'Opening day', 'All ' + ALLW + ' dailies on ' + LAUNCH_TXT, open >= ALLN, null, ''],
      ['#F07884', '1–7', 'Launch week', 'A daily every day, 1 to 7 February 2027', LAUNCH_WEEK.every(d => dd.includes(d)), null, '']
    ];
  }
  const HALF = .5;
  function challengeVisas() {
    const H = k => json(k) || {}, vals = o => Object.values(o).filter(Boolean);
    const times = (n, last) => n ? '×' + n + (last ? ' · last ' + dateText(last, { day: 'numeric', month: 'short' }) : '') : '';
    const fa = json('hm-feats'), ac = json('hm-acct'), F = fa && ac && ac.u && fa.u === ac.u && fa.r ? fa.r : {};
    const first = [], fast = [], pod = [], byDay = {}, finish = [];
    for (const g in F) for (const d in F[g]) {
      const e = F[g][d]; if (!Array.isArray(e)) continue; const [pl, n, f1, fs, t] = e;
      if (n >= 2 && pl === 1) (byDay[d] = byDay[d] || new Set()).add(g);
      if (n >= 2 && pl >= 1 && pl <= 3) pod.push(d); if (f1) first.push(d); if (fs) fast.push(d); if (t) finish.push([d, g, t]);
    }
    const last = a => a.slice().sort().pop();
    const crowns = Object.values(byDay).filter(x => x.size >= 3).length;
    let defend = 0; for (const g in F) {
      const v = Object.keys(F[g]).filter(d => { const e = F[g][d]; return Array.isArray(e) && e[0] === 1 && e[1] >= 2; }).map(dnum).sort((a, b) => a - b);
      let run = 0, prev = null; v.forEach(x => { run = prev != null && x === prev + 1 ? run + 1 : 1; if (run === 3) defend++; prev = x; });
    }
    const T = clockAll(), tl = []; for (const d in T) for (const g in T[d]) { const x = T[d][g]; if (x && x.b && x.b >= x.a) tl.push({ d, g, s: Math.max(1, Math.round((x.b - x.a) / 1000)), f: +x.f || 0, b: x.b }); }
    const good = tl.filter(x => x.f >= HALF), best = a => a.length ? Math.min(...a.map(x => x.s)) : null;
    const bx = best(good), bl = best(tl.filter(x => x.g === 'monuments' && x.f >= 1));
    let bt = null; for (const d in T) { const day = good.filter(x => x.d === d); if (new Set(day.map(x => x.g)).size >= ALLN) { const n = day.reduce((a, x) => a + x.s, 0); if (bt == null || n < bt) bt = n; } }
    const tb = n => n == null ? '' : 'Best: ' + secText(n);
    const at = {}; good.forEach(x => { at[x.d + x.g] = x.b; }); finish.forEach(([d, g, t]) => { if (!at[d + g]) at[d + g] = t; });
    let owl = 0, call = 0; for (const k in at) {
      const m = madridParts(at[k]), day = k.slice(0, 10); if (dayKey(at[k]) !== day) continue;
      if (+m.hour === 0 && +m.minute < 10) owl++; if (+m.hour === 23 && +m.minute >= 50) call++;
    }
    const close = vals(H('hcx-hist')).filter(e => +e.w && +e.m === 4).length;
    const breath = vals(H('ht10-hist')).filter(e => +e.f >= 10 && +e.l === 1).length;
    const pdn = pod.length;
    return [
      ['#F07884', '⏱', 'First to arrive', 'First player to finish a daily', first.length > 0, null, '', times(first.length, last(first))],
      ['#7FA2F0', '⚡', 'Fastest of the day', 'Quickest time in a daily ranking', fast.length > 0, null, '', times(fast.length, last(fast))],
      ['#A98BE0', '3×1', 'Triple crown', '1st in 3 games on the same day', crowns > 0, null, '', times(crowns)],
      ['#5FC28F', '1·1·1', 'Defending champion', '1st in the same game 3 days running', defend > 0, null, '', times(defend)],
      ['#D4AD4B', '▲10', 'Podium regular', 'Top 3 in 10 dailies', pdn >= 10, Math.min(1, pdn / 10), fmt(Math.min(pdn, 10)) + ' / 10', pdn > 10 ? '×' + pdn + ' podiums' : ''],
      ['#E09A62', '<1′', 'Flashback', 'A daily done in under 1 minute', bx != null && bx < 60, null, '', tb(bx)],
      ['#A98BE0', '2′', 'Architect', '9/9 in Monuments in under 2 minutes', bl != null && bl < 120, null, '', tb(bl)],
      ['#7FA2F0', '15′', 'Speed run', 'All ' + ALLW + ' dailies in under 15 minutes', bt != null && bt < 900, null, '', tb(bt)],
      ['#9AA6B6', '0:00', 'Midnight scholar', 'A daily in its first 10 minutes (midnight CET)', owl > 0, null, '', times(owl)],
      ['#D4AD4B', '23:59', 'Eleventh hour', 'A daily in its last 10 minutes', call > 0, null, '', times(call)],
      ['#F07884', '4✕', 'Close call', 'Win Connections with 4 mistakes', close > 0, null, '', times(close)],
      ['#A98BE0', '1♥', 'Last breath', 'All ten in a Top 10 with one life left', breath > 0, null, '', times(breath)]
    ];
  }
  function visas() {
    const G = gameVisas(), V = specialVisas(), C = challengeVisas();
    return { game: G, special: V, challenge: C, got: G.filter(x => x.tier).length + V.filter(v => v[4]).length + C.filter(v => v[4]).length, of: G.length + V.length + C.length };
  }
  const stamps = () => pass().n;

  function stampHTML(t, sub, cls, badge) {
    const r = (hsh(t) % 15) - 7, own = /\bc[\ds]\b/.test(cls || '');
    const L = Math.max(...String(t).split(' ').map(w => w.length)), fs = L > 11 ? 10 : L > 8 ? 12 : 14;
    return '<span class="gm-stamp ' + (cls || '') + '" style="' + (own ? '' : 'color:' + INK[hsh(t) % 4] + ';') + '--r:' + r + 'deg">' +
      (badge ? '<small style="opacity:.85">' + esc(badge) + '</small>' : '') +
      '<b class="sn" style="font-size:' + fs + 'px">' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
  }
  function refreshPass() {
    const n = geo().km;
    document.querySelectorAll('[data-gm-pass]').forEach(b => {
      const x = b.querySelector('b'); if (x) x.textContent = fmt(n) + ' yrs';
      b.setAttribute('aria-label', 'Open your ChronoPass: ' + fmt(n) + ' yrs');
    });
  }
  addEventListener('storage', e => { if (e.key === 'hm-pass') refreshPass(); });

  /* ---------- Time-Traveler Mingo: flamingo with brass goggles & pocket chronometer ----------
     poses: pass (ChronoPass under wing), happy, sad, think, head */
  function mingo(pose, w) {
    w = w || 52; if (pose === 'hello') pose = 'pass';
    let eye = '<circle class="mg-eye" cx="48" cy="17" r="1.8"/>';
    if (pose === 'happy') eye = '<path class="mg-eyel" d="M45.5 18 Q48 14.5 50.5 18" stroke-width="1.8" stroke-linecap="round"/>';
    if (pose === 'sad') eye = '<circle class="mg-eye" cx="48" cy="18.5" r="1.6"/><path class="mg-eyel" d="M44.5 14.5 L51 15.8" stroke-width="1.6" stroke-linecap="round"/>';
    if (pose === 'think') eye = '<path class="mg-eyel" d="M45.5 17.5 L50.5 17.5" stroke-width="1.8" stroke-linecap="round"/>';
    const goggles = '<path class="mg-strap" d="M38 11.5 L54.5 13" stroke-width="2.1" stroke-linecap="round"/>' +
      '<circle class="mg-lens" cx="43.5" cy="10.5" r="3.9" stroke-width="1.6"/>' +
      '<circle class="mg-lens" cx="50.5" cy="11.5" r="3.3" stroke-width="1.6"/>';
    const head = '<circle class="mg-body" cx="46" cy="18" r="9"/>' +
      '<path class="mg-beak" d="M39 14 C32 15 29 21 31 27 L35 23 C36 20 38 18 41 17 Z"/>' +
      '<path class="mg-tip" d="M31 27 C30 24 31 22 33 21 L35 23 Z"/>' + eye + goggles;
    if (pose === 'head') return '<svg class="mingo" viewBox="28 4 30 30" width="' + w + '" height="' + w + '" aria-hidden="true" focusable="false">' + head + '</svg>';
    const up = pose === 'happy', book = up ? '<g transform="translate(78 52) rotate(14)">' : '<g transform="translate(72 74) rotate(-10)">';
    const pp = book + '<rect class="mg-pass" x="0" y="0" width="22" height="28" rx="2.5"/>' +
      '<circle class="mg-gold" cx="11" cy="12" r="5" stroke-width="1.4"/>' +
      '<path class="mg-gold" d="M11 9 V12 L13.5 13.5" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path class="mg-gold" d="M6 22 H16" stroke-width="1.4"/></g>';
    const wing = up
      ? '<path class="mg-deep" d="M58 86 C64 66 82 58 96 64 C90 80 74 90 58 86 Z"/>'
      : '<path class="mg-deep" d="M52 88 C62 76 84 78 96 88 C84 98 62 100 52 88 Z"/>';
    return '<svg class="mingo" viewBox="0 0 120 160" width="' + w + '" height="' + Math.round(w * 160 / 120) + '" aria-hidden="true" focusable="false">' +
      '<path class="mg-leg" d="M64 104 V152 M56 152 H72" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path class="mg-leg" d="M70 104 L80 120 L68 124" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="mg-deep" d="M90 86 L112 78 L104 92 L114 98 L94 102 Z"/>' + (up ? pp : '') +
      '<ellipse class="mg-body" cx="68" cy="92" rx="30" ry="18"/>' + (up ? '' : pp) + wing +
      '<path class="mg-neck" d="M46 92 C28 80 28 54 42 46 C54 39 56 28 48 20" stroke-width="9" stroke-linecap="round"/>' + head + '</svg>';
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const said = {};
  function hello(pose, title, sub, o) {
    o = o || {}; const key = o.key || 'main', txt = pose + title, pop = said[key] !== undefined && said[key] !== txt; said[key] = txt;
    const kind = o.kind !== undefined ? o.kind : pose === 'happy' ? 'good' : pose === 'sad' ? 'bad' : '';
    return '<section class="gm-hello" aria-live="polite">' + mingo(pose, o.size || 52) + '<div class="gm-bubble' + (kind ? ' ' + kind : '') + (pop ? ' pop' : '') + '"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div></section>';
  }

  function doneFields(next) {
    let n = 0; try { n = streak(); } catch (e) {}
    const t = String(next || '').replace(/^next in\s*/i, '');
    return '<div class="gm-done-f">' + (n >= 2 ? '<div><span>Streak</span><b>🔥 Day ' + n + '</b></div>' : '<div></div>') + (t ? '<div class="r"><span>New trip in</span><b>' + esc(t) + '</b></div>' : '') + '</div>';
  }
  function doneTicket(id, num, score, next, body) {
    setTimeout(refreshPass, 0); setTimeout(dayDone, 600);
    const km = (ledger()[dayKey()] || {})[id];
    if (km != null && id !== 'figures' && id !== 'events') score = fmt(km) + ' YRS';
    const g = GAMES.find(x => x.id === id);
    return '<section class="ticket gm-done"><div class="tk-mode daily"><span>★ ' + (g ? 'Trip ' + g.gate + ' · ' : '') + 'Daily #' + esc(String(num)) + '</span><span>Done</span></div>' +
      '<div class="gm-done-c"><p class="big">' + esc(String(score)) + '</p></div>' + doneFields(next) +
      (body ? '<div class="tk-tear"></div><div class="gm-done-a">' + body + '</div>' : '') + progressHTML() + '</section>';
  }
  function progressHTML() {
    let D; try { D = dayInfo(); } catch (e) { return ''; }
    const n = D.games.filter(x => x.km != null).length, N = D.games.length; if (!N) return '';
    return '<div class="tk-tear"></div><div class="gm-done-p"><div class="gm-pd">' + D.games.map(x => '<i' + (x.km != null ? ' class="on"' : '') + ' style="--c:' + (DCOL[x.id] || '#9AA6B6') + '">' + (x.km != null ? '✓' : '') + '</i>').join('') + '</div><p>' + n + ' OF ' + N + ' TRIPS DONE TODAY</p></div>';
  }

  const MG_CSS = '.mg-body{fill:#F07884}.mg-deep{fill:#D85C69}.mg-neck{stroke:#F07884;fill:none}.mg-leg{stroke:#D85C69;fill:none}.mg-beak{fill:#F6F1E4}.mg-tip{fill:#16202F}.mg-eye{fill:#16202F}.mg-eyel{stroke:#16202F;fill:none}.mg-pass{fill:#24365F}.mg-gold{fill:none;stroke:#D4AD4B}.mg-strap{stroke:#5A3E28;fill:none}.mg-lens{fill:#7FA2F0;stroke:#D4AD4B}';
  const DCOL = { figures: '#F07884', events: '#D4AD4B', connections: '#7FA2F0', top10: '#5FC28F', monuments: '#A98BE0', customs: '#E39A5C', chronicle: '#5CC2C2', impostor: '#E58BC8', compass: '#B5D46A', portraits: '#9FB4C8', timeline: '#7FA2F0', quiz: '#C9A23E' };
  function dayInfo(k) {
    k = k || dayKey(); const day = ledger()[k] || {}, g = live(); let st = 0; try { st = streak(); } catch (e) {}
    return { k, km: dayTotal(day), st, games: g.map(x => ({ id: x.id, name: x.name, km: day[x.id] })), all: g.every(x => day[x.id] != null) };
  }
  const dayDate = k => dateText(k, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  function mingoThumb() {
    return mingo('happy', 84).replace('<svg ', '<svg style="overflow:visible" ').replace('<circle class="mg-body" cx="46"', '<g class="hd"><circle class="mg-body" cx="46"').replace('</svg>', '</g>' +
      '<g class="th"><path d="M86 74 C96 72 102 66 104 56" style="fill:none;stroke:#D85C69" stroke-width="9" stroke-linecap="round"/><rect class="mg-deep" x="92" y="38" width="30" height="22" rx="10"/><rect class="mg-deep" x="95" y="23" width="10" height="18" rx="5" transform="rotate(-12 100 40)"/><path d="M110 44h10M110 50h10M110 56h8" stroke="#C04A57" stroke-width="1.6" stroke-linecap="round"/></g>' +
      '<g class="sp"><path d="M124 22v8M120 26h8M96 8v6M93 11h6" stroke="#F3D98B" stroke-width="2.4" stroke-linecap="round"/></g></svg>');
  }
  function dayCardHTML(D) {
    return '<div class="gm-dc">' + mingoThumb() + '<div class="gm-dc-l">histo<span>mingo</span></div><div class="gm-dc-d">' + esc(dayDate(D.k)) + (D.st >= 2 ? ' · 🔥 ' + D.st + ' DAYS' : '') + '</div>' +
      '<p class="gm-dc-k">' + fmt(D.km) + ' <small>yrs</small></p><p class="gm-dc-s">All ' + ALLW + ' trips · +' + ALL5 + ' Grand tour</p>' +
      '<div class="gm-dc-g">' + D.games.map(x => '<b style="background:' + (DCOL[x.id] || '#9AA6B6') + '">' + esc(x.name) + '<br>' + fmt(x.km || 0) + ' yrs</b>').join('') + '</div>' +
      '<p class="gm-dc-f">Can you beat <b>' + fmt(D.km) + ' yrs</b>? Histomingo</p></div>';
  }
  function dayCardPNG(D) {
    return new Promise(res => {
      const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const disp = '"Archivo","Arial Narrow",Impact,sans-serif', type = '"Courier Prime","Courier New",monospace';
      const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
      x.fillStyle = '#0E1622'; x.fillRect(0, 0, W, H);
      const gr = x.createLinearGradient(0, 0, W * .6, H); gr.addColorStop(0, '#2A2414'); gr.addColorStop(.65, '#16202F'); x.fillStyle = gr; rr(40, 40, W - 80, H - 80, 48); x.fill();
      x.lineWidth = 6; x.strokeStyle = '#D4AD4B'; x.stroke();
      x.textBaseline = 'alphabetic'; x.font = '900 84px ' + disp; x.fillStyle = '#F4F1EA'; x.fillText('histo', 110, 200); const gw = x.measureText('histo').width; x.fillStyle = '#F07884'; x.fillText('mingo', 110 + gw, 200);
      x.font = '700 40px ' + type; x.fillStyle = '#F3D98B'; x.fillText(dayDate(D.k) + (D.st >= 2 ? '  ·  🔥 ' + D.st + ' DAYS' : ''), 110, 270);
      x.font = '900 210px ' + disp; x.fillStyle = '#F3D98B'; const kt = fmt(D.km); x.fillText(kt, 104, 500); const kw = x.measureText(kt).width; x.font = '900 72px ' + disp; x.fillText('yrs', 104 + kw + 24, 500);
      x.font = '400 40px ' + type; x.fillStyle = '#CFD6E0'; x.fillText('All ' + ALLW + ' trips · +' + ALL5 + ' Grand tour', 110, 575);
      const cw = (W - 220 - 2 * 24) / 3, ch = 150;
      D.games.forEach((g, i) => {
        const X = 110 + (i % 3) * (cw + 24), Y = 630 + Math.floor(i / 3) * (ch + 24);
        x.fillStyle = DCOL[g.id] || '#9AA6B6'; rr(X, Y, cw, ch, 22); x.fill(); x.fillStyle = '#16202F'; x.textAlign = 'center';
        x.font = '800 34px ' + type; x.fillText(g.name.toUpperCase(), X + cw / 2, Y + 64); x.font = '800 40px ' + type; x.fillText(fmt(g.km || 0) + ' yrs', X + cw / 2, Y + 116); x.textAlign = 'left';
      });
      x.font = '400 38px ' + type; x.fillStyle = '#9AA6B6'; x.textAlign = 'center'; x.fillText('Can you beat ' + fmt(D.km) + ' yrs on Histomingo?', W / 2, H - 110);
      const svg = mingo('happy', 300).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('aria-hidden="true" focusable="false">', 'aria-hidden="true" focusable="false"><style>' + MG_CSS + '</style>');
      const im = new Image(); im.onload = () => { x.drawImage(im, W - 110 - 260, 70, 260, Math.round(260 * 160 / 120)); c.toBlob(b => res(b), 'image/png'); };
      im.onerror = () => c.toBlob(b => res(b), 'image/png'); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  async function shareDay(D) {
    stat('share'); const line = 'I travelled ' + fmt(D.km) + ' yrs on Histomingo today' + (D.st >= 2 ? ' · 🔥 ' + D.st : '') + '. Can you beat me?\n' + HOME;
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    const b = await dayCardPNG(D), f = b && typeof File === 'function' ? new File([b], 'histomingo-' + D.k + '.png', { type: 'image/png' }) : null;
    try { if (f && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: line }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { if (navigator.share) { await navigator.share({ text: line }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    if (b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'histomingo-' + D.k + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
    try { await navigator.clipboard.writeText(line); } catch (e) {}
    const t = document.querySelector('#gm-window .gm-dc-ok'); if (t) t.hidden = false;
  }
  function openDay(D) {
    D = D || dayInfo();
    const box = openWindow('<div class="gm-res gm-dcw"><div class="gm-rbody"><div class="dlg-head"><h2>Your day is complete</h2><button class="dlg-x" data-gm-act="close">Close</button></div>' +
      dayCardHTML(D) + '<p class="gm-dc-ask"><b>Think you can beat it?</b>Send your day to a friend. Same ' + ALLW + ' games, free.</p><button class="gm-big gm-dc-sh" data-gm-act="shareday">' + ICO.share + ' Challenge a friend</button><p class="gm-dc-ok" hidden>Picture saved and line copied. Paste it in any chat.</p></div></div>', 'Your day is complete');
    box._acts = { shareday: () => shareDay(D) }; const c = box.querySelector('[data-gm-act="close"]'); if (c) c.focus();
  }
  function dayDone() {
    const k = dayKey(); if (store.get('hm-dayfull') === k || document.getElementById('gm-window')) return;
    const D = dayInfo(k); if (!D.all) return;
    store.set('hm-dayfull', k); openDay(D);
  }

  function archListBtn() { const g = GAMES.find(x => x.path === PAGE + '/'); return '<button type="button" class="gm-text" id="archlist">All ' + esc(g ? g.name : '') + ' days</button>'; }
  // the three buttons under a day opened from the Archive: the calendar of all games, this game's days, Share (as in Geomingo, Héctor 2026-12-18)
  const ABAR_ICO = { c: '<rect x="3" y="5" width="18" height="16" rx="3"></rect><path d="M3 10h18M8 3v4M16 3v4"/>', l: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', s: '<path d="M12 15V3M8 7l4-4 4 4M5 12v7h14v-7"/>' };
  function archBar(share) {
    const g = GAMES.find(x => x.path === PAGE + '/'), seg = (id, k, t) => '<button type="button" id="' + id + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ABAR_ICO[k] + '</svg>' + t + '</button>';
    return '<div class="gm-abar">' + seg('archback', 'c', 'Calendar') + seg('archlist', 'l', esc(g ? g.name : '') + ' days') + (share ? seg('copy', 's', 'Share') : '') + '</div>';
  }
  function archTicket(o) {
    o = o || {}; const g = GAMES.find(x => x.id === o.id);
    if (o.note === undefined && o.day) {
      let km = (ledger()[o.day] || {})[o.id];
      if (km == null && o.state && ARL[o.id] && archDone(o.state)) km = rowKm(o.id, ARL[o.id][1](o.state), o.day);
      o.note = km != null ? '+' + fmt(km) + ' yrs for ' + dateText(o.day, { day: 'numeric', month: 'short' }) : '';
    }
    setTimeout(() => { refreshPass(); const a = window.Histomingo && window.Histomingo.account; if (a && a.archRank) a.archRank(); }, 0);
    return '<section class="ticket gm-done tk-pink"><div class="tk-mode practice"><span>' + (g ? 'Trip ' + g.gate + ' · ' : '') + 'Archive ' + esc(archNo(o.num)) + '</span><span>Done</span></div>' +
      '<div class="gm-done-c"><p class="big">' + esc(String(o.score)) + '</p><p class="gm-done-s">' + (o.detail ? '<b>' + esc(o.detail) + '</b>' : '') + (o.note ? '<span>' + esc(o.note) + '</span>' : '') + '</p></div>' +
      (o.body ? '<div class="tk-tear"></div><div class="gm-done-a">' + o.body + '</div>' : '') + '</section>';
  }
  function soloTicket(o) {
    o = o || {}; const g = GAMES.find(x => x.id === o.id);
    return '<section class="ticket gm-done tk-pink"><div class="tk-mode"><span>' + (g ? 'Trip ' + g.gate + ' · ' : '') + 'Practice' + (o.what ? ' · ' + esc(o.what) : '') + (o.code ? ' · ' + esc(String(o.code)) : '') + '</span><span>Done</span></div>' +
      '<div class="gm-done-c"><p class="big">' + esc(String(o.score)) + '</p><p class="gm-done-s">' + (o.best ? '<b>' + esc(o.best) + '</b>' : '') + (o.detail ? '<span>' + esc(o.detail) + '</span>' : '') + '</p></div>' +
      (o.body ? '<div class="tk-tear"></div><div class="gm-done-a">' + o.body + '</div>' : '') + '</section>';
  }
  function tk(k, v, c) { return '<div class="tk-c' + (c ? ' ' + c : '') + '"><i>' + k + '</i><b>' + v + '</b></div>'; }
  function ticket(say, stub, o) {
    o = o || {}; const m = o.mode, n = o.num != null ? ' ' + archNo(o.num) : '', pg = GAMES.find(x => x.path === PAGE + '/');
    const tr = pg ? 'Trip ' + pg.gate + ' · ' : '';
    const strip = m === 'daily' ? '<div class="tk-mode daily"><span>★ ' + tr + 'Daily' + n + '</span><span>Counts for ranking</span></div>'
      : m === 'practice' ? '<div class="tk-mode practice"><span>' + tr + 'Practice</span>' + (o.code ? '<span>' + esc(String(o.code)) + '</span>' : '') + '</div>'
        : m === 'archive' ? '<div class="tk-mode practice"><span>' + tr + 'Archive' + n + '</span></div>'
          : m === 'friends' || m === 'online' ? '<div class="tk-mode friends"><span>With friends</span></div>' : '';
    const tw = (() => { try { const b = document.querySelector('.ticket .tbar'); return b && b.style.width || '100%'; } catch (e) { return '100%'; } })();
    if (o.color && o.timer && (m === 'friends' || m === 'online')) {
      let clock = '';
      stub = stub.replace(/<div class="tk-c[^"]*"><i>Time<\/i><b>([\s\S]*?)<\/b><\/div>/, (x, v) => { clock = v; return ''; });
      return '<section class="ticket tk-friends tk-turn">' + strip + '<div class="tk-sayrow">' + say + (clock ? '<span class="tk-clock">' + clock + '</span>' : '') + '</div>' +
        '<div class="tk-track"><span class="tbar" style="width:' + tw + '"></span></div><div class="tk-stub">' + stub + '</div></section>';
    }
    return '<section class="ticket' + (m === 'practice' || m === 'archive' ? ' tk-practice' : m === 'friends' || m === 'online' ? ' tk-friends' : '') + (o.color ? ' tk-turn" style="--pc:' + o.color : '') + '">' + strip + say + '<div class="tk-tear" aria-hidden="true"></div><div class="tk-stub">' + stub + '</div>' + (o.timer ? '<span class="tbar" style="width:' + tw + (o.color ? ';background:' + o.color : '') + '"></span>' : '') + '</section>';
  }
  function traveller() { const a = window.Histomingo && window.Histomingo.account; return ((a && a.name) || store.get('hf-user') || store.get('he-user') || 'Guest').trim().slice(0, 16) || 'Guest'; }

  /* ---------- header ---------- */
  const ICO = {
    share: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
  };
  const logo = '<span class="gm-logo">histo<span>mingo</span></span>';
  const passBtn = () => { const n = geo().km; return '<button class="gm-pass" data-gm-pass aria-label="Open your ChronoPass: ' + fmt(n) + ' yrs" title="Your ChronoPass"><i aria-hidden="true">⏱</i><span class="gm-pw">CHRONOPASS</span><b>' + fmt(n) + ' yrs</b></button>'; };
  const acctSlot = () => '<span class="gm-acctslot" data-gm-acctslot>' + (window.Histomingo && Histomingo.acctHTML ? Histomingo.acctHTML() : '') + '</span>';
  function header(o) {
    o = o || {};
    if (!o.game) return '<header class="gm-top"><h1 class="gm-logo">histo<span>mingo</span></h1><span class="gm-beta" title="Beta preview">BETA</span><span class="gm-spacer"></span>' + passBtn() + acctSlot() + '</header>';
    const pt = window.Histomingo && window.Histomingo.party && window.Histomingo.party.on() ? window.Histomingo.party : null;
    const coord = pt && o.coord ? String(o.coord).replace(/(^|\s*·\s*)room [A-Z]{4}/i, '').replace(/^\s*·\s*/, '') : o.coord;
    const g = GAMES.find(x => x.name === o.game), gate = g ? 'Trip ' + g.gate : '', sub = o.practice ? '' : [gate, coord].filter(Boolean).join(' · ');
    return '<header class="gm-top"><a class="gm-home" href="' + HOME + '" aria-label="All Histomingo games">' + ICO.back + logo + '<span class="gm-beta" title="Beta preview">BETA</span></a><span class="gm-spacer"></span>' + passBtn() + acctSlot() + '</header>' +
      '<div class="gm-bar"><h2 class="gm-title" id="brand" role="link" tabindex="0" title="' + esc(o.game) + ' home">' + esc(o.game) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h2><span class="gm-spacer"></span><button type="button" class="qhelp gm-how">How to play</button>' + (o.menu || '') + '</div>' + (pt ? pt.slot() : '');
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-gm-pass]'); if (!t) return; e.preventDefault(); openPass(); });

  /* ---------- modal windows ---------- */
  let lastFocus = null, onCloseFn = null;
  function closeWindow() {
    const w = document.getElementById('gm-window'); if (!w) return; w.remove(); const f = onCloseFn; onCloseFn = null;
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} if (f) f();
  }
  function openWindow(html, label, onClose) {
    const had = document.getElementById('gm-window'); if (had) had.remove(); else lastFocus = document.activeElement; onCloseFn = onClose || null;
    const box = document.createElement('div'); box.id = 'gm-window'; box.className = 'gm-scrim center';
    box.innerHTML = '<div role="dialog" aria-modal="true" aria-label="' + esc(label) + '" style="width:100%;display:flex;justify-content:center;max-height:100%">' + html + '</div>';
    document.body.appendChild(box);
    box.addEventListener('click', e => {
      if (e.target === box || e.target === box.firstChild) { closeWindow(); return; }
      const a = e.target.closest('[data-gm-act]'); if (!a) return; const act = a.dataset.gmAct;
      if (act === 'close') closeWindow(); else if (act === 'pass') openPass(); else if (box._acts && box._acts[act]) box._acts[act]();
    });
    return box;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('gm-window')) { e.stopPropagation(); closeWindow(); } }, true);

  /* ---------- ChronoPass ---------- */
  const GCOL = { figures: '#7FA2F0', events: '#5FC28F', connections: '#D4AD4B', top10: '#A98BE0', monuments: '#C99B78', customs: '#F07884', chronicle: '#6FC7C7', impostor: '#E58FC0', compass: '#B5D46A', portraits: '#D98FA6', timeline: '#8FB0F2', quiz: '#D4B65A' };
  const SHORT = { figures: 'FIGS', events: 'EVNT', connections: 'CONN', top10: 'TOP10', monuments: 'MONU', customs: 'DESK', chronicle: 'CHRN', impostor: 'IMP', compass: 'TIME', portraits: 'PORT', timeline: 'LINE', quiz: 'QUIZ' };
  const GORDER = [['figures', 'Figures'], ['events', 'Events'], ['top10', 'Top 10'], ['monuments', 'Monuments'], ['customs', 'Time Desk'], ['chronicle', 'Chronicle'], ['impostor', 'Impostor'], ['compass', 'Time Compass'], ['portraits', 'Portraits'], ['timeline', 'Timeline'], ['quiz', 'Events Quiz']];
  const CONT = [['all', 'All'], ['ANC', 'Ancient'], ['CLA', 'Classical'], ['MED', 'Medieval'], ['EAR', 'Early Mod.'], ['MOD', 'Modern'], ['CON', 'Contemp.']];
  const inCont = (c, k) => k === 'all' || c.r === k;
  let gpCont = 'all', gpAll = false;
  const gamesOf = h => GORDER.filter(([g]) => h & GBIT[g]).map(g => g[1]);
  const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const goal = (c, ic, t, sub, pr, txt) => '<div class="gp-goal" style="--c:' + c + '"><span class="gp-ic' + (ic.length > 3 ? ' sm' : '') + '">' + esc(ic) + '</span><span><b>' + esc(t) + '</b><small>' + esc(sub) + '</small>' +
    (pr != null ? '<span class="gp-pb"><i style="width:' + Math.round(pr * 100) + '%"></i></span>' : '') + '</span><em>' + esc(txt) + '</em></div>';

  function nextHTML(GV, SV, S, a) {
    const out = [], k = dayKey();
    const gv = GV.filter(x => x.next).sort((x, y) => (y.pr - x.pr) || (x.left - y.left))[0];
    if (gv) out.push(goal(gv.next[2], SHORT[gv.g.id], gv.g.name + ' · ' + gv.next[0] + ' seal', gv.n ? 'Play ' + gv.left + ' more ' + gv.g.name + ' dail' + (gv.left === 1 ? 'y' : 'ies') : 'Play its daily once', gv.pr, gv.n + '/' + gv.next[1]));
    const cs = Object.keys(ATLAS).map(c => [c, country(c, a)]).filter(([, x]) => x.seen && !x.mine).sort((A, B) => (B[1].step - A[1].step) || (hsh(A[0] + k) - hsh(B[0] + k)))[0];
    if (cs) {
      const [c, x] = cs;
      out.push(goal('#F07884', ATLAS[c].r, ATLAS[c].n, 'Logged in ' + andList(gamesOf(x.have)) + '. To master: ' + missing(x.have) + '.', x.step / x.of, x.step + '/' + x.of));
    }
    const tgt = [7, 30, 100].find(t => S.best < t), sp = [];
    if (tgt) { const v = SV.find(v => v[1] === String(tgt)); sp.push([v, S.now / tgt, S.now + '/' + tgt]); }
    SV.filter(v => !v[4] && v[5] != null && !['7', '30', '100'].includes(v[1])).forEach(v => sp.push([v, v[5], v[6].replace(/ /g, '')]));
    const best = sp.sort((x, y) => y[1] - x[1])[0];
    if (best) out.push(goal(best[0][0], best[0][1], best[0][2], best[0][3], best[1], best[2]));
    return out.length ? '<div class="gp-card">' + out.join('') + '</div>' : '';
  }
  function weekHTML(S) {
    const t = dnum(dayKey()), mon = t - ((t + 3) % 7), set = new Set(days().map(dnum));
    return '<div class="gp-wk">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
      const x = mon + i, on = set.has(x), r = S.rest.has(x);
      const c = on ? 'ok' : r ? 'rest' : x === t ? 'tod' : x > t ? '' : 'miss', m = on ? '✓' : r ? 'z' : x === t ? '?' : x > t ? '' : '·';
      return '<div><span>' + d + '</span><i class="' + c + '" aria-label="' + d + ': ' + (on ? 'played' : r ? 'rest day' : x === t ? 'today' : x > t ? 'still to come' : 'missed') + '">' + m + '</i></div>';
    }).join('') + '</div>';
  }
  function contHTML(a) {
    const codes = Object.keys(ATLAS);
    return '<div class="gp-card gp-cont">' + CONT.slice(1).map(([k, n]) => {
      const L = codes.filter(c => ATLAS[c].r === k), X = L.map(c => country(c, a)), v = X.filter(x => x.seen).length, kn = X.filter(x => x.known).length, m = X.filter(x => x.mine).length;
      return '<div><span>' + n + '</span><i><u style="width:' + (v / L.length * 100) + '%"></u><s style="width:' + (kn / L.length * 100) + '%"></s><b style="width:' + (m / L.length * 100) + '%"></b></i><small>' + v + '/' + L.length + '</small></div>';
    }).join('') +
      '<p class="gp-key"><span><i class="v"></i>Logged</span><span><i class="k"></i>Studied</span><span><i class="m"></i>Mastered</span><span class="r">logged/all</span></p></div>';
  }
  function allHTML(a) {
    const list = Object.keys(ATLAS).filter(c => inCont(ATLAS[c], gpCont)).map(c => [c, country(c, a)])
      .sort((x, y) => (y[1].step - x[1].step) || (y[1].n - x[1].n) || (x[1].n ? ATLAS[x[0]].n.localeCompare(ATLAS[y[0]].n) : hsh(x[0]) - hsh(y[0])));
    const cell = ([c, x]) => {
      const d = ATLAS[c], o = !x.seen;
      const dots = Array.from({ length: x.of }, (_, i) => i).map(i => '<i' + (i < x.step ? ' class="on"' : '') + '></i>').join('');
      return '<button class="gp-c' + (x.mine ? ' mine' : x.known ? ' known' : o ? ' off' : ' half') + '" data-gp-c="' + c + '" aria-label="' + esc(o ? 'Unlogged historical entry' : d.n + ': ' + stateOf(x)) + '">' +
        '<span class="era-badge">' + esc(d.r) + '</span>' +
        '<small>' + (o ? '? ? ?' : esc(d.n)) + '</small><span class="dots">' + dots + '</span></button>';
    };
    return '<div class="gp-info" id="gp-info" aria-live="polite"></div>' +
      '<div class="gp-chips" role="group" aria-label="Era">' + CONT.map(([k, n]) => '<button data-gp-cont="' + k + '" aria-pressed="' + (k === gpCont) + '">' + n + '</button>').join('') + '</div>' +
      '<div class="gp-grid">' + list.map(cell).join('') + '</div>';
  }
  function countryInfo(c) {
    const d = ATLAS[c], x = country(c);
    if (!x.seen) return 'A figure or milestone you haven\'t logged yet. Get it right in any daily to log it.';
    return '<b>' + esc(d.n) + '</b> (' + esc(d.r) + ' · ' + esc(d.k) + ') · ' + stateOf(x) + ' (' + x.step + ' of ' + x.of + '). Right in ' + esc(andList(gamesOf(x.have))) + '.' + (x.mine ? '' : ' To master: ' + esc(missing(x.have)) + '.');
  }
  function gvHTML(x) {
    const t = x.tier, col = t ? t[2] : '#4A5878';
    return '<div class="gp-gv' + (t ? '' : ' lock') + '" style="--c:' + GCOL[x.g.id] + ';--t:' + col + '"><span class="st' + (x.pf ? '' : ' off') + '" aria-label="' + (x.pf ? x.pf + ' perfect dail' + (x.pf === 1 ? 'y' : 'ies') : 'No perfect daily yet') + '">★' + (x.pf > 1 ? '<small>' + x.pf + '</small>' : '') + '</span><span class="md">' + SHORT[x.g.id] + '</span><b>' + esc(x.g.name) + '</b><span class="tr">' + (t ? t[0] : 'Not yet') + '</span>' +
      (x.next ? '<span class="gp-pb"><i style="width:' + Math.round(x.pr * 100) + '%"></i></span><small>' + (x.n ? x.left + ' to ' + x.next[0] : 'Play it once') + '</small>' : '<small>' + x.n + ' days</small>') + '</div>';
  }
  const svHTML = ([ink, mk, n, what, ok, pr, txt, note]) => '<div class="gp-sv' + (ok ? '' : ' lock') + '" style="--c:' + ink + '"><span class="md' + (mk.length > 3 ? ' sm' : '') + '">' + esc(mk) + '</span><b>' + esc(n) + '</b><small>' + esc(what) + '</small>' +
    (!ok && pr != null ? '<span class="gp-pb"><i style="width:' + Math.round(pr * 100) + '%"></i></span><small class="pt">' + esc(txt) + '</small>' : '') + (ok && note ? '<small class="nt">' + esc(note) + '</small>' : '') + '</div>';
  function howHTML() {
    return '<ul class="gp-how">' +
      '<li><span class="n">yrs</span><span><b>How well you play.</b> Each daily gives up to 100&nbsp;yrs, +20 if perfect, +' + ALL5 + ' for all ' + ALLW + ' in a day. Years take you up the ranks: ' + LEVELS.map(l => l[0]).join(', ') + '.</span></li>' +
      '<li><span class="n">7</span><span><b>How often you play.</b> One daily a day keeps your streak. Miss a day and a rest day saves it, one a week.</span></li>' +
      '<li><span class="n">' + Object.keys(ATLAS).length + '</span><span><b>What you unlock.</b> Daily right answers log entries in your ChronoPass Almanac across all 6 historical eras.</span></li>' +
      '<li><span class="n">◎</span><span><b>Seals.</b> One per game (' + TIERS.map(t => t[0] + ' ' + t[1]).join(', ') + ', ★ for perfect), plus 12 special seals and 12 hard challenges.</span></li></ul>';
  }
  function openPass() {
    const P = geo(), lv = level(P.km), name = traveller(), a = atlas(), S = streakInfo(), GV = gameVisas(P.L), SV = specialVisas(P.L, S), CV = challengeVisas();
    const seen = countriesSeen(a), mine = countriesMine(a), known = countriesKnown(a), got = GV.filter(x => x.tier).length + SV.filter(v => v[4]).length + CV.filter(v => v[4]).length, all = GV.length + SV.length + CV.length;
    const st = (n, t) => '<div><b>' + n + '</b><span>' + t + '</span></div>';
    const html = '<div class="gp"><div class="gp-bar"><svg class="gp-emb" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><b>CHRONOPASS</b><button class="dlg-x" data-gm-act="close">Close</button></div>' +
      '<div class="gp-card gp-id"><div class="gp-who">' + mingo('pass', 60) + '<span><span class="gp-lab">Time Traveler</span><b>' + esc(name === 'Guest' ? 'Guest traveler' : name) + '</b><span class="gp-lvl">' + esc(lv.name) + '</span></span></div>' +
      '<div class="gp-km"><b>' + fmt(P.km) + '</b><span>years travelled</span></div>' +
      '<div class="gp-bar2" role="img" aria-label="' + (lv.next ? lv.pct + '% of the way to ' + lv.next[0] : 'Top level') + '"><i style="width:' + lv.pct + '%"></i></div>' +
      '<div class="gp-lad"><span>' + esc(lv.name) + '</span><span>' + (lv.next ? 'Next · ' + esc(lv.next[0]) + ' ' + fmt(lv.next[1]) : 'Top level') + '</span></div>' +
      '<ol class="gp-levels" aria-label="Ranks">' + LEVELS.map((l, i) => '<li class="' + (i < lv.i ? 'ok' : i === lv.i ? 'me' : '') + '"><i aria-hidden="true">' + (i <= lv.i ? '✓' : '') + '</i><b>' + esc(l[0]) + '</b>' + (i === lv.i ? '<span class="you">You</span>' : '') + '<em>' + fmt(l[1]) + ' yrs</em></li>').join('') + '</ol>' +
      '<div class="gp-stats">' + st(S.now, (S.now === 1 ? 'day' : 'days') + ' in a row') + st(seen, 'logged') + st(got, 'seals') + '</div></div>' +
      '<div class="gp-h"><h4>This week</h4><span>' + (S.restLeft ? '1 rest day left' : 'Rest day used') + '</span></div>' +
      '<div class="gp-card">' + weekHTML(S) + '<p class="gp-rule">Play any daily to keep your streak. Miss a day and a <b class="b">rest day</b> saves it (one a week).</p></div>' +
      '<div class="gp-h"><h4>Next up</h4></div>' + nextHTML(GV, SV, S, a) +
      '<div class="gp-h"><h4>Time Almanac</h4><span>of ' + Object.keys(ATLAS).length + '</span></div>' +
      '<ul class="gp-steps"><li><i class="v"></i><span><b>Logged</b>: right in 1 game</span><em>' + seen + '</em></li><li><i class="k"></i><span><b>Studied</b>: right in 3 games</span><em>' + known + '</em></li><li><i class="m"></i><span><b>Mastered</b>: right in 5 games</span><em>' + mine + '</em></li></ul><p class="gp-rule">Different games, daily only.</p>' + contHTML(a) +
      '<button class="gp-more" data-gp-all aria-expanded="' + gpAll + '">' + (gpAll ? 'Hide the list' : 'See all ' + Object.keys(ATLAS).length + ' ›') + '</button><div class="gp-allc">' + (gpAll ? allHTML(a) : '') + '</div>' +
      '<div class="gp-h"><h4>Game seals</h4><span>' + GV.filter(x => x.tier).length + ' of ' + GV.length + ' · ' + GV.filter(x => x.pf).length + ' ★</span></div>' +
      '<p class="gp-rule">Each daily you play moves its seal up: ' + TIERS.map(t => '<b style="color:' + t[2] + '">' + t[0] + '</b> ' + t[1]).join(' · ') + '. <b class="g">★</b> a perfect daily.</p>' +
      '<div class="gp-visas">' + GV.map(gvHTML).join('') + '</div>' +
      '<div class="gp-h"><h4>Special seals</h4><span>' + SV.filter(v => v[4]).length + ' of ' + SV.length + '</span></div>' +
      '<div class="gp-visas">' + SV.map(svHTML).join('') + '</div>' +
      '<div class="gp-h"><h4>Challenges</h4><span>' + CV.filter(v => v[4]).length + ' of ' + CV.length + '</span></div>' +
      '<p class="gp-rule">For dedicated time travelers: rankings, speed and rare moments.</p>' +
      '<div class="gp-visas">' + CV.map(svHTML).join('') + '</div>' +
      '<div class="gp-h"><h4>How it works</h4></div><div class="gp-card">' + howHTML() + '</div></div>';
    const box = openWindow(html, 'Your ChronoPass: ' + got + ' of ' + all + ' seals');
    const drawAll = () => {
      const w = box.querySelector('.gp-allc'), b = box.querySelector('[data-gp-all]');
      b.setAttribute('aria-expanded', String(gpAll)); b.textContent = gpAll ? 'Hide the list' : 'See all ' + Object.keys(ATLAS).length + ' ›';
      w.innerHTML = gpAll ? allHTML(atlas()) : '';
    };
    box.addEventListener('click', e => {
      const t = e.target.closest('[data-gp-all],[data-gp-cont],[data-gp-c]'); if (!t) return;
      if (t.hasAttribute('data-gp-all')) { gpAll = !gpAll; drawAll(); }
      else if (t.dataset.gpCont) { gpCont = t.dataset.gpCont; drawAll(); }
      else { const i = box.querySelector('#gp-info'); if (i) { i.innerHTML = countryInfo(t.dataset.gpC); i.classList.add('on'); } }
    });
    const c = box.querySelector('[data-gm-act="close"]'); if (c) c.focus();
  }

  /* ---------- rooms & routing helpers ---------- */
  const ROOM_LIVE = 30 * 60e3, ROOM_DONE = 10 * 60e3;
  let roomKey = '', hiddenAt = 0, awayMs = 0;
  function roomSeen(key) { roomKey = key; try { localStorage.setItem(key + '-seen', String(Date.now())); } catch (e) {} }
  function roomForget(key) { if (roomKey === key) roomKey = ''; try { localStorage.removeItem(key); localStorage.removeItem(key + '-seen'); } catch (e) {} }
  function roomAge(key) { let t = 0; try { t = +localStorage.getItem(key + '-seen') || 0; } catch (e) {} return t ? Date.now() - t : Infinity; }
  function roomSaved(key) {
    let code = ''; try { code = localStorage.getItem(key) || ''; } catch (e) {}
    try { const j = JSON.parse(code); if (typeof j === 'string') code = j; } catch (e) {}
    code = String(code || '').toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) { roomForget(key); return ''; }
    let link = ''; try { link = (new URLSearchParams(location.search).get('room') || '').toUpperCase(); } catch (e) {}
    if (link && link !== code || roomAge(key) > ROOM_LIVE) { roomForget(key); return ''; }
    return code;
  }
  function roomResume(key, finished) { if (finished && roomAge(key) > ROOM_DONE) { roomForget(key); return false; } return true; }
  function roomStale(finished) { return awayMs > (finished ? ROOM_DONE : ROOM_LIVE); }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); if (roomKey) roomSeen(roomKey); }
    else { awayMs = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0; }
  });
  const lives = () => store.get('hm-lives') !== 'unl';
  const setLives = on => store.set('hm-lives', on ? null : 'unl');
  let modeWant = null, modeQueued = false;
  const mode = () => modeWant || '';
  function where(m) {
    modeWant = m === 'solo' || m === 'friends' ? m : '';
    const o = modeWant || 'daily'; if (!opened.has(o)) { opened.add(o); stat('open', o); }
    if (modeQueued) return; modeQueued = true;
    queueMicrotask(() => {
      modeQueued = false;
      try {
        const u = new URL(location.href); u.searchParams.delete('solo'); u.searchParams.delete('friends');
        let q = u.searchParams.toString(); if (modeWant) q = modeWant + (q ? '&' + q : '');
        const to = u.pathname + (q ? '?' + q : '') + u.hash;
        if (to !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', to);
      } catch (e) {}
    });
  }
  const opened = new Set(), statQ = []; let statSink = null;
  function stat(what, mode) {
    const k = what + '-' + (mode || modeWant || 'daily');
    if (what === 'start') { if (opened.has(k)) return; opened.add(k); }
    if (statSink) statSink(PAGE, k); else if (statQ.length < 50) statQ.push(k);
  }
  function statTo(f) { statSink = f; statQ.splice(0).forEach(k => f(PAGE, k)); }

  function askedDay(first) {
    try {
      const q = new URLSearchParams(location.search), k = q.get('day'); if (k == null) return null;
      q.delete('day'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
      return /^\d{4}-\d{2}-\d{2}$/.test(k) && k >= (first < ARCH_FROM ? first : ARCH_FROM) && k < dayKey() ? k : null;
    } catch (e) { return null; }
  }
  const room = { seen: roomSeen, forget: roomForget, saved: roomSaved, resume: roomResume, stale: roomStale };
  const withOld = res => res;

  /* ---------- ticket animations ---------- */
  (function () {
    const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const read = t => { const m = /^\s*(\d[\d.]*)( yrs)?\s*$/.exec(t || ''); return m ? { v: +m[1].replace(/\./g, ''), u: m[2] || '' } : null; };
    const seen = {}, busy = new Set();
    function countUp(b, from, to, u) {
      busy.add(b); const t0 = performance.now(), ms = Math.min(900, 250 + 60 * (to - from));
      b.classList.remove('gm-bump'); void b.offsetWidth; b.classList.add('gm-bump');
      (function step(t) {
        if (!b.isConnected) { busy.delete(b); return; }
        const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        b.textContent = fmt(from + (to - from) * e) + u;
        if (p < 1) requestAnimationFrame(step); else busy.delete(b);
      })(t0);
    }
    function number(key, b) {
      if (!b || busy.has(b)) return; const r = read(b.textContent); if (!r) return;
      const was = seen[key]; seen[key] = { v: r.v, b };
      if (was && r.v > was.v && !calm()) countUp(b, was.v, r.v, r.u);
    }
    function look() {
      document.querySelectorAll('.ticket:not(.gm-done)').forEach((t, i) => {
        const m = t.querySelector('.tk-mode'), key = PAGE + '|' + i + '|' + (m ? m.textContent : '');
        number(key + '|pts', t.querySelector('.tk-c.tk-pts b'));
        const d = t.querySelector('.tk-dots'); if (!d) return;
        const dots = [...d.children], on = dots.filter(x => !x.classList.contains('off')).length, was = seen[key + '|lives'];
        seen[key + '|lives'] = { v: on, d };
        if (was && on < was.v && !calm()) dots.slice(on, was.v).forEach(x => x.classList.add('gm-lose'));
      });
      document.querySelectorAll('[data-gm-pass] b').forEach((b, i) => number('pass|' + i, b));
    }
    let queued = false;
    new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; look(); }); })
      .observe(document.documentElement, { childList: true, subtree: true });
  })();

  /* ---------- footer links on done screens ---------- */
  (function () {
    let q = false;
    const LINKS = '<div class="gm-foot"><nav class="gm-links" aria-label="About Histomingo"><button data-gm-foot="faq">FAQ</button><i aria-hidden="true">·</i><button data-gm-foot="privacy">Privacy</button><i aria-hidden="true">·</i><button data-gm-foot="sources">Sources</button></nav></div>';
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-gm-foot]'); if (!b) return;
      const g = window.Histomingo; if (!g) return;
      ({ faq: () => g.openFaq(), privacy: () => g.openPrivacy(), sources: () => { const c = document.getElementById('creditsbtn'); c ? c.click() : g.openCredits(); } })[b.dataset.gmFoot]();
    });
    function put() {
      q = false;
      document.querySelectorAll('footer.foot').forEach(f => { if (!f.querySelector('.gm-foot')) f.insertAdjacentHTML('beforeend', LINKS); });
      document.querySelectorAll('.gm-done-btns').forEach(b => {
        if (b.classList.contains('gm-solo-btns') || !document.querySelector('.ticket.gm-done')) return;
        const p = b.parentElement, f = p.querySelector(':scope>.gm-foot');
        if (!f) p.insertAdjacentHTML('beforeend', LINKS); else if (p.lastElementChild !== f) p.appendChild(f);
      });
    }
    new MutationObserver(() => { if (!q) { q = true; requestAnimationFrame(put); } }).observe(document.documentElement, { childList: true, subtree: true });
  })();

  window.Histomingo = window.Geomingo = {
    HOME, GAMES, live, game, dayKey, fairRows, madridParts, msToMidnight, dateText, result, playedToday, nextGame,
    days, streak, streakInfo, tried, openDay, dayInfo, pass, stamp, stamps, stampHTML, openPass, atlas, atlasFromList,
    country, countriesMine, countriesSeen, countriesKnown, EXPERT, CORE: 0, TIERS, gameVisas, specialVisas, challengeVisas,
    ATLAS, GBIT, ABIT, LEVELS, ALL5, ALLN, ALLW, pts, cxPts, clPts, soloTicket, archTicket, archListBtn, archBar, KM, YRS: KM, KM_FROM, KMSQ_FROM,
    newKm, imp3, impNew, IMP3, impRound, imp5, IMP5_FROM, cl3, clNew, CL3, clFlag, ledger, ARL, archDone, rowKm, rowYrs: rowKm, dayTotal, level, geo, visas,
    clock, secText, mmss, mingo, hello, tk, ticket, doneTicket, traveller, header, passBtn,
    openWindow, closeWindow, esc, refreshPass, room, where, mode, askedDay, ARCH_FROM, archNo, lives, setLives, stat, statTo, PAGE,
    withOld, onStamp: f => stampHooks.push(f), share: name => 'Histomingo · ' + name, fresh: FRESH
  };
})();
