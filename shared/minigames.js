// Helpers shared by Connections, Top 10, Monuments, Time Desk, Chronicle, Impostor and Time Compass.
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const $ = id => document.getElementById(id);
const app = $('app'), layer = $('layer');
const TESTQ = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
const TESTDAY = TESTQ.has('test') && /^\d{4}-\d{2}-\d{2}$/.test(TESTQ.get('day') || '') ? TESTQ.get('day') : null;
function todayKey() { if (TESTDAY) return TESTDAY; const p = Histomingo.madridParts(Date.now()); return p.year + '-' + p.month + '-' + p.day; }
const dayNum = (key, first) => Math.round((Date.parse(key + 'T00:00Z') - Date.parse(first + 'T00:00Z')) / 864e5) + 1;
const archNum = (key, first) => { const n = dayNum(key, first); return n >= 1 ? n : Histomingo.dateText(key, { day: 'numeric', month: 'short' }); };
function msToNextDay() { const p = Histomingo.madridParts(Date.now()); return (24 * 3600 - (+p.hour * 3600 + +p.minute * 60 + +p.second)) * 1000; }
const nextIn = () => { const ms = msToNextDay(); return `${Math.floor(ms / 36e5)} h ${Math.floor(ms % 36e5 / 6e4)} min`; };
function seedOf(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function load(k, def) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
function store(k, v) { if (TESTDAY && k !== 'hcx-free' && k !== 'ht10-free' && k !== 'hmw-train' && k !== 'hpo-train') return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function streakOf(hist) {
  const day = k => Math.round(Date.parse(k + 'T12:00Z') / 864e5), set = new Set(Object.keys(hist).map(day));
  let d = set.has(day(todayKey())) ? day(todayKey()) : day(todayKey()) - 1, n = 0; while (set.has(d)) { n++; d--; } return n;
}

let toastT = null, toastMsg = null;
function toast(msg, kind) { toastMsg = { msg, kind }; clearTimeout(toastT); toastT = setTimeout(() => { toastMsg = null; drawToast(); }, 2200); drawToast(); }
function drawToast() {
  let el = $('toastbox'); if (!el) { el = document.createElement('div'); el.id = 'toastbox'; document.body.appendChild(el); }
  el.innerHTML = toastMsg ? `<div class="toast ${toastMsg.kind || ''}" role="status">${esc(toastMsg.msg)}</div>` : '';
}
function dialog(title, html) {
  layer.innerHTML = `<div class="infoscrim" id="dscrim"></div><div class="infobox helpbox" role="dialog" aria-modal="true" aria-labelledby="dlgt"><div class="dlg-head"><h2 id="dlgt">${title}</h2><button class="dlg-x" id="dok">Close</button></div>${html}</div>`;
  const close = () => { layer.innerHTML = ''; }; $('dok').onclick = $('dscrim').onclick = close; $('dok').focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('dok')) layer.innerHTML = ''; });

function playerName() { try { return localStorage.getItem('hf-user') || localStorage.getItem('he-user') || 'Guest'; } catch (e) { return 'Guest'; } }
function header(brand, coord, home, practice) {
  const game = brand.replace(/<[^>]*>/g, ''); gameMenu(game);
  return Histomingo.header({ game, coord, practice });
}
function gameMenu(name) {
  if (!Histomingo.setGameMenu) return;
  Histomingo.setGameMenu({
    name, items: [
      ['How to play', 'help', '#7FA2F0', () => dialog('How to play', rulesHTML())],
      ['My stats', 'stats', '#5FC28F', () => dialog('My stats', myStatsHTML())],
      [name + ' archive', 'cal', '#D4AD4B', () => { DAYOF = null; openArchive(); }]
    ], sources: openCredits
  });
}

let mood = null;
function say(key, pose, t, s) { mood = { key, pose, t, s }; }
function moodHTML(key, pose, t, s) { const m = mood && mood.key === key ? mood : { pose, t, s }; return Histomingo.hello(m.pose, m.t, m.s); }
let liveKey = '';
function watchResult(key, over) { if (!key) return; if (!over) { liveKey = key; return; } if (liveKey !== key) return; liveKey = ''; setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50); }

const SHARE_BTN = '<button class="primary sharebig" id="copy"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Share result</button>';
const TRIP_STYLE = 'flex:1;display:flex;align-items:center;justify-content:center;min-width:0;white-space:nowrap;font-size:clamp(10px,calc((100vw - 170px)/15.5),14px);letter-spacing:.03em;padding:13.5px 8px 10.5px';
function nextGameBtn(cur) {
  const g = Histomingo.nextGame(cur);
  return g ? `<a class="primary" href="${g.href}" style="${TRIP_STYLE}">Next trip: ${esc(g.name)} →</a>` : `<a class="primary" href="${Histomingo.HOME}" style="${TRIP_STYLE}">All games</a>`;
}
const allPlayedHTML = cur => Histomingo.nextGame(cur) ? '' : `<p class="hint">You have played all of today's games. New ones at midnight CET.</p>`;

const DATA_CREDITS = `<ul style="padding-left:18px">
  <li>Historical figures, events, dates, empires, and rankings: curated from standard world history chronologies and encyclopedic references.</li>
  <li>Monument photos, portraits and Impostor faces: Wikimedia Commons, each under its own free licence or in the public domain (author, licence and link in the game and on the <a href="${((window.Histomingo && Histomingo.HOME) || '../').replace(/index\.html$/, '')}credits/">image credits</a> page).</li>
  <li>Fonts: Archivo, Public Sans and Courier Prime (Google Fonts, SIL Open Font License).</li></ul>`;
function openCredits() { dialog('Credits &amp; data sources', typeof creditsHTML === 'function' ? creditsHTML() : DATA_CREDITS); }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#creditsbtn')) openCredits(); });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.qhelp')) dialog('How to play', rulesHTML()); });

function archDates(first, playedToday) {
  const out = [], end = Date.parse(todayKey() + 'T12:00Z'); let d = Date.parse(first + 'T12:00Z');
  while (d < end) { out.push(new Date(d).toISOString().slice(0, 10)); d += 864e5; }
  if (playedToday && !TESTDAY) out.push(todayKey()); return out.reverse();
}
let DAYOF = null;
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#archlist')) { DAYOF = null; openArchive(); } });
function dayofHTML(o, k) {
  const p = String(o.played(k) || ''), g = Histomingo.GAMES.find(x => x.path === Histomingo.PAGE + '/'),
    date = new Date(k + 'T12:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const score = p.replace(/ pts$/, ' points').replace(/^(\d+)\/(\d+)( groups)?$/, '$1 of $2');
  return Histomingo.archTicket({ id: g ? g.id : '', num: o.num(k), score, detail: 'Played on its day', note: date, body: `<p class="hint" style="margin:0">Each day can be played once, so this one is done.</p>` }) +
    `${Histomingo.archBar(false)}`;
}
function archiveHTML(o) {
  if (DAYOF) return dayofHTML(o, DAYOF);
  const items = archDates(Histomingo.ARCH_FROM || o.first, o.played(todayKey())).map(k => {
    const n = o.num(k), g = o.saved(k), p = o.played(k),
      date = new Date(k + 'T12:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    let st, sq = '';
    if (g && g.over) { const [t, q] = o.done(g); st = `<span class="as done">${t}</span>`; sq = q || ''; }
    else if (p) st = `<span class="as done">${esc(p)}</span>`;
    else st = `<span class="as">${g ? 'In progress' : 'Play'}</span>`;
    return `<li><button data-arch="${k}"><span class="an">${typeof n === 'number' ? '#' + n : '·'}</span><span class="ad"><b>${o.label} ${Histomingo.archNo(n)}</b><small>${date}</small></span>${sq}${st}</button></li>`;
  }).join('');
  return `<section class="panel"><a class="linkbtn" href="${Histomingo.HOME}#archive" style="display:inline-block;margin-bottom:6px">← Calendar of all games</a><div class="backline"><span class="ht">Archive</span></div>
    <p class="hint">Play the past ${o.label.toLowerCase()}s you missed. One try each, on this device. Their years count for their own day, in your ChronoPass.</p>
    ${items ? `<ul class="arch">${items}</ul>` : `<p class="hint">No past ${o.label.toLowerCase()}s yet. Come back tomorrow.</p>`}</section>`;
}
function openDay(k) { if (archDay(k)) { DAYOF = k; openArchive(); return; } playArchive(k); }
const toArchive = () => { location.href = Histomingo.HOME + '#archive'; };
function titleTap() { const m = Histomingo.mode ? Histomingo.mode() : ''; if (m === 'solo' || m === 'friends') window.scrollTo(0, 0); else if (typeof goHome === 'function') goHome(); }
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#brand'); if (t) titleTap(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'brand') titleTap(); });

const TOUCH = matchMedia('(pointer:coarse)').matches;
function share(text) {
  Histomingo.stat('share');
  const manual = () => {
    const el = $('share'); if (el) { el.hidden = false; el.textContent = text; const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} if (ok && el) el.hidden = true;
    toast(ok ? 'Result and link copied.' : 'Copy blocked here. The text is selected: copy it manually.', ok ? 'good' : '');
  };
  if (navigator.share && TOUCH) { navigator.share({ text }).catch(e => { if (e && e.name !== 'AbortError') manual(); }); return; }
  try { navigator.clipboard.writeText(text).then(() => toast('Result and link copied.', 'good'), manual); } catch (e) { manual(); }
}
const pageLink = q => location.origin + location.pathname + (q || '');
const giveUpHTML = () => `<button class="linkbtn giveup" id="giveup">Give up</button>`;
function bindGiveUp(end) {
  const b = $('giveup'); if (!b) return;
  const box = b.closest('.panel'); if (box && !box.classList.contains('t10ask')) box.after(b);
  b.onclick = () => { if (b.dataset.armed) { Histomingo.stat('giveup'); end(); return; } b.dataset.armed = '1'; b.textContent = 'Tap again to give up'; };
}
const statTiles = (played, avg, streak) => `<div class="stgrid"><div class="st"><b>${played}</b><span>played</span></div><div class="st"><b>${avg}</b><span>average</span></div><div class="st"><b>${streak}</b><span>streak</span></div></div>`;
function logSolo(key, add) { Histomingo.stat('fin', 'solo'); const s = load(key, null) || { n: 0 }; s.n++; for (const k in add) s[k] = k === 'best' ? Math.max(s.best || 0, add.best) : (s[k] || 0) + add[k]; store(key, s); }
function logFriends(key, id, place, score, ms) {
  const f = load(key, null) || { n: 0, w: 0, pl: 0, best: 0, k: [] }; if (!place || (f.k || []).includes(id)) return; Histomingo.stat('fin', 'friends');
  f.k = (f.k || []).concat(id).slice(-40); f.n++; if (place === 1) f.w++; f.pl += place; f.best = Math.max(f.best || 0, score || 0);
  if (ms && place === 1) f.fast = f.fast ? Math.min(f.fast, ms) : ms; store(key, f);
}
const friendsOf = key => { const f = load(key, null) || { n: 0, w: 0, pl: 0, best: 0 }; return { n: f.n, w: f.w, place: f.pl, best: f.best, fast: f.fast }; };
function statsPageHTML(o) {
  const A = window.Histomingo && Histomingo.account, dates = Object.keys(o.hist);
  const daily = { n: dates.length, unit: o.unit, streak: streakOf(o.hist), avg: o.avg };
  if (!A) return statTiles(daily.n, daily.avg, daily.streak);
  return A.statsPage(Object.assign({}, o, { dates, daily, lbs: o.lbs(dates) }));
}
const livesHTML = (left, all) => `<span class="tk-dots" aria-label="${left} ${left === 1 ? 'life' : 'lives'} left">${Array.from({ length: all }, (_, i) => `<i class="${i < left ? '' : 'off'}"></i>`).join('')}</span>`;
const dstatsHTML = (streak, played, avg) => `<span class="dstats"><span><b>${streak}</b>streak</span><span><b>${played}</b>played</span><span><b>${avg}</b>average</span></span>`;

const SHEETS = TOUCH || /[?&]kb=1/.test(location.search);
let sheet = null;
const askBtnHTML = ph => `<button type="button" class="askbtn" id="askbtn" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M15.3 15.3L20 20"/></svg>${esc(ph || 'Type an answer…')}</button>`;
function sheetLayer() { let el = $('sheetlayer'); if (!el) { el = document.createElement('div'); el.id = 'sheetlayer'; document.body.appendChild(el); } return el; }
function drawSheetSugg() { const u = $('ssugg'); if (!u || !sheet) return; u.innerHTML = sheet.sugg(sheet.text); u.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => pickSheet(b.dataset.g); }); }
function pickSheet(code) { if (!sheet) return; const f = sheet.pick; closeSheet(); f(code); }
function openSheet(o) {
  sheet = Object.assign({ text: '' }, o);
  const ph = o.ph || 'Type an answer…';
  sheetLayer().innerHTML = `<div class="scrim" id="sscrim"></div><div class="sheet" role="dialog" aria-label="${esc(o.label || 'Type an answer')}">
    ${o.head ? `<div class="q">${o.head}</div>` : ''}
    <input id="sq" placeholder="${esc(ph)}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" aria-label="${esc(ph)}">
    <ul class="sugg" id="ssugg"></ul>
    <div class="bar"><button class="ghost" id="sback">${esc(o.back || 'Back')}</button></div></div>`;
  const q = $('sq');
  q.oninput = e => { sheet.text = e.target.value; drawSheetSugg(); };
  q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const c = sheet.first(sheet.text); if (c) pickSheet(c); } if (e.key === 'Escape') closeSheet(); };
  $('sback').onclick = $('sscrim').onclick = closeSheet;
  drawSheetSugg(); q.focus(); if (o.fit) fitSheet();
}
function fitSheet() {
  const vv = window.visualViewport, el = document.querySelector('#sheetlayer .sheet'); if (!vv || !el) return;
  const u = $('ssugg'); if (u) { u.style.flex = '1 1 auto'; u.style.minHeight = '0'; }
  const fit = () => {
    if (!el.isConnected) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); return; }
    el.style.bottom = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + 'px'; el.style.maxHeight = Math.floor(vv.height) + 'px';
  };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
function closeSheet() { if (!sheet) return; sheet = null; const q = $('sq'); if (q) q.blur(); sheetLayer().innerHTML = ''; }
function bindAsk(o) {
  if (!o || !$('askbtn')) { closeSheet(); return; }
  app.querySelectorAll('#askbtn,[data-ask]').forEach(b => { b.onclick = () => openSheet(o); });
  if (!sheet) return;
  if (sheet.key !== o.key) { closeSheet(); return; }
  const text = sheet.text; Object.assign(sheet, o, { text });
  const h = document.querySelector('#sheetlayer .q'); if (h && o.head) h.innerHTML = o.head; drawSheetSugg();
}
