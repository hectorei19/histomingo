// Quick checks before a change goes live: node tools/check.js
//  1. Every .js file and inline script parses cleanly
//  2. Every JSON / webmanifest file is valid JSON
//  3. Every local asset referenced by a page exists
//  4. Shared files use a consistent ?v= query parameter across all pages
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SKIP = new Set(['.git', 'node_modules', '.github']);
const problems = [], say = (f, m) => problems.push(path.relative(ROOT, f) + ': ' + m);
function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(ROOT);
for (const f of files.filter(f => f.endsWith('.js'))) {
  try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }); }
  catch (e) { say(f, 'JavaScript error: ' + e.message); }
}
const pages = files.filter(f => f.endsWith('.html'));
for (const f of pages) {
  const html = fs.readFileSync(f, 'utf8'); let n = 0;
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
    n++;
    if (/type=["'](?!text\/javascript|module)/i.test(m[1])) continue;
    try { new vm.Script(m[2], { filename: f + ' (script ' + n + ')' }); }
    catch (e) { say(f, 'JavaScript error in script ' + n + ': ' + e.message); }
  }
}
for (const f of files.filter(f => /\.(json|webmanifest)$/.test(f))) {
  try { JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { say(f, 'not valid JSON: ' + e.message); }
}
const seen = {};
for (const f of pages) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)) {
    const url = m[1];
    if (/^(https?:)?\/\//.test(url) || /^(data|mailto|#)/.test(url)) continue;
    const [p, q] = url.split('?'), abs = p.startsWith('/') ? path.join(ROOT, p) : path.join(path.dirname(f), p);
    if (!fs.existsSync(abs)) { say(f, 'loads ' + url + ' but that file does not exist'); continue; }
    const v = (/(?:^|&)v=([^&]+)/.exec(q || '') || [])[1]; if (!v) continue;
    const key = path.relative(ROOT, abs);
    ((seen[key] = seen[key] || {})[v] = seen[key][v] || []).push(path.relative(ROOT, f));
  }
}
for (const [file, vs] of Object.entries(seen)) {
  if (Object.keys(vs).length > 1)
    problems.push(file + ': loaded with different ?v= numbers: ' + Object.entries(vs).map(([v, p]) => v + ' in ' + p.join(', ')).join('; '));
}
if (problems.length) {
  console.log(problems.length + ' problem' + (problems.length === 1 ? '' : 's') + ' found:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('All good: ' + files.filter(f => f.endsWith('.js')).length + ' JS files, ' + pages.length + ' pages, ' + Object.keys(seen).length + ' shared files with ?v=.');
