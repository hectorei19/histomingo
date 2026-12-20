"""Apply tools/credits/overrides.json to the image credits in the data files (run from anywhere; the Monuments,
faces and Portraits builds run it at the end). Each data line is one JSON object with "src" = Commons file page;
an override keyed by that file's name replaces its fields (usually "by", the author line the file page asks for)."""
import json, os, re, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
OV = {k: v for k, v in json.load(open(os.path.join(HERE, 'overrides.json'), encoding='utf-8')).items() if not k.startswith('_')}
FILES = ['monuments/monuments.js', 'data/faces.js', 'data/portraits.js', 'portraits/portraits.js']
def name(src): return urllib.parse.unquote(src.split('/wiki/File:', 1)[-1]).replace('_', ' ')
used = set()
for f in FILES:
    p = os.path.join(ROOT, f); lines = open(p, encoding='utf-8').read().split('\n'); n = 0
    for i, l in enumerate(lines):
        m = re.match(r'^(\s*(?:"[A-Z0-9_]+": )?)(\{"(?:c|img)".*\})(,?)$', l)
        if not m: continue
        d = json.loads(m.group(2)); o = OV.get(name(d.get('src', '')))
        if not o: continue
        used.add(name(d['src']))
        if all(d.get(k) == v for k, v in o.items()): continue
        d.update(o); lines[i] = m.group(1) + json.dumps(d, ensure_ascii=False) + m.group(3); n += 1
    open(p, 'w', encoding='utf-8').write('\n'.join(lines))
    print(f, n, 'credits changed')
for k in sorted(set(OV) - used): print('override not used:', k)
