// Histomingo Events lab: three trial formats for Events (Bank, Place, Quiz).
// Héctor (2026-12-13) asked for all three so he can compare them; they sit in their own
// "Events lab" row on the home screen and keep their own results, apart from the 9 games.
const LAB = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const dayKey = () => (window.Histomingo && Histomingo.dayKey) ? Histomingo.dayKey() : new Date().toISOString().slice(0, 10);
  function seedOf(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function rngFrom(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // Objective categories, the same rules as Events (dates by year, region where it happened).
  const CATS = [];
  const add = (fam, label, desc, test) => CATS.push({ id: CATS.length, fam, label, desc, test });
  add('era', 'Before 500 CE', 'Happened before the year 500.', e => e.y < 500);
  add('era', '500–1499', 'Happened between 500 and 1499.', e => e.y >= 500 && e.y < 1500);
  add('era', '1500–1799', 'Happened between 1500 and 1799.', e => e.y >= 1500 && e.y < 1800);
  add('era', '1800–1899', 'Happened in the 1800s.', e => e.y >= 1800 && e.y < 1900);
  add('era', '1900–1949', 'Happened between 1900 and 1949.', e => e.y >= 1900 && e.y < 1950);
  add('era', '1950 or later', 'Happened in 1950 or later.', e => e.y >= 1950);
  add('region', 'Europe', 'Took place mainly in Europe.', e => e.r === 'EU');
  add('region', 'Asia', 'Took place mainly in Asia.', e => e.r === 'AS');
  add('region', 'Middle East & Africa', 'Took place mainly in the Middle East or Africa.', e => e.r === 'ME' || e.r === 'AF');
  add('region', 'The Americas', 'Took place mainly in North, Central or South America.', e => e.r === 'AM');
  add('type', 'War or battle', 'A war, battle, siege or invasion.', e => e.type.includes('war'));
  add('type', 'Politics & law', 'Treaties, revolutions, laws, rulers and states.', e => e.type.includes('politics'));
  add('type', 'Science & invention', 'Discoveries, inventions, medicine and spaceflight.', e => e.type.includes('science'));
  add('type', 'Culture & religion', 'Monuments, art, books, religion and sport.', e => e.type.includes('culture'));
  add('type', 'Exploration', 'Voyages and expeditions.', e => e.type.includes('exploration'));
  add('type', 'Crisis or disaster', 'Plagues, collapses, crashes and disasters.', e => e.type.includes('crisis'));
  add('trait', 'Treaty or charter', 'A treaty, declaration, charter or accord.', e => e.tags.includes('treaty'));
  add('trait', 'Revolution or uprising', 'A political, social or religious revolution.', e => e.tags.includes('revolution'));
  add('trait', 'Empire milestone', 'The rise, peak or fall of an empire.', e => e.tags.includes('empire'));
  const EV = EVENTS.filter(e => !e.ap);  // events with a firm date only
  CATS.forEach(k => { k.set = new Set(EV.filter(k.test).map(e => e.c)); });
  const byCode = Object.fromEntries(EVENTS.map(e => [e.c, e]));
  const fits = (e, k) => k.set.has(e.c);

  // bipartite matching: can every cell get its own event?
  function matching(cells) {
    const own = new Map();
    const tryCell = (i, seen) => {
      for (const c of cells[i]) { if (seen.has(c)) continue; seen.add(c); if (!own.has(c) || tryCell(own.get(c), seen)) { own.set(c, i); return true; } }
      return false;
    };
    for (let i = 0; i < cells.length; i++) if (!tryCell(i, new Set())) return null;
    const out = Array(cells.length); own.forEach((i, c) => out[i] = c); return out;
  }
  const dayLabel = () => new Date(dayKey() + 'T12:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const yearText = e => (e.ap ? 'c. ' : '') + fmtYear(e.y);

  // page chrome
  function head(title, sub) {
    return `<header class="top"><h1 class="brand" onclick="location.href='../../'">${title}</h1><span class="coord">${esc(sub)}</span></header>`;
  }
  const homeLink = () => `<a class="ghost" href="../../" style="text-decoration:none;text-align:center">Back to Histomingo</a>`;
  function done(id, label) { const r = load('hlab-res', {}); r[id] = { d: dayKey(), l: label }; store('hlab-res', r); }
  function toast(msg, kind) {
    let t = document.getElementById('labtoast'); if (!t) { t = document.createElement('div'); t.id = 'labtoast'; document.body.appendChild(t); }
    t.className = 'toast ' + (kind || ''); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 1800);
  }
  return { esc, dayKey, dayLabel, seedOf, rngFrom, shuffle, load, store, CATS, EV, byCode, fits, matching, yearText, head, homeLink, done, toast };
})();
