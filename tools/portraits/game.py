"""Build portraits/portraits.js, the data file of the Portraits game, from data/portraits.js (the portraits and their
credits, made by build.py) and data/people.js (names, aliases, dates, region). Run from the repository root:
    python3 tools/portraits/game.py
Each entry has the same shape as a Monuments entry, so the game can share Monuments' code:
  n = name, al = other names, loc = region, y = lifespan, era, img/src/lic/by = picture and credit."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
people = {p['c']: p for p in (json.loads(l.strip().rstrip(',')) for l in rd('data/people.js').splitlines() if l.strip().startswith('{"c"'))}
pics = [json.loads(l.strip().rstrip(',')) for l in rd('data/portraits.js').splitlines() if l.strip().startswith('{"c"')]
REG = dict(re.findall(r"^\s*(\w\w): '([^']+)'", rd('data/history.js').split('const REG_NAME = {')[1].split('}')[0], re.M))
yr = lambda y: f'{-y} BCE' if y < 0 else str(y)
out = []
for k in pics:
    p = people[k['c']]
    life = ('c. ' if p.get('ap') else '') + yr(p['born']) + '–' + yr(p['died'])
    out.append({'c': k['c'][2:], 'n': p['n'], 'al': p.get('al') or [], 'loc': REG.get(p.get('r'), ''), 'era': p.get('era', ''),
                'y': life, 'sl': k['sl'], 'img': k['img'], 'src': k['src'], 'lic': k['lic'], 'by': k['by']})
lines = ['/* Histomingo Portraits: ' + str(len(out)) + ' of the best-known people in history, each with a public-domain portrait from',
         '   Wikimedia Commons (img/portraits/, black and white until named). Built by tools/portraits/game.py from',
         '   data/portraits.js and data/people.js, do not edit by hand. Same shape as Monuments entries (MONUMENTS): loc = region, y = lifespan. */',
         'const PORTRAIT_SET = [']
lines += ['  ' + json.dumps(e, ensure_ascii=False) + ',' for e in out]
lines.append('];')
open(os.path.join(ROOT, 'portraits', 'portraits.js'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print(len(out), 'portraits')
import subprocess, sys; subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'credits', 'apply.py')], check=True)  # hand-fixed credit lines
