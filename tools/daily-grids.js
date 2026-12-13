// Rebuilds the fixed daily grids of a grid game (figures or events) from the categories on its page:
//   node tools/daily-grids.js figures
// Every day from the game's first day to FIXED_UNTIL gets a 4×4 grid that the page itself would accept
// (every square has 2+ answers, no square can be blocked) and that differs from the last few days.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), game = process.argv[2] || 'figures';
const FIRST = '2026-12-05', FIXED_UNTIL = '2027-12-05', N = 4;
const html = fs.readFileSync(path.join(ROOT, game, 'index.html'), 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const start = inline.indexOf('/* Answers:') >= 0 ? inline.indexOf('/* Answers:') : inline.indexOf('const C =');
const end = inline.indexOf('function generate(');
if (start < 0 || end < 0) throw new Error('could not find the category code in ' + game + '/index.html');
const ctx = { EUT: s => s, console };
vm.createContext(ctx);
for (const f of ['data/history.js', 'data/people.js']) if (html.includes('../' + f)) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
vm.runInContext(inline.slice(start, end) + '\nthis.__ = { CATS, searchGrid, rngFrom };', ctx);
const { CATS, searchGrid, rngFrom } = ctx.__;
const seedOf = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };

const labels = [], days = {}, recent = [];
const idx = k => { let i = labels.indexOf(k.label); if (i < 0) { labels.push(k.label); i = labels.length - 1; } return i; };
for (let t = Date.parse(FIRST + 'T12:00Z'); t <= Date.parse(FIXED_UNTIL + 'T12:00Z'); t += 864e5) {
  const key = new Date(t).toISOString().slice(0, 10);
  let best = null, any = null;
  for (let a = 0; a < 40 && !best; a++) {
    const g = searchGrid(N, rngFrom(seedOf('histo-' + game + '-fixed-' + key + '-' + a)), 60);
    if (!g) continue;
    const ks = [...g.rows, ...g.cols];
    any = any || ks;
    // not too close to the last three days: at most 4 of the 8 categories repeated
    if (recent.some(r => ks.filter(x => r.includes(x)).length > 4)) continue;
    best = ks;
  }
  best = best || any;
  if (!best) throw new Error('no grid for ' + key);
  recent.push(best); if (recent.length > 3) recent.shift();
  days[key] = best.map(id => idx(CATS[id]));
}
const out = 'const DAILY_FIXED=' + JSON.stringify({ labels, days }) + ';\n';
fs.writeFileSync(path.join(ROOT, game, 'daily.js'), out);
console.log(game + ': ' + Object.keys(days).length + ' days, ' + labels.length + ' categories used');
