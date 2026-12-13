// Rebuilds the fixed daily Connections puzzles from the categories on connections/index.html:
//   node tools/daily-connections.js
// Every figure belongs to exactly one of the four groups shown (the page's own generator checks it),
// and categories rarely repeat from one day to the next.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), FIRST = '2026-12-05', UNTIL = '2027-12-05';
const html = fs.readFileSync(path.join(ROOT, 'connections', 'index.html'), 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const code = inline.slice(inline.indexOf('const C = FIGURES;'), inline.indexOf('function fixedPuzzle('));
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', 'history.js'), 'utf8'), ctx);
vm.runInContext(code.replace(/const CX_FIRST[^;]*;/, '') + '\nthis.__ = { CATS, buildPuzzle };', ctx);
const { CATS, buildPuzzle } = ctx.__;
const seedOf = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const labels = [], days = {}, recent = [];
const idx = l => { let i = labels.indexOf(l); if (i < 0) { labels.push(l); i = labels.length - 1; } return i; };
for (let t = Date.parse(FIRST + 'T12:00Z'); t <= Date.parse(UNTIL + 'T12:00Z'); t += 864e5) {
  const key = new Date(t).toISOString().slice(0, 10);
  let p = null;
  // prefer no category from the last two days, then none from yesterday
  for (const back of [2, 1, 0]) for (let a = 0; a < 25 && !p; a++) {
    const q = buildPuzzle(seedOf('hcx-fixed-' + key + '-' + back + '-' + a));
    if (q && !q.groups.some(g => recent.slice(recent.length - back).flat().includes(g.k))) p = q;
  }
  if (!p) throw new Error('no puzzle for ' + key);
  recent.push(p.groups.map(g => g.k)); if (recent.length > 2) recent.shift();
  days[key] = p.groups.map(g => [idx(CATS[g.k].label), ...g.m]);
}
fs.writeFileSync(path.join(ROOT, 'connections', 'daily.js'), 'const CX_FIXED=' + JSON.stringify({ labels, days }) + ';\n');
console.log('connections: ' + Object.keys(days).length + ' days, ' + labels.length + ' categories used');
