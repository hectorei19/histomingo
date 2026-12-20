/* Histomingo account: one Google/email sign-in (Firebase Authentication) for the whole site.
   Every page loads it in its <head>, right after ../brand/mingo.js, so Histomingo.account is there for the page's own
   scripts; it starts once the page has loaded. When brand/firebase-config.js has no apiKey yet, the site works offline/locally. */
(function () {
  'use strict';
  const G = window.Histomingo; if (!G) return;
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  };
  const json = k => { try { return JSON.parse(ls.get(k) || 'null'); } catch (e) { return null; } };
  const put = (k, v) => ls.set(k, JSON.stringify(v));
  const esc = G.esc;
  const TEST = (() => { try { return new URLSearchParams(location.search).has('test'); } catch (e) { return false; } })();
  let OWN = false;

  const T = () => G.dayKey();
  function simple(hist, daily, rank) {
    return {
      get: d => (json(hist) || {})[d],
      put: (d, e) => { const h = json(hist) || {}; h[d] = e; put(hist, h); },
      dates: () => Object.keys(json(hist) || {}),
      today: () => { const x = json(daily); return x && x.date === T() && x.over && x.S ? { j: x, r: rank(x.S) } : null; },
      adopt: j => { const x = json(daily); if (!(x && x.date === T() && JSON.stringify(x) === JSON.stringify(j))) { put(daily, j); return true; } return false; }
    };
  }
  function monuments(L, P) {
    P = P || 'hmw';
    return {
      get: d => ((json(P + '-hist') || {})[d] || {})[L],
      put: (d, e) => { const h = json(P + '-hist') || {}; h[d] = Object.assign(h[d] || {}, { [L]: e }); put(P + '-hist', h); },
      dates: () => { const h = json(P + '-hist') || {}; return Object.keys(h).filter(d => h[d] && h[d][L] != null); },
      today: () => {
        const x = json(P + '-daily'), g = x && x.date === T() && x[L];
        return g && g.over ? { j: g, r: { s: g.qs.filter(q => q.st === 'right').length, m: g.qs.reduce((n, q) => n + q.tries.length, 0) } } : null;
      },
      adopt: j => {
        let x = json(P + '-daily'); if (!(x && x.date === T())) x = { date: T(), over: false };
        if (JSON.stringify(x[L]) === JSON.stringify(j)) return false; x[L] = j; x.over = true; put(P + '-daily', x); return true;
      }
    };
  }
  const ADAPT = {
    connections: simple('hcx-hist', 'hcx-daily', S => ({ s: (S.found || []).length, m: (S.mistakes || 0) + (+S.hc || 0) })),
    top10: simple('ht10-hist', 'ht10-daily', S => ({ s: (S.found || []).length, m: (S.wrong || []).length })),
    'mon-easy': monuments('easy'), 'mon-normal': monuments('normal'), 'mon-hard': monuments('hard'), 'por-normal': monuments('normal', 'hpo'),
    customs: simple('hcu-hist', 'hcu-daily', S => ({ x3: 1, s: (S.qs || []).reduce((n, q) => n + G.clFlag(q), 0), r: (S.qs || []).filter(q => q.st === 'right').length, m: (S.qs || []).reduce((n, q) => n + (q.tries || []).length, 0) })),
    chronicle: simple('hch-hist', 'hch-daily', S => ({ x3: 1, s: (S.qs || []).reduce((n, q) => n + G.clFlag(q), 0), r: (S.qs || []).filter(q => q.st === 'right').length, m: (S.qs || []).reduce((n, q) => n + (q.tries || []).length, 0) })),
    impostor: simple('him-hist', 'him-daily', S => ({ x3: 1, s: (S.qs || []).reduce((n, q) => n + G.impRound(q), 0), r: (S.qs || []).filter(q => q.st === 'right').length, m: (S.qs || []).filter(q => q.st === 'wrong' && q.pick).length })),
    compass: simple('htc-hist', 'htc-daily', S => ({ x3: 1, s: (S.qs || []).reduce((n, q) => n + (q.st === 'right' ? +q.p || 0 : 0), 0), r: (S.qs || []).filter(q => q.st === 'right').length, m: (S.qs || []).reduce((n, q) => n + (q.tries || []).length, 0) }))
  };

  let waitFor = new Set();
  let ok = false, failed = false, db = null, user, name = '', watchers = [];
  const LAST = json('hm-acct');
  const lastUser = () => LAST && LAST.u ? { uid: LAST.u, displayName: LAST.dn || '', email: LAST.e || '' } : LAST && LAST.guest ? null : undefined;
  if (LAST && LAST.u && LAST.n) name = LAST.n;
  const who = () => failed ? null : user !== undefined ? user : lastUser();
  const meId = () => { const w = who(); return w && w.uid; };
  function remember() { put('hm-acct', user ? { u: user.uid, n: name, dn: user.displayName || '', e: user.email || '' } : { guest: 1 }); }
  function script(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function hasFBConfig() { return !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.FIREBASE_CONFIG.databaseURL); }

  async function boot() {
    OWN = typeof window.initAuth === 'function';
    if (!hasFBConfig()) {
      user = null; failed = true; holdOff(); changed(); return;
    }
    trialCheck();
    try {
      if (typeof firebase === 'undefined') await script(SDK + 'firebase-app-compat.js');
      if (typeof firebase.auth !== 'function') await script(SDK + 'firebase-auth-compat.js');
      if (typeof firebase.database !== 'function') await script(SDK + 'firebase-database-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
      db = firebase.database(); ok = true; statsOn();
    } catch (e) {
      ok = false; failed = true; user = null; holdOff(); changed(); return;
    }
    firebase.auth().onAuthStateChanged(onUser); emailLinkIn();
    if (!OWN) firebase.auth().getRedirectResult().catch(authError);
  }
  const TS = () => firebase.database.ServerValue.TIMESTAMP;

  const COUNT = false;
  let seen = 0;
  function count() {}
  function once() {}
  function statsOn() {}
  const uid = () => user && user.uid;

  const DEVICE_KEYS = [
    'hf-daily', 'hf-hist', 'hf-games', 'hf-arch', 'hf-user', 'he-daily', 'he-hist', 'he-games', 'he-arch', 'he-user',
    'hcx-daily', 'hcx-hist', 'ht10-daily', 'ht10-hist', 'hmw-daily', 'hmw-hist', 'hmw-miss', 'hmw-train',
    'hm-pass', 'hm-days', 'hm-acct', 'hm-lbc', 'hm-ranks', 'hcx-solo', 'hcx-friends', 'ht10-solo', 'ht10-friends',
    'hmw-friends', 'hm-feats', 'hcu-daily', 'hcu-hist', 'hcu-arch', 'hcu-solo', 'hcu-diff',
    'hch-daily', 'hch-hist', 'hch-arch', 'hch-solo', 'hch-diff', 'him-daily', 'him-hist', 'him-arch',
    'hcx-arch', 'ht10-arch', 'hmw-arch', 'htc-arch', 'him-solo', 'him-diff', 'hm-ms',
    'hpo-daily', 'hpo-hist', 'hpo-miss', 'hpo-train', 'hpo-friends', 'hpo-arch'
  ];

  function onUser(u) {
    const was = user; user = u || null; if (!user) holdOff();
    if (!seen) seen = 1;
    if (was && !user) { DEVICE_KEYS.forEach(k => ls.set(k, null)); ls.set('hm-acct', null); location.reload(); return; }
    if (user) { if (!(LAST && LAST.u === user.uid)) name = ''; loadName(); }
    remember(); changed(); if (user) setTimeout(scanFeats, 2500);
  }
  function authError(e) {
    const c = (e && e.code) || '';
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
    say(c === 'auth/unauthorized-domain' || c === 'auth/operation-not-allowed' ? 'Sign-in is not set up yet for this site.' : 'Could not sign in. Try again.');
  }
  function say(msg) { if (typeof window.toast === 'function') window.toast(msg, 'bad'); else alert(msg); }
  function signIn() { openSignIn(); }
  function google() {
    if (!ok) { say('Online accounts are not configured yet (see brand/firebase-config.js).'); return; }
    const p = new firebase.auth.GoogleAuthProvider();
    firebase.auth().signInWithPopup(p).catch(e => { if (e && e.code === 'auth/popup-blocked') firebase.auth().signInWithRedirect(p); else authError(e); });
  }
  function signOut() { if (ok) firebase.auth().signOut().catch(() => {}); }

  const TRIAL = 7, LAUNCH_DAY = '2027-02-01';
  const LAUNCHED = () => T() >= LAUNCH_DAY;
  const GAME_PAGE = /\/(figures|events|connections|top10|monuments|customs|chronicle|impostor|compass|portraits)\//.test(location.pathname);
  const ROOM_LINK = (() => { try { const u = new URLSearchParams(location.search); return u.has('room') || u.has('party'); } catch (e) { return false; } })();
  const EMAIL_LINK = /[?&]oobCode=/.test(location.search) && /[?&]mode=signIn/.test(location.search);
  const allDays = () => { const d = json('hm-trial'); return Array.isArray(d) ? d.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)) : []; };
  const trialDays = () => { const from = T() >= LAUNCH_DAY ? LAUNCH_DAY : '9999'; return allDays().filter(x => x >= from); };
  function trialState() {
    const d = trialDays(), k = T(), i = d.indexOf(k);
    return { on: LAUNCHED(), day: i >= 0 ? i + 1 : Math.min(d.length + 1, TRIAL + 1), left: Math.max(0, TRIAL - (i >= 0 ? i + 1 : d.length + 1)), over: LAUNCHED() && i < 0 && d.length >= TRIAL, max: TRIAL };
  }
  function trialCheck() {
    const u = who(), free = u !== null || ROOM_LINK || TEST || failed || EMAIL_LINK || !ok;
    if (free || !LAUNCHED()) { wall(false); return; }
    const all = allDays(), k = T(); if (GAME_PAGE && !all.includes(k) && trialDays().length < TRIAL) { all.push(k); put('hm-trial', all); }
    wall(trialState().over);
  }
  function wall(on) {
    let w = document.getElementById('gm-wall');
    if (!on) { if (w) { w.remove(); document.documentElement.classList.remove('gm-walled'); } return; }
    if (w || !document.body) return;
    let km = 0; try { km = G.geo().km; } catch (e) {}
    const have = km > 0 ? '<p>You\'ve travelled <b>' + EU(Math.round(km)) + ' yrs</b>. Sign in to keep them and keep playing. Histomingo is free, always.</p>'
      : '<p>Sign in to keep playing every day. Histomingo is free, always.</p>';
    w = document.createElement('div'); w.id = 'gm-wall'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<div class="gm-wallcard">' + G.mingo('head', 44) + '<h2>You\'ve played ' + TRIAL + ' days as a guest</h2>' +
      '<div class="gm-walldots" aria-hidden="true">' + '<i></i>'.repeat(TRIAL) + '</div>' + have +
      '<ul><li>Your ChronoPass, years and streak, on any device</li><li>Your name in the daily rankings</li><li>Every game, every day</li></ul>' +
      '<div class="gm-auth">' + authButtons() + '</div></div>';
    document.body.appendChild(w); document.documentElement.classList.add('gm-walled');
  }

  const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function authButtons() {
    return '<button class="gm-wallg" data-gm-google><i aria-hidden="true">G</i>Continue with Google</button>' +
      '<button class="gm-walle" data-gm-email><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>Continue with email</button>';
  }
  function emailForm(box, again) {
    box.innerHTML = '<label class="gm-lab" for="gm-mail">' + (again ? 'Type your email again to finish signing in' : 'Your email') + '</label>' +
      '<input id="gm-mail" class="gm-input" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc(ls.get('hm-email') || '') + '">' +
      '<p class="gm-nmst" aria-live="polite"></p>' +
      '<button class="gm-big coral" data-gm-mailsend>' + (again ? 'Sign in' : 'Send me a sign-in link') + '</button>' +
      (again ? '' : '<p class="gm-mailnote">No password. We email you a link, tap it and you\'re in.</p>');
    box.dataset.again = again ? '1' : ''; const i = box.querySelector('input'); setTimeout(() => i.focus(), 50);
  }
  function emailSent(box, mail) {
    box.innerHTML = '<div class="gm-sent"><b>Check your email</b><p>We sent a sign-in link to <b>' + esc(mail) + '</b>.</p><button class="gm-text" data-gm-email>Use another email</button></div>';
  }
  function emailSend(box) {
    const inp = box.querySelector('input'), st = box.querySelector('.gm-nmst'), mail = (inp.value || '').trim();
    if (!EMAIL_OK.test(mail)) { st.className = 'gm-nmst bad'; st.textContent = 'That doesn\'t look like an email.'; return; }
    if (!ok) { st.className = 'gm-nmst bad'; st.textContent = 'Online accounts are not configured yet.'; return; }
    const btn = box.querySelector('[data-gm-mailsend]'); btn.disabled = true;
    if (box.dataset.again) { finishEmail(mail); return; }
    const url = location.origin + location.pathname;
    firebase.auth().sendSignInLinkToEmail(mail, { url, handleCodeInApp: true }).then(() => { ls.set('hm-email', mail); emailSent(box, mail); })
      .catch(() => { btn.disabled = false; st.className = 'gm-nmst bad'; st.textContent = 'Could not send the email. Try again.'; });
  }
  function finishEmail(mail) {
    firebase.auth().signInWithEmailLink(mail, location.href).then(() => { ls.set('hm-email', null); G.closeWindow(); cleanLink(); })
      .catch(() => { cleanLink(); G.closeWindow(); say('Could not sign in. Try again.'); });
  }
  function cleanLink() { try { const u = new URL(location.href); ['apiKey', 'oobCode', 'mode', 'lang', 'continueUrl', 'tenantId'].forEach(k => u.searchParams.delete(k)); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {} }
  function emailLinkIn() {
    if (!ok || !firebase.auth().isSignInWithEmailLink(location.href)) return;
    const mail = ls.get('hm-email'); if (mail) { finishEmail(mail); return; }
    const box = G.openWindow('<div class="gm-res hw"><div class="gm-band">' + bico('mail') + '<b>Sign in</b></div><div class="gm-rbody"><div class="gm-auth"></div></div></div>', 'Sign in');
    emailForm(box.querySelector('.gm-auth'), true);
  }
  function openSignIn() {
    if (!hasFBConfig()) {
      mwin('Sign in', '<p class="gm-signp">Histomingo is currently running locally/offline. To enable Google sign-in, rankings and online rooms, add your Firebase web config in <code>brand/firebase-config.js</code>.</p>');
      return;
    }
    mwin('Sign in', '<p class="gm-signp">Free, always. Keep your ChronoPass on any device and join the ranking.</p><div class="gm-auth">' + authButtons() + '</div>');
  }

  /* ---------- player names ---------- */
  const NAME_DAYS = 30, NAME_MS = NAME_DAYS * 864e5;
  const ACC = { a: 'àáâäãå', e: 'èéêë', i: 'ìíîï', o: 'òóôöõ', u: 'ùúûü', n: 'ñ', c: 'ç', y: 'ýÿ' };
  const nameKey = v => { let s = String(v || '').toLowerCase().split(' ').join(''); for (const [b, l] of Object.entries(ACC)) for (const ch of l) s = s.split(ch).join(b); return s; };
  const cleanName = v => String(v || '').replace(/\s+/g, ' ').trim();
  const fmtName = v => cleanName(v).toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
  const NAME_OK = /^[A-Za-z0-9 àáâäãåèéêëìíîïòóôöõùúûüñçýÿÀÁÂÄÃÅÈÉÊËÌÍÎÏÒÓÔÖÕÙÚÛÜÑÇÝ]+$/;
  const BAD = ['fuck', 'shit', 'cunt', 'nigger', 'nigga', 'fagot', 'faggot', 'bitch', 'whore', 'slut', 'asshole', 'pussy', 'penis', 'retard', 'hitler', 'nazi', 'porn',
    'puta', 'puto', 'mierda', 'joder', 'polla', 'gilipollas', 'maricon', 'cabron', 'zorra', 'follar', 'verga', 'pendejo', 'chinga', 'coño'].map(nameKey);
  function nameProblem(v) {
    const n = cleanName(v), k = nameKey(n);
    if (!n) return 'Type a name.'; if (!NAME_OK.test(n)) return 'Only letters, numbers and spaces.';
    if (n.length > 16) return 'At most 16 characters.'; if (k.length < 3) return 'At least 3 letters or numbers.';
    if (BAD.some(b => k.includes(b))) return 'Please choose another name.';
    return '';
  }
  let NAMES = json('hm-pnames') || {}, MYP = null;
  const NAMES_T = json('hm-pnames-t') || {}, asked = new Set(), missingIds = new Set(); let nameQ = [], nameT = 0;
  function wantName(id) {
    if (!id || typeof id !== 'string' || asked.has(id) || !db || TEST) return; asked.add(id);
    if (Date.now() - (+NAMES_T[id] || 0) < 864e5) { if (!NAMES[id]) missingIds.add(id); return; }
    nameQ.push(id); if (!nameT) nameT = setTimeout(askNames, 60);
  }
  function askNames() {
    nameT = 0; const ids = nameQ; nameQ = []; let moved = false;
    Promise.all(ids.map(id => db.ref('pnames/' + id + '/n').once('value').then(s => {
      const n = s.val(); NAMES_T[id] = Date.now();
      if (typeof n === 'string') { if (NAMES[id] !== n) { NAMES[id] = n; moved = true; } }
      else { if (NAMES[id]) { delete NAMES[id]; moved = true; } missingIds.add(id); }
    }).catch(() => {}))).then(() => { put('hm-pnames-t', NAMES_T); if (moved) { put('hm-pnames', NAMES); changed('names'); } });
  }
  const nameOf = (id, fallback) => { wantName(id); return fmtName((id && NAMES[id]) || fallback) || 'Player'; };
  const backfill = () => {};
  function setName(n) { name = fmtName(n); ls.set('hf-user', n); ls.set('he-user', n); if (user) remember(); G.refreshPass(); }
  function loadName() {
    const id = uid();
    db.ref('users/' + id + '/profile').once('value').then(s => {
      if (uid() !== id) return; const v = s.val();
      if (v && v.name) setName(v.name); else { holdOff(); if (!OWN) askName(); }
      syncAll(); changed();
    }).catch(() => holdOff());
  }
  function knownNames() { const m = {}; for (const id in NAMES) m[id] = NAMES[id]; return m; }
  function nameFree(v) {
    const k = nameKey(cleanName(v)), me = uid(), K = knownNames();
    if (Object.entries(K).some(([id, n]) => id !== me && nameKey(cleanName(n)) === k)) return Promise.resolve('taken');
    return db.ref('names/' + k).once('value').then(s => { const w = s.val(); return !w ? 'free' : w === me ? 'mine' : 'taken'; });
  }
  function claimName(v, first) {
    const id = uid(), n = fmtName(v), k = nameKey(n), bad = nameProblem(n);
    if (bad) return Promise.reject(new Error(bad)); if (!id || !db) return Promise.reject(new Error('Sign in first.'));
    return nameFree(n).then(f => {
      if (f === 'taken') throw new Error('Taken. Try another name.');
      const up = { ['names/' + k]: id, ['pnames/' + id]: { n, k, t: first ? 0 : TS() }, ['users/' + id + '/profile']: { name: n } };
      if (MYP && MYP.k && MYP.k !== k) up['names/' + MYP.k] = null;
      return db.ref().update(up).catch(() => { throw new Error('Could not save your name. Try again.'); });
    }).then(() => { MYP = { n, k, t: first ? 0 : Date.now() }; NAMES[id] = n; put('hm-pnames', NAMES); setName(n); changed('myname'); return n; });
  }
  function firstName(v) {
    const id = uid(); if (!id || !db) return Promise.reject(new Error('Sign in first.'));
    return db.ref('users/' + id + '/profile').once('value').then(s => { const x = s.val(); if (x && x.name) { setName(x.name); return x.name; } return claimName(v, true); });
  }
  const nextChange = () => MYP && MYP.t ? Math.max(0, MYP.t + NAME_MS - Date.now()) : 0;
  function nameWindow(first) {
    const cur = first ? ((user.displayName || '').trim().split(/\s+/)[0] || '').slice(0, 16) : name, wait = first ? 0 : nextChange();
    const when = wait ? new Date(Date.now() + wait).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
    const note = first ? 'It appears in the daily ranking of every game.' : '3 to 16 letters, numbers or spaces. You can change it once every ' + NAME_DAYS + ' days.';
    const body = wait ? '<p class="gm-nmwait">You changed your name recently. You can change it again on <b>' + esc(when) + '</b>.</p>'
      : '<label class="gm-lab" for="gm-name">Your name in Histomingo</label><input id="gm-name" class="gm-input" maxlength="16" autocomplete="nickname" placeholder="Your name" value="' + esc(cur) + '">' +
        '<p class="gm-nmst" aria-live="polite"></p><p class="gm-note" style="text-align:left">' + note + '</p>' +
        '<button class="gm-big coral" data-gm-act="savename" disabled>Save name</button>';
    const box = G.openWindow('<div class="gm-res gm-namebox"><div class="gm-band">' + bico('user') + '<b>' + (first ? 'Welcome aboard' : 'Change name') + '</b></div><div class="gm-rbody">' + body +
      (first ? '' : '<button class="gm-text" data-gm-act="close">Close</button>') + '</div></div>', first ? 'Choose your name' : 'Change name');
    const inp = box.querySelector('#gm-name'); if (!inp) return;
    const st = box.querySelector('.gm-nmst'), btn = box.querySelector('[data-gm-act="savename"]'); let ask = 0, tm = 0;
    const show = (cls, t, okay) => { st.className = 'gm-nmst' + (cls ? ' ' + cls : ''); st.textContent = t; inp.classList.toggle('bad', cls === 'bad'); inp.classList.toggle('good', cls === 'good'); btn.disabled = !okay; };
    const check = () => {
      clearTimeout(tm); const n = cleanName(inp.value), bad = nameProblem(n), me = ++ask;
      if (!first && fmtName(n) === name) { show('', 'This is your name now.', false); return; }
      if (bad) { show(n ? 'bad' : '', n ? '✗ ' + bad : '', false); return; }
      show('', 'Checking…', false);
      tm = setTimeout(() => nameFree(n).then(f => { if (me !== ask) return; f === 'taken' ? show('bad', '✗ Taken. Try another name.', false) : show('good', '✓ ' + fmtName(n) + (f === 'mine' ? ' is yours' : ' is free'), true); })
        .catch(() => { if (me === ask) show('', '', true); }), 300);
    };
    const save = () => {
      if (btn.disabled) return; btn.disabled = true;
      (first ? firstName(inp.value) : claimName(inp.value)).then(() => { G.closeWindow(); if (first && !OWN) Object.keys(ADAPT).forEach(syncGame); changed(); })
        .catch(e => show('bad', '✗ ' + ((e && e.message) || 'Could not save your name.'), false));
    };
    box._acts = { savename: save }; inp.addEventListener('input', check); inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
    check(); setTimeout(() => inp.focus(), 50);
  }
  function askName() { nameWindow(true); }
  function changeMyName() {
    const id = uid(); if (!id || !db) { say('One moment, signing you in…'); return; }
    db.ref('pnames/' + id).once('value').then(s => { if (uid() !== id) return; MYP = s.val(); nameWindow(false); }).catch(() => nameWindow(false));
  }

  function syncAll() {
    if (!uid() || !db) return; syncPass(); syncDays(); archRank();
    if (!OWN) { Object.keys(ADAPT).forEach(syncGame); syncGrid('figures/daily', 'hf-hist'); syncGrid('events/daily', 'he-hist'); }
    syncArch();
  }
  function syncGrid(path, key) {
    const id = uid();
    db.ref('users/' + id + '/' + path).once('value').then(s => {
      if (uid() !== id) return; const R = s.val() || {}, h = json(key) || {}; let moved = false;
      for (const [d, v] of Object.entries(R)) { if (!v || typeof v !== 'object') continue; const { j, ...e } = v; if (JSON.stringify(h[d]) !== JSON.stringify(e)) { h[d] = e; moved = true; } }
      if (moved) { put(key, h); changed('adopt'); }
    }).catch(() => {});
  }
  function syncArch() {
    const id = uid(); if (!id || !db || TEST) return; const k = T();
    G.GAMES.forEach(g => {
      if (!g.arch || g.id === 'figures' || g.id === 'events') return;
      const ref = db.ref('users/' + id + '/arch/' + g.id);
      ref.once('value').then(s => {
        if (uid() !== id) return; const R = s.val() || {}, a = json(g.arch) || {}, up = {}; let moved = false;
        for (const [d, v] of Object.entries(R)) {
          if (!v || typeof v.j !== 'string') continue;
          try { const x = JSON.parse(v.j); if (!G.archDone(x) || JSON.stringify(a[d]) === v.j) continue; a[d] = x; moved = true; } catch (e) {}
        }
        for (const d in a) { const x = a[d]; if (!R[d] && /^\d{4}-\d{2}-\d{2}$/.test(d) && d < k && G.archDone(x)) up[d] = Object.assign({ j: JSON.stringify(x) }, /^\d{4}-\d{2}-\d{2}$/.test(x.pd || '') ? { pd: x.pd } : {}); }
        if (moved) { put(g.arch, a); changed('adopt'); }
        for (const d in up) ref.child(d).transaction(cur => cur ? undefined : up[d]).catch(() => {});
      }).catch(() => {});
    });
  }
  const asList = x => Array.isArray(x) ? x.filter(Boolean) : x ? Object.values(x) : [];
  function syncPass() {
    const id = uid(), ref = db.ref('users/' + id + '/pass');
    ref.once('value').then(s => {
      if (uid() !== id) return; const R = s.val(), L = G.pass(), since = (a, b) => !a ? b : !b ? a : a < b ? a : b; let M;
      if (!R) M = { n: L.n, since: L.since, list: L.list };
      else if (L.u === id) M = { n: Math.max(R.n || 0, L.n), since: since(R.since, L.since), list: asList(R.list).length >= L.list.length ? asList(R.list) : L.list };
      else M = { n: (R.n || 0) + L.n, since: since(R.since, L.since), list: [...asList(R.list), ...L.list].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0).slice(-240) };
      const A = Object.assign({}, G.atlasFromList ? G.atlasFromList(M.list) : {}); [R && R.atlas, G.atlas(L)].forEach(o => { for (const c in o || {}) A[c] = (A[c] || 0) | (+o[c] || 0); }); M.atlas = A;
      put('hm-pass', Object.assign({}, M, { u: id })); ref.set(M).catch(() => {}); G.refreshPass(); changed();
    }).catch(() => {});
  }
  G.onStamp(x => {
    const id = uid(), p = json('hm-pass'); if (!id || !db || !p || p.u !== id) return;
    db.ref('users/' + id + '/pass').transaction(cur => {
      cur = cur || { n: 0, since: x.d, list: [] }; const l = asList(cur.list); l.push(x);
      const at = Object.assign({}, cur.atlas || {}), b = x.c && G.ABIT(x.g); if (b) at[x.c] = (at[x.c] || 0) | b;
      return { n: (cur.n || 0) + 1, since: cur.since || x.d, list: l.slice(-240), atlas: at };
    }).catch(() => {});
    markToday();
  });
  function syncDays() {
    const id = uid(), ref = db.ref('users/' + id + '/days');
    ref.once('value').then(s => {
      if (uid() !== id) return; const R = s.val() || {}, L = G.days(), up = {};
      L.forEach(d => { if (!R[d]) up[d] = 1; });
      put('hm-days', [...new Set([...Object.keys(R), ...L])].sort().slice(-400));
      if (Object.keys(up).length) ref.update(up).catch(() => {}); changed();
    }).catch(() => {});
  }
  let marked = '';
  function markToday() { const k = T(), id = uid(); if (!id || marked === id + k) return; marked = id + k; db.ref('users/' + id + '/days/' + k).set(1).catch(() => {}); }

  function syncGame(g) {
    const id = uid(), A = ADAPT[g], ref = db.ref('users/' + id + '/hist/' + g), k = T();
    ref.once('value').then(s => {
      if (uid() !== id) return; const R = s.val() || {}, up = {}; let moved = false;
      for (const [d, v] of Object.entries(R)) if (v && v.e != null && JSON.stringify(A.get(d)) !== JSON.stringify(v.e)) { A.put(d, v.e); moved = true; }
      for (const d of A.dates()) if (!R[d] && d !== k && A.get(d) != null) up[d] = { e: A.get(d) };
      if (Object.keys(up).length) ref.update(up).catch(() => {});
      const r = R[k]; if (r && r.j) { try { if (A.adopt(JSON.parse(r.j))) moved = true; } catch (e) {} if (r.r && r.d) submit(g, k, r.r); } else if (!r) record(g);
      if (moved) changed('adopt'); holdOff(g);
    }).catch(() => holdOff(g));
  }
  function record(g) {
    const id = uid(), A = ADAPT[g], k = T(), t = A && A.today(); if (!id || !db || TEST || !t) return; markToday();
    const e = A.get(k), entry = { e: e == null ? null : e, j: JSON.stringify(t.j), r: t.r, d: k };
    db.ref('users/' + id + '/hist/' + g + '/' + k).transaction(cur => cur ? undefined : entry)
      .then(x => { if (x.committed) submit(g, k, t.r); else syncGame(g); }).catch(() => {});
  }
  function done(g) { G.stat('fin', 'daily'); if (uid()) record(g); else changed(); }

  let archBusy = false;
  function archRank() {
    const id = uid(); if (!id || !db || TEST || !name || archBusy || !G.ARL) return;
    const k = T(), c = json('hm-archlb'), S = c && c.u === id && c.s ? c : { u: id, s: {} }, todo = [];
    G.GAMES.forEach(g => {
      const f = G.ARL[g.id], a = f && g.arch && json(g.arch); if (!a || typeof a !== 'object') return;
      for (const d in a) { const x = a[d]; if (!G.archDone(x) || !/^\d{4}-\d{2}-\d{2}$/.test(d) || d >= k) continue; const key = f[0](x) + '/' + d; if (!S.s[key]) todo.push([key, f[1](x), x.pd]); }
    });
    if (!todo.length) return; archBusy = true;
    const mark = key => { const c2 = json('hm-archlb'), M = c2 && c2.u === id && c2.s ? c2 : { u: id, s: {} }; M.s[key] = 1; put('hm-archlb', M); };
    Promise.all(todo.map(([key, r, pd]) => db.ref(key + '/' + id).set(Object.assign({ name: name.slice(0, 16), t: TS(), ar: 1 }, r, /^\d{4}-\d{2}-\d{2}$/.test(pd || '') ? { pd } : {}))
      .then(() => mark(key), () => {}))).then(() => { archBusy = false; if (uid() === id) changed(); });
  }

  waitFor = new Set((() => {
    const m = location.pathname.match(/\/(connections|top10|monuments|customs|chronicle|impostor|compass|portraits)\//);
    if (!m || !(LAST && LAST.u) || TEST || ROOM_LINK || !hasFBConfig()) return [];
    return (m[1] === 'monuments' ? ['mon-normal'] : m[1] === 'portraits' ? ['por-normal'] : [m[1]]).filter(g => !ADAPT[g].today());
  })());
  function holdOff(g) { if (g) waitFor.delete(g); else waitFor.clear(); if (!waitFor.size) document.documentElement.classList.remove('gm-wait'); }
  if (waitFor.size) {
    document.documentElement.classList.add('gm-wait');
    const st = document.createElement('style');
    st.textContent = 'html.gm-wait #app{position:relative}html.gm-wait #app>:not(.gm-top):not(.gm-bar){visibility:hidden}html.gm-wait #app::after{content:"Opening today\'s game…";position:absolute;left:0;right:0;top:132px;text-align:center;color:var(--muted,#9aa3b8);font-size:15px}';
    document.head.appendChild(st); setTimeout(() => holdOff(), 5000);
  }

  const LB = {}, lbRef = {}, sent = {};
  (() => { const c = json('hm-lbc') || {}; for (const g in c) if (c[g] && c[g].date === T() && c[g].rows) LB[g] = { date: c[g].date, rows: G.fairRows(c[g].rows, c[g].date), old: true }; })();
  function keepLB(g) { const c = json('hm-lbc') || {}; for (const k in c) if (!c[k] || c[k].date !== T()) delete c[k]; c[g] = { date: LB[g].date, rows: LB[g].rows }; put('hm-lbc', c); }
  function submit(g, k, r) {
    const id = uid(); if (!id || !name || TEST || k !== T()) return; const key = id + g + k;
    if (sent[key] || (LB[g] && LB[g].date === k && LB[g].rows && LB[g].rows[id])) return; sent[key] = 1;
    const sec = G.clock && G.clock.secs(g.indexOf('mon-') === 0 ? 'monuments' : g.indexOf('por-') === 0 ? 'portraits' : g, k);
    db.ref('lb/' + g + '/' + k + '/' + id).set(Object.assign({ name: name.slice(0, 16), s: r.s, m: r.m || 0, t: TS() }, r.r != null ? { r: r.r } : {}, r.x3 ? { x3: 1 } : {}, sec ? { sec } : {})).catch(() => {});
  }
  function watch(g) {
    if (!ok || TEST) return; const k = T(); if (lbRef[g] && lbRef[g].day === k) return;
    if (lbRef[g]) lbRef[g].off(); if (!(LB[g] && LB[g].date === k)) LB[g] = { date: k, rows: null };
    lbRef[g] = db.ref('lb/' + g + '/' + k); lbRef[g].day = k;
    lbRef[g].on('value', s => { LB[g] = { date: k, rows: G.fairRows(s.val() || {}, k) }; keepLB(g); changed(); }, () => { LB[g] = { date: k, rows: null, off: true }; changed(); });
  }
  const PTS = {
    connections: r => G.cxPts(r.s, r.m, r.h, T()), top10: r => G.KM.top10(r.s, r.m), 'mon-normal': r => G.KM.sil(r.s, r.m), 'por-normal': r => G.KM.sil(r.s, r.m),
    customs: r => G.KM.cl3(r.r, r.s), chronicle: r => G.KM.cl3(r.r, r.s), compass: r => G.KM.cl3(r.r, r.s), impostor: r => G.KM.imp(r.r, r.s)
  };
  const rankPts = (g, r) => PTS[g] ? Math.max(0, Math.min(120, +PTS[g](r) || 0)) : r.s;
  const sorted = g => Object.entries((LB[g] && LB[g].rows) || {}).map(([id, v]) => Object.assign({ id }, v)).sort((a, b) => rankPts(g, b) - rankPts(g, a) || b.s - a.s || (a.m || 0) - (b.m || 0) || (a.t || 0) - (b.t || 0));
  function mine(g) { const me = meId(); if (!me) return null; watch(g); const rows = sorted(g), i = rows.findIndex(r => r.id === me); return i < 0 ? null : { rank: i + 1, total: rows.length, top: Math.max(1, Math.round((i + 1) / rows.length * 100)) }; }
  function rankLine(g) {
    if (TEST || who() === undefined || !ok) return ''; watch(g); const m = mine(g), n = sorted(g).length;
    return m ? '<span class="hrank"><b>#' + m.rank + '</b> of ' + m.total + ' today · top ' + m.top + '%</span>' : n ? '<span class="hrank">' + n + ' player' + (n === 1 ? '' : 's') + ' in today\'s ranking</span>' : '';
  }
  function curveHTML() { return ''; }
  function rankingHTML(g, o) {
    if (!ok || TEST) return ''; o = o || {}; watch(g); const L = LB[g], u = who(), me = meId(), sc = o.score || (r => [String(r.s), '']);
    if (!L || !L.rows) return '<div class="lb"><span class="label">' + esc(o.title || 'Best 5 today') + '</span><p class="hint">Loading…</p></div>';
    const rows = sorted(g), i = rows.findIndex(r => r.id === me);
    const row = (r, k) => '<li class="' + (r.id === me ? 'me' : '') + '"><span class="rk">' + (k + 1) + '</span><span class="nm">' + esc(nameOf(r.id, r.name)) + '</span><span class="sq">' + esc(sc(r)[1]) + '</span><span class="pt">' + esc(sc(r)[0]) + '</span></li>';
    const list = rows.slice(0, 5).map(row).join('') + (i >= 5 ? '<li class="gap">…</li>' + row(rows[i], i) : '');
    const foot = !u ? '<button class="primary" data-gm-signin>Sign in to see the ranking</button>' : i < 0 ? '<p class="hint">Finish today\'s game signed in to join the ranking.</p>' : '';
    return '<div class="lb"><span class="label">' + esc(o.title || 'Best 5 today') + (i >= 0 ? '<b>You: #' + (i + 1) + '</b>' : '') + '</span>' +
      (rows.length ? '<ol class="lbl">' + list + '</ol>' : '<p class="hint">Nobody in today\'s ranking yet.</p>') + foot + '</div>';
  }

  const FEATS = [['figures', 'lb/figures', 'hf-hist', r => (+r.c || 0) >= 8, e => e && e.f !== 0],
    ['events', 'lb/events', 'he-hist', r => (+r.c || 0) >= 8, e => e && e.f !== 0],
    ['connections', 'lb/connections', 'hcx-hist', r => (+r.s || 0) >= 2, e => !!e],
    ['top10', 'lb/top10', 'ht10-hist', r => (+r.s || 0) >= 5, e => !!e],
    ['monuments', 'lb/mon-normal', 'hmw-hist', r => (+r.s || 0) >= 5, e => e && e.normal != null],
    ['customs', 'lb/customs', 'hcu-hist', r => (+r.s || 0) >= 50, e => !!e],
    ['chronicle', 'lb/chronicle', 'hch-hist', r => (+r.s || 0) >= 50, e => !!e],
    ['impostor', 'lb/impostor', 'him-hist', r => (+r.s || 0) >= 50, e => !!e],
    ['compass', 'lb/compass', 'htc-hist', r => (+r.s || 0) >= 50, e => !!e],
    ['portraits', 'lb/por-normal', 'hpo-hist', r => (+r.s || 0) >= 5, e => e && e.normal != null]];
  let featBusy = false;
  const featStore = me => { const c = json('hm-feats'); return c && c.u === me && c.r ? c : { u: me, r: {} }; };
  const lbOrder = (a, b) => b.s - a.s || (a.m || 0) - (b.m || 0) || (b.c || 0) - (a.c || 0) || (a.t || 0) - (b.t || 0);
  function featsOf(rows, me, half) {
    const L = Object.entries(rows || {}).map(([id, v]) => Object.assign({ id }, v)).filter(r => !r.ar), i = L.slice().sort(lbOrder).findIndex(r => r.id === me);
    const q = L.filter(half), mine = L.find(r => r.id === me), ok = !!mine && half(mine), two = q.length >= 2;
    const first = ok && two && q.reduce((a, b) => (+b.t || Infinity) < (+a.t || Infinity) ? b : a).id === me;
    const tq = q.filter(r => typeof r.sec === 'number' && r.sec > 0);
    const fast = ok && two && tq.length > 0 && tq.reduce((a, b) => b.sec < a.sec ? b : a).id === me;
    return [i < 0 ? 0 : i + 1, L.length, first ? 1 : 0, fast ? 1 : 0, ok && +mine.t || 0];
  }
  function scanFeats() {
    const me = uid(); if (!me || !db || TEST || featBusy) return; const c = featStore(me), k = T(), todo = [];
    FEATS.forEach(([g, path, hk, half, played]) => {
      const h = json(hk) || {}, have = c.r[g] = c.r[g] || {};
      Object.keys(h).forEach(d => { if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < k && !have[d] && played(h[d])) todo.push([g, path, d, half]); });
    });
    put('hm-feats', c); if (!todo.length) return; featBusy = true;
    const step = () => {
      const x = todo.shift(); if (!x || uid() !== me) { featBusy = false; return; }
      const [g, path, d, half] = x;
      db.ref(path + '/' + d).once('value').then(s => { const c2 = featStore(me); (c2.r[g] = c2.r[g] || {})[d] = featsOf(G.fairRows(s.val(), d), me, r => half(r, d)); put('hm-feats', c2); step(); }).catch(() => { featBusy = false; });
    };
    step();
  }

  /* ---------- My stats ---------- */
  const RK = {};
  function ranksStore() { const id = meId(), c = json('hm-ranks'); return c && c.u === id && c.r ? c : { u: id, r: {} }; }
  function placeIn(rows, me) { const l = Object.entries(rows || {}).map(([id, v]) => Object.assign({ id }, v)).filter(r => !r.ar).sort(lbOrder), i = l.findIndex(r => r.id === me); return [i < 0 ? 0 : i + 1, l.length]; }
  function places(lbs) {
    const me = meId(); if (!me || !ok) return null; const c = ranksStore(), k = T(), out = []; let ask = false;
    for (const { path, dates } of lbs) {
      const P = c.r[path] = c.r[path] || {};
      for (const d of dates) {
        if (d > k) continue;
        if (d === k) { const L = liveDay(path); if (L) out.push({ d, p: placeIn(L, me) }); continue; }
        if (P[d]) { out.push({ d, p: P[d] }); continue; }
        const key = me + path + d; if (RK[key]) continue; RK[key] = 1; ask = true;
        db.ref(path + '/' + d).once('value').then(s => { const c2 = ranksStore(); (c2.r[path] = c2.r[path] || {})[d] = placeIn(G.fairRows(s.val(), d), me); put('hm-ranks', c2); drawTrophies(); }).catch(() => {});
      }
    }
    if (ask) put('hm-ranks', c); return out;
  }
  const TD = {};
  function liveDay(path) {
    const k = T(); if (!TD[path] || TD[path].day !== k) {
      if (TD[path]) TD[path].ref.off();
      const ref = db.ref(path + '/' + k); TD[path] = { day: k, ref, rows: null };
      ref.on('value', s => { TD[path].rows = G.fairRows(s.val() || {}, k); drawTrophies(); }, () => {});
    }
    return TD[path].rows;
  }
  function cupSVG(tone, label, size) {
    const f = { 1: '#D4AD4B', 2: '#C3CBD6', 3: '#C98A5A' }[tone] || 'none', s = f === 'none' ? 'var(--line)' : f, lf = f === 'none' ? 'var(--muted)' : '#16202F';
    return '<svg class="gm-cup" width="' + size + '" height="' + size + '" viewBox="0 0 120 120" aria-hidden="true"><path d="M30 18h60v22c0 20-13 36-30 36S30 60 30 40z" fill="' + f + '" stroke="' + s + '" stroke-width="3"/><path d="M30 26H14c0 18 8 28 20 30M90 26h16c0 18-8 28-20 30" fill="none" stroke="' + s + '" stroke-width="6" stroke-linecap="round"/><rect x="53" y="76" width="14" height="12" fill="' + s + '"/><rect x="38" y="88" width="44" height="9" rx="2" fill="' + s + '"/><rect x="32" y="97" width="56" height="13" rx="3" fill="var(--page)" stroke="' + s + '" stroke-width="2"/>' +
      (label ? '<text x="60" y="53" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="' + (label.length > 3 ? 20 : 26) + '" fill="' + lf + '">' + esc(label) + '</text>' : '') + '</svg>';
  }
  const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const shortDate = d => { const p = d.split('-'); return +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1]; };
  function medalSVG(label, size) {
    return '<svg class="gm-medalsvg" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 4h14l10 30H40zM70 4H56L46 34h14z" fill="var(--blue)"/><circle cx="50" cy="62" r="32" fill="' + (label == null ? 'none' : '#D4AD4B') + '" stroke="' + (label == null ? 'var(--line)' : '#D4AD4B') + '" stroke-width="3"/><circle cx="50" cy="62" r="24" fill="none" stroke="' + (label == null ? 'var(--line)' : '#16202F') + '" stroke-opacity=".3" stroke-width="3"/><text x="50" y="71" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="' + (String(label == null ? '?' : label).length > 3 ? 20 : 24) + '" fill="' + (label == null ? 'var(--muted)' : '#16202F') + '">' + esc(label == null ? '?' : String(label)) + '</text></svg>';
  }
  function ringSVG(pct, size) {
    const L = 2 * Math.PI * 40, on = pct != null;
    return '<svg class="gm-ring" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="10"/>' +
      (on && pct > 0 ? '<circle cx="50" cy="50" r="40" fill="none" stroke="var(--green)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (L * pct / 100).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 50 50)"/>' : '') +
      '<text x="50" y="58" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="22" fill="' + (on ? 'var(--ink)' : 'var(--muted)') + '">' + (on ? pct + '%' : '–') + '</text></svg>';
  }
  const nums = a => '<div class="gm-mnums">' + a.map(([v, l]) => '<span><b>' + esc(typeof v === 'number' ? EU(v) : String(v)) + '</b>' + esc(l) + '</span>').join('') + '</div>';
  const modeCard = (icon, title, count, body, cls) => '<div class="gm-mode' + (cls ? ' ' + cls : '') + '"><span class="gm-mico">' + icon + '</span><div class="gm-mtxt"><div class="gm-mhd"><b>' + title + '</b><small>' + esc(count) + '</small></div>' + body + '</div></div>';
  function dailyCard(o) {
    const u = who(), d = o.daily, P = u ? places(o.lbs) || [] : [], got = P.filter(x => x.p[0] > 0);
    const b = got.slice().sort((x, y) => x.p[0] - y.p[0] || y.p[1] - x.p[1] || (x.d < y.d ? 1 : -1))[0], r = b && b.p[0];
    const count = d.n + ' ' + d.unit + (d.n === 1 ? '' : 's'), stats = [[r ? '#' + r : '–', 'best rank'], [d.streak, 'streak'], [d.avg, 'average']];
    const foot = u === null && ok ? '<button class="linkbtn gm-msign" data-gm-signin>Sign in to join the daily ranking</button>'
      : r ? '<span class="gm-mfoot">' + ordinal(r) + ' of ' + b.p[1] + ' · ' + esc(o.num(b.d)) + ' · ' + (b.d === T() ? 'today, so far' : shortDate(b.d)) + '</span>' : '';
    return modeCard(cupSVG(r ? (r <= 3 ? r : 1) : 0, r ? '#' + r : '?', 64), 'Daily', count, nums(stats) + foot);
  }
  const CARDS = {}; let cardN = 0;
  function statsPage(o) {
    const id = 'c' + (++cardN); CARDS[id] = o; const s = o.solo, f = o.friends, u = who();
    const all = o.daily.n + s.n + f.n, first = o.dates.slice().sort()[0], nm = (u && name) || G.traveller();
    const me = '<div class="gm-me"><span class="gm-av">' + esc((nm.trim()[0] || '·').toUpperCase()) + '</span><div class="gm-mett"><b>' + esc(nm) + '</b><small>' + esc(o.game) + ' · ' + all + ' game' + (all === 1 ? '' : 's') + (first ? '<br>since ' + shortDate(first) : '') + '</small></div>' +
      '<div class="gm-mest"><b>' + EU((G.countriesSeen && G.countriesSeen()) || 0) + '</b><small>logged</small></div></div>';
    const solo = modeCard(medalSVG(s.n ? s.medal : null, 64), 'Practice', s.n + ' ' + s.unit + (s.n === 1 ? '' : 's'), s.n ? nums(s.stats) : '<span class="gm-mfoot">Practice at your pace: your best and your accuracy show here.</span>');
    const fr = modeCard(ringSVG(f.n ? Math.round(f.w / f.n * 100) : null, 64), 'With friends', f.n + ' game' + (f.n === 1 ? '' : 's'),
      f.n ? nums([[f.w, f.w === 1 ? 'win' : 'wins'], [EU(f.place / f.n, 1), 'avg place'], f.third]) : '<span class="gm-mfoot">Play online with 2 to 6 friends: your wins show here.</span>');
    return '<div class="gm-stats">' + me + '<div data-gm-card="' + id + '">' + dailyCard(o) + '</div>' + solo + fr + (o.extra || '') + '</div>';
  }
  function drawTrophies() { document.querySelectorAll('[data-gm-card]').forEach(el => { const o = CARDS[el.dataset.gmCard]; if (!o) return; const h = dailyCard(o); if (el.innerHTML !== h) el.innerHTML = h; }); }
  function bestRun(dates) {
    const n = k => Math.round(Date.parse(k + 'T12:00Z') / 864e5), ds = dates.slice().sort(); let best = 0, from = '', to = '', run = 0, start = '', prev = null;
    for (const d of ds) { run = prev !== null && n(d) === prev + 1 ? run + 1 : 1; if (run === 1) start = d; prev = n(d); if (run > best) { best = run; from = start; to = d; } }
    return { n: best, when: best > 1 ? shortDate(from).replace(/ \w+$/, m => from.slice(5, 7) === to.slice(5, 7) ? '' : m) + ' – ' + shortDate(to) : best ? shortDate(from) : '' };
  }

  /* ---------- UI & menus ---------- */
  const noBanner = () => ls.get('hm-nobanner') === '1';
  function trialLine() { return 'Free, no account needed. Progress is saved on this device.'; }
  function userHTML() {
    const u = who();
    if (u) return '<div class="userline"><span class="pin" style="background:var(--sea)"></span>Playing as ' + esc(name || '…') + '</div>';
    return '<div class="userline"><span class="pin" style="background:var(--sea)"></span>Playing as ' + esc(G.traveller()) + '<button class="ghost" data-gm-chname>Change</button></div>';
  }
  function changeName(then) {
    const cur = G.traveller() === 'Guest' ? '' : G.traveller();
    const box = G.openWindow('<div class="gm-res gm-namebox"><div class="gm-band">' + bico('user') + '<b>Who\'s playing?</b></div><div class="gm-rbody">' +
      '<label class="gm-lab" for="gm-gname">Your name</label><input id="gm-gname" class="gm-input" maxlength="16" autocomplete="nickname" placeholder="Your name" value="' + esc(cur) + '">' +
      '<p class="gm-note" style="text-align:left">Shown on your ticket and on the result you share, in every game. It stays on this device.</p>' +
      '<button class="gm-big coral" data-gm-act="saveg">Save</button></div></div>', 'Your name');
    const inp = box.querySelector('#gm-gname'), save = () => {
      const n = inp.value.trim().slice(0, 16); if (!n) { say('Type a name to continue.'); return; }
      ls.set('hf-user', n); ls.set('he-user', n); G.closeWindow(); G.refreshPass(); if (typeof then === 'function') then(n); changed('name');
    };
    box._acts = { saveg: save }; inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); }); setTimeout(() => inp.focus(), 50);
  }
  const CHEV = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function acctHTML() {
    const u = who(); if (u === undefined) return '';
    if (!u) return '<button class="gm-acct" data-gm-acctmenu aria-haspopup="dialog" aria-label="Menu">Menu' + CHEV + '</button>';
    const n = name || u.displayName || '';
    return '<button class="gm-acct me" data-gm-acctmenu aria-haspopup="dialog" aria-label="Menu. Account: ' + esc(n) + '" title="' + esc(n) + '"><span class="av">' + esc((n.trim()[0] || '·').toUpperCase()) + '</span>' + CHEV + '</button>';
  }
  const HOME_URL = (() => { try { if (window.Histomingo && Histomingo.HOME) return Histomingo.HOME; const s = document.querySelector('script[src*="brand/account.js"]'); const u = new URL('../', s.src).href; return location.protocol === 'file:' ? u.replace(/\/([?#]|$)/, '/index.html$1') : u; } catch (e) { return './'; } })();
  const MICO = {
    help: '<circle cx="12" cy="12" r="9"/><path d="M12 17v.01M12 13.5a1.5 1.5 0 0 1 1-1.5a2.6 2.6 0 1 0-3-4"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    stats: '<path d="M4 20h16M7 16v-4M12 16V8M17 16v-6"/>',
    gp: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3.5"/><path d="M9 17h6"/>',
    rank: '<path d="M6 20V11M12 20V5M18 20v-6"/>',
    ch: '<path d="M9 6l6 6-6 6"/>'
  };
  const mico = (k, n) => '<svg width="' + (n || 20) + '" height="' + (n || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + MICO[k] + '</svg>';
  const BICO = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    faq: '<circle cx="12" cy="12" r="9"/><path d="M12 17v.01M12 13.5a1.5 1.5 0 0 1 1-1.5a2.6 2.6 0 1 0-3-4"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9c-4.6-1-8-4.5-8-9V6z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const bico = k => '<svg class="gm-bico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + BICO[k] + '</svg>';
  const WICO = { 'Sign in': 'user', 'Menu': 'menu', 'FAQ': 'faq', 'Privacy': 'shield', 'Sources': 'book' };
  function mwin(title, body, acts) {
    const box = G.openWindow('<div class="gm-res hw"><div class="gm-band">' + (WICO[title] ? bico(WICO[title]) : '') + '<b>' + esc(title) + '</b></div><div class="gm-rbody">' + body +
      '<button class="gm-text" data-gm-act="close">Close</button></div></div>', title);
    box._acts = acts || {}; box.addEventListener('click', e => { if (e.target.closest('[data-gm-signin],[data-gm-signout]')) G.closeWindow(); });
    const f = box.querySelector('a,button'); if (f) f.focus({ preventScroll: true }); return box;
  }
  function openMenu() {
    const u = who(); let km = 0; try { km = G.geo().km; } catch (e) {}
    const nm = u ? (name || u.displayName || '').trim() : '';
    const box = u ? '<div class="acctbox"><span class="av" aria-hidden="true">' + esc((nm[0] || '·').toUpperCase()) + '</span><span class="nm"><b>' + esc(nm || 'Traveler') + '</b><button class="chn" data-gm-act="chname">Change name</button></span><button class="out" data-gm-signout>Sign out</button></div>'
      : '<div class="acctbox guest"><span class="nm"><b>' + esc(G.traveller()) + '</b><span>Saved on this device.</span></span>' + (hasFBConfig() ? '<button class="gbtn" data-gm-signin>Sign in</button>' : '') + '</div>';
    const it = (act, c, ic, t, sub, end) => '<li><button class="it" data-gm-act="' + act + '" style="--c:' + c + '"><span class="ic">' + mico(ic) + '</span><span class="tx">' + t + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (end || '<span class="ch">' + mico('ch', 18) + '</span>') + '</button></li>';
    const g = GM, sub = t => g ? '' : t, acts = {};
    let game = '';
    if (g) {
      g.items.forEach((x, i) => { acts['g' + i] = () => { G.closeWindow(); x[3](); }; });
      game = '<h5 class="gh">' + esc(g.name) + '</h5><ul>' + g.items.map((x, i) => it('g' + i, x[2], x[1], x[0], '')).join('') + '</ul><h5 class="gh">Histomingo</h5>';
    }
    mwin('Menu', box + game + '<ul>' + it('gp', '#D4AD4B', 'gp', 'My ChronoPass', sub('Years, streak, almanac and seals'), '<span class="mt">' + EU(Math.round(km)) + ' yrs</span>') +
      (hasFBConfig() ? it('rank', '#5FC28F', 'rank', 'Ranking', sub('Today, this week, this month')) : '') +
      it('arch', '#7FA2F0', 'cal', 'Archive', sub('Play past days of all ' + G.ALLW + ' games')) +
      it('faq', '#F07884', 'help', 'FAQ', sub('How Histomingo works')) + '</ul>' +
      (g && g.sources ? '<button class="gm-text msrc" data-gm-act="gsrc">' + esc(g.name) + ' data sources</button>' : ''),
      Object.assign(acts, {
        chname: changeMyName, gp: () => G.openPass(), faq: openFaq, gsrc: () => { G.closeWindow(); g.sources(); },
        arch: () => { G.closeWindow(); if (typeof G.showArchive === 'function') G.showArchive(); else location.href = HOME_URL + '#archive'; },
        rank: () => { G.closeWindow(); if (typeof G.showRanking === 'function') G.showRanking(); else location.href = HOME_URL + '#ranking'; }
      }));
  }
  let GM = null; function setGameMenu(o) { GM = o; }
  function openFeedback() { openFaq(); }
  function openTip() { openFaq(); }
  function openPrivacy() {
    fetch(HOME_URL + 'privacy/').then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => {
      const d = new DOMParser().parseFromString(t, 'text/html'), w = d.querySelector('.wrap'); if (!w) throw 0;
      w.querySelectorAll('.back,h1,script').forEach(e => e.remove()); mwin('Privacy', '<div class="priv">' + w.innerHTML + '</div>');
    }).catch(() => { location.href = HOME_URL + 'privacy/'; });
  }
  const FAQ = [
    ['When do new games come out?', 'Every day at midnight CET. Everyone gets the same 9 historical puzzles each day.'],
    ['How do I play?', 'Tap a game in Today\'s itinerary. Inside any game, Menu → How to play shows its rules.'],
    ['What are the years (yrs)?', 'Each daily game earns up to 100 yrs, +20 yrs for a perfect game and +50 yrs for completing all nine. Years advance your ChronoPass rank from Observer to Immortal.'],
    ['What is in my ChronoPass?', 'Your total years travelled, your daily streak (with 1 rest day per week), your Time Almanac across 6 historical eras, and your game/special seals.'],
    ['Is there an unlimited mode?', 'Yes: Practice. Unlimited random puzzles with the daily rules (never today\'s), with 5 lives or Unlimited.'],
    ['Can I play with friends?', 'With friends uses Firebase rooms (configure your Firebase credentials in brand/firebase-config.js when deploying).']
  ];
  function openFaq() {
    mwin('FAQ', '<div class="faq"><div class="fqa"><h3>What is Histomingo?</h3><p>Histomingo is a daily world history game: ten short puzzles every day—from historical grids and connections to landmark monument photos, famous portraits, lie detection, and a time compass—guided by Time-Traveler Mingo.</p></div>' +
      '<div class="fql">' + FAQ.map((q, i) => '<details><summary><i>' + String(i + 1).padStart(2, '0') + '</i><span>' + esc(q[0]) + '</span></summary><p>' + esc(q[1]) + '</p></details>').join('') + '</div></div>');
  }
  function openCredits() {
    mwin('Sources', '<div class="credits"><ul>' +
      '<li>Historical figures, events, dates, rankings, and trivia: curated from standard encyclopedic reference timelines and historical records.</li>' +
      '<li>Monument photos, portraits and Impostor faces: Wikimedia Commons, each under its own free licence or in the public domain (author, licence and link in the game and on the <a href="' + HOME_URL.replace(/index\.html$/, '') + 'credits/">image credits</a> page).</li>' +
      '<li>Fonts: Archivo, Public Sans and Courier Prime (Google Fonts, SIL Open Font License).</li></ul>' +
      '<p>Each game\'s Menu lists its own notes.</p></div>');
  }
  document.addEventListener('click', e => {
    const m = e.target.closest && e.target.closest('[data-gm-google],[data-gm-email],[data-gm-mailsend]');
    if (m) {
      e.preventDefault(); const box = m.closest('.gm-auth');
      if (m.hasAttribute('data-gm-google')) { if (!m.closest('#gm-wall')) G.closeWindow(); google(); }
      else if (m.hasAttribute('data-gm-email')) emailForm(box);
      else emailSend(box);
      return;
    }
    const t = e.target.closest && e.target.closest('[data-gm-signin],[data-gm-chname],[data-gm-nobanner],[data-gm-acctmenu],[data-gm-signout]');
    if (!t) return; e.preventDefault();
    if (t.hasAttribute('data-gm-signin')) signIn();
    else if (t.hasAttribute('data-gm-chname')) changeName();
    else if (t.hasAttribute('data-gm-nobanner')) { ls.set('hm-nobanner', '1'); changed(); }
    else if (t.hasAttribute('data-gm-acctmenu')) openMenu();
    else if (t.hasAttribute('data-gm-signout')) signOut();
  });

  function changed(why) {
    trialCheck();
    document.querySelectorAll('[data-gm-acctslot]').forEach(el => { const h = acctHTML(); if (el.innerHTML !== h) el.innerHTML = h; });
    drawTrophies();
    const a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && !a.closest('#gm-window');
    watchers.forEach(f => { try { f(why || '', typing); } catch (e) { console.error(e); } });
  }

  G.acctHTML = acctHTML; G.openMenu = openMenu; G.openFaq = openFaq; G.openCredits = openCredits;
  G.openFeedback = openFeedback; G.openPrivacy = openPrivacy; G.openTip = openTip; G.setGameMenu = setGameMenu;
  G.account = {
    get ready() { return who() !== undefined; },
    get user() { return who() || null; },
    get name() { return name; },
    wasSignedIn: !!(LAST && LAST.u),
    get trial() { return trialState(); },
    trialLine, google, signIn, signOut, done, archRank, userHTML, changeName, nameOf, fmtName, backfill,
    firstName, nameProblem, nameFree, changeMyName, rankingHTML, curveHTML, rankLine, mine, statsPage, bestRun,
    onChange: f => watchers.push(f)
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
