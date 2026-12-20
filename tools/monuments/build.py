"""Build monuments/monuments.js (run from the repository root).
Inputs, all in tools/monuments/:
  top500.json   the 500 best-known human-made monuments: Wikidata items with the most Wikipedia language editions
                (sitelinks), curated by hand (natural sites, living cities, museums as institutions, museum objects,
                caves/rock art, Nazi camps and ancient cities with no standing monument left out). December 2026.
  facts.txt     place, date and era year of each one, checked by hand.
  codes.json    Wikidata id -> code the monument had before (keeps saves, archive boards and stamps working).
  silhouettes-old.js  the previous monuments.js (71 drawn silhouettes + other guessable sites): their hand-checked
                names, aliases, places and dates win, and the sites not in the 500 stay as guess-only answers.
  photo-meta.json  from fetch_photos.py: chosen Commons file, licence, author for each Wikidata id.
  skip.json     photos rejected by eye ({id: reason}); force a different file in photo-meta.json "force".
Images: img/monuments/<id>.jpg (330 px wide). A monument without an approved photo is left out of the game."""
import json, os, re, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
J = lambda f, d=None: json.load(open(os.path.join(HERE, f), encoding='utf-8')) if os.path.exists(os.path.join(HERE, f)) else d
top, codes = J('top500.json'), J('codes.json')
meta, skip = J('photo-meta.json', {}), J('skip.json', {})
raw = J('extra.json', [])  # [{q, n}] for the extra drawn monuments
facts = {}
for l in open(os.path.join(HERE, 'facts.txt'), encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    k, loc, y, yr = [x.strip() for x in l.split('|')]
    facts[k] = (loc, y, int(yr))
old_src = open(os.path.join(HERE, 'silhouettes-old.js'), encoding='utf-8').read()
old = {}
for m in re.finditer(r"\{ c:'(\w+)', n:'((?:[^'\\]|\\.)*)', al:\[([^\]]*)\], loc:'((?:[^'\\]|\\.)*)'(?:, era:'(\w+)', y:'((?:[^'\\]|\\.)*)')?", old_src):
    un = lambda s: s.replace("\\'", "'")
    old[m.group(1)] = {'n': un(m.group(2)), 'al': [un(a) for a in re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(3))], 'loc': un(m.group(4)), 'era': m.group(5), 'y': m.group(6) and un(m.group(6))}
def era(y): return 'ANC' if y < -500 else 'CLA' if y < 500 else 'MED' if y < 1500 else 'EAR' if y < 1800 else 'MOD' if y < 1945 else 'CON'
RENAME = {'World Trade Center (1973–2001)': ('World Trade Center', ['Twin Towers']), 'Nazca lines': ('Nazca Lines', []),
          'The Clock Towers': ('Abraj Al Bait', ['Makkah Clock Royal Tower', 'Mecca Clock Tower']), 'Moai': ('Moai', ['Easter Island statues', 'Rapa Nui'])}
def clean_author(a):
    a = html.unescape(re.sub(r'<[^>]+>', ' ', a or '')); a = re.sub(r'\s+', ' ', a).strip(' ,;.')
    return '' if re.search(r'^(unknown|anonymous|\?)', a, re.I) else a[:70]
out, used = [], set()
items = [(str(i), t['q'], t['n'], t['al'], t['sl']) for i, t in enumerate(top)] + [(e['n'], e['q'], e['n'], [], e['sl']) for e in raw]
for key, q, n, al, sl in items:
    loc, y, yr = facts[key]
    if n in RENAME: n, extra = RENAME[n]; al = extra + al
    c = codes.get(q) or next((k for k, o in old.items() if o['n'] == n and not k.startswith('X')), None) or q
    o = old.get(c)
    if o:  # hand-checked names, aliases and places from the drawn game win
        al = [x for x in [n] + o['al'] + al if x != o['n']]; n = o['n']
        if o.get('y'): y = o['y']
        loc = o['loc'] or loc
    m = meta.get(q) or {}
    if not m.get('saved') or q in skip or not os.path.exists(os.path.join(ROOT, 'img', 'monuments', q + '.jpg')): continue
    seen = set(); al = [a for a in al if a and a.lower() not in seen and not seen.add(a.lower()) and a.lower() != n.lower()][:6]
    e = {'c': c, 'n': n, 'al': al, 'loc': loc, 'era': (o or {}).get('era') or era(yr), 'y': y, 'sl': sl, 'img': 'img/monuments/' + q + '.jpg',
         'src': m.get('page') or '', 'lic': re.sub(r'<[^>]+>', '', m.get('lic') or ''), 'by': clean_author(m.get('by'))}
    out.append(e); used.add(c)
others = [{'c': k, 'n': o['n'], 'al': o['al'], 'loc': o['loc']} for k, o in old.items() if k not in used]
with open(os.path.join(ROOT, 'monuments', 'monuments.js'), 'w', encoding='utf-8') as f:
    f.write('/* Histomingo Monuments: ' + str(len(out)) + ' of the best-known monuments in the world, each with a free photo from\n'
            '   Wikimedia Commons (img/monuments/, black and white until named). Built by tools/monuments/build.py, do not edit\n'
            '   by hand. c = code (old codes kept), sl = number of Wikipedia editions, src/lic/by = photo credit. */\n')
    f.write('const MONUMENTS = [\n' + ''.join('  ' + json.dumps(e, ensure_ascii=False) + ',\n' for e in out) + '];\n\n')
    f.write('// Other famous sites: they can be typed as guesses (always wrong), so the answer list is not only the monuments above.\n')
    f.write('const OTHER_SITES = [\n' + ''.join('  ' + json.dumps(e, ensure_ascii=False) + ',\n' for e in others) + '];\n')
print(len(out), 'monuments,', len(others), 'other sites')
import subprocess, sys; subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'credits', 'apply.py')], check=True)  # hand-fixed credit lines
