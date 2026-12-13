"""Build data/people.js: the large pool of accepted answers for Figures.

Inclusion premise (Héctor, 2026-12-13): every person on Wikipedia's "Vital articles, Level 4, People" list
(an external, public canon of about 1,900 people), living or dead. Groups and families (The Beatles,
Wright brothers...) are left out because they are not one person.

Every attribute comes from Wikidata (wikidata-attrs.json, fetched by attrs.py) and is objective:
  born / died      year (negative = BCE); 'ap' = 1 when either date is approximate (circa or coarser than a year)
  r / rs           region of the birth place / every region of birth or death place, from coordinates
  g                'M' / 'F'
  role             from the Vital articles section plus Wikidata occupations (any match counts)
  tags             'nobel' (award), 'assassinated' (manner of death: homicide), 'executed' (capital punishment),
                   'monarch' (held a monarch position), 'leader' (held a head of state or government position)
Run: python3 tools/people/build.py   (from the repository root)
"""
import json, re, unicodedata, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
va = json.load(open(os.path.join(HERE, 'vital-level4-people.json')))
qid = json.load(open(os.path.join(HERE, 'qids.json')))
A = json.load(open(os.path.join(HERE, 'wikidata-attrs.json')))

SECTION_ROLE = {
    'Politicians and leaders': [], 'Military leaders and theorists': ['military'],
    'Scientists, inventors and mathematicians': ['science'], 'Writers': ['arts'], 'Visual artists': ['arts'],
    'Musicians and composers': ['arts'], 'Entertainers': ['arts'], 'Directors, producers and screenwriters': ['arts'],
    'Journalists': ['arts'], 'Philosophers, historians, political and social scientists': ['thought'],
    'Religious figures': ['thought'], 'Rebels, revolutionaries and activists': ['thought'], 'Explorers': ['explorer'],
    'Sports figures': ['sport'], 'Businesspeople': ['business'], 'Criminals': [],
}
OCC = [
    ('science', r'\b(scientist|physicist|chemist|biologist|mathematician|astronomer|inventor|engineer|physician|naturalist|geologist|botanist|zoologist|economist|computer scientist|psychologist|anatomist|surgeon|geographer|statistician)\b'),
    ('arts', r'\b(poet|novelist|playwright|painter|sculptor|composer|musician|singer|architect|actor|actress|film director|dramatist|illustrator|photographer)\b'),
    ('thought', r'\b(philosopher|theologian|religious leader|activist|reformer|political theorist|abolitionist|suffragist|prophet|saint)\b'),
    ('military', r'\b(military leader|military officer|general|admiral|military commander|army officer|naval officer|military strategist|condottiero)\b'),
    ('explorer', r'\b(explorer|navigator|astronaut|cosmonaut|aviator|mountaineer|traveler|traveller)\b'),
    ('sport', r'\b(athlete|footballer|association football player|basketball player|tennis player|boxer|cyclist|swimmer|racing driver|golfer|chess player|cricketer|baseball player|sprinter)\b'),
]
GROUPS = {'Nirvana', 'Gilbert and Sullivan', 'The Beatles', 'Trung sisters', 'Rodgers and Hammerstein', 'Queen', 'Metallica',
          'Monty Python', 'Run-DMC', 'Rothschild family', 'ABBA', 'The Beach Boys', 'Montgolfier brothers', 'Pink Floyd',
          'Led Zeppelin', 'N.W.A.', 'The Supremes', 'Brothers Grimm', 'Saints Cyril and Methodius', 'Gracchi', 'Laurel and Hardy',
          'Wright brothers', 'Kraftwerk', 'Black Sabbath', 'Auguste and Louis Lumière', 'Marx Brothers', 'Brontë family'}


def region(lat, lon):
    """Our six regions from coordinates (EU, AS, ME = Middle East & North Africa, AF = Sub-Saharan Africa, AM, OC)."""
    if lon < -25:
        return 'OC' if lon < -150 and lat < 0 else 'AM'
    if lon > 160 or (lat < -10 and lon > 110):
        return 'OC'
    if lon > 63:
        return 'AS' if lat < 42 or lon > 60 else 'EU'
    if lat >= 42 and lon <= 60:
        return 'EU'
    if lat >= 40.5 and 40 <= lon <= 50.5:          # Caucasus
        return 'EU'
    if -25 <= lon < -1.5 and lat >= 36.0:            # Iberia, Atlantic islands
        return 'EU'
    if -1.5 <= lon < 11.5 and lat >= 37.4:
        return 'EU'
    if 11.5 <= lon < 26 and lat >= 34.5:              # Italy, Sicily, Malta, Greece, Crete
        return 'EU'
    if lat >= 20:
        return 'ME'
    if lon >= 43 and lat >= 12:
        return 'ME'                                   # Yemen, Oman
    return 'AF'


def year(t):
    m = re.match(r'^([+-]?)(\d+)-', t)
    y = int(m.group(2))
    return -(y + 1) if m.group(1) == '-' else y   # the RDF uses astronomical years: -0355 is 356 BCE


CIRCA = {'Q5727902', 'Q18122778', 'Q56644435', 'Q30230067'}   # circa, presumably, probably, possibly


def dates(rows):
    """The best date (highest precision, then earliest), whether its year is uncertain, and every year the sources give."""
    if not rows:
        return None, False, []
    rows = sorted(rows, key=lambda r: (-int(r['prec']), r['t']))
    best = rows[0]
    circa = any(r.get('circa', '').rsplit('/', 1)[-1] in CIRCA for r in rows)
    ys = sorted({year(r['t']) for r in rows if int(r['prec']) >= 9})
    ap = int(best['prec']) < 9 or circa or (len(ys) > 1 and ys[-1] - ys[0] > 1)
    if circa:
        ys = sorted(set(ys) | {year(best['t']) - 2, year(best['t']) + 2})
    return year(best['t']), ap, ys


def norm(s):
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower())


def code(name, used):
    c = re.sub(r'[^A-Z0-9]+', '_', unicodedata.normalize('NFD', name).encode('ascii', 'ignore').decode().upper()).strip('_')[:24] or 'P'
    base, n = 'P_' + c, 2
    c = base
    while c in used:
        c = base + str(n); n += 1
    used.add(c)
    return c


def era(b, d):
    """Display only: the era of the middle of adult life."""
    if b is None:
        return ''
    end = d if d is not None else 2026
    mid = (b + 20 + end) / 2 if end - b > 20 else (b + end) / 2
    for e, hi in (('ANC', -500), ('CLA', 500), ('MED', 1500), ('EAR', 1800), ('MOD', 1945)):
        if mid < hi:
            return e
    return 'CON'


# places Wikidata has no coordinates for (checked against each person's article)
REGION_FIX = {'Zoroaster': 'ME', 'Kapila': 'AS', 'Ajatashatru': 'AS', 'Mencius': 'AS', 'Kaṇāda': 'AS', 'Bumin Qaghan': 'AS',
              'Gaudapada': 'AS', 'Padmasambhava': 'AS', 'Svatopluk I of Moravia': 'EU', 'Mansa Musa': 'AF',
              'Nzinga of Ndongo and Matamba': 'AF', 'Kalidasa': 'AS', 'Maudgalyayana': 'AS', 'Valmiki': 'AS', 'Jack the Ripper': 'EU'}
# curated FIGURES (data/history.js) whose name differs from the Vital articles title
CURATED_SAME = {'Napoleon Bonaparte': 'Napoleon'}

import subprocess
FIG = json.loads(subprocess.run(['node', '-e', 'const fs=require("fs");console.log(JSON.stringify(new Function(fs.readFileSync(process.argv[1],"utf8")+";return FIGURES")()))',
                                 os.path.join(ROOT, 'data', 'history.js')], capture_output=True, text=True, check=True).stdout)
fig_index = {}
for f in FIG:
    for a in [f['n']] + f.get('al', []):
        fig_index.setdefault(norm(a), []).append(f)

people, used = [], set()
sections = {}
for s2, s3, title in va:
    sections.setdefault(title, s2)
for title, s2 in sections.items():
    if title in GROUPS:
        continue
    q = qid[title][0]
    a = A.get(q)
    if not a:
        continue
    basic = a['basic'][0]
    if basic.get('isHuman') != 'true' and (s2 in ('Musicians and composers', 'Entertainers', 'Directors, producers and screenwriters')
                                           or re.search(r' and |brothers|sisters|family|Gracchi', title)):
        continue                                      # a band, a duo or a family, not one person
    name = re.sub(r'\s*\(.*?\)$', '', title)
    b, apb, bys = dates(a.get('birth'))
    d, apd, dys = dates(a.get('death'))
    regs, prim = [], None
    for p in sorted(a.get('place', []), key=lambda p: p['which']):
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', p.get('coord', ''))
        if not m:
            continue
        r = region(float(m.group(2)), float(m.group(1)))
        if p['which'] == 'b' and prim is None:
            prim = r
        if r not in regs:
            regs.append(r)
    if prim is None and regs:
        prim = regs[0]
    if not regs and name in REGION_FIX:
        prim = REGION_FIX[name]; regs = [prim]
    occ = ' | '.join(o['occ'] for o in a.get('occ', []))
    role = list(SECTION_ROLE.get(s2, []))
    for rl, rx in OCC:
        if re.search(rx, occ) and rl not in role:
            role.append(rl)
    kinds = {p['kind'] for p in a.get('pos', [])}
    tags = []
    if kinds & {'hos', 'hog', 'mon'} or (s2 == 'Politicians and leaders' and re.search(r'\b(king|queen|emperor|empress|pharaoh|sultan|monarch|sovereign|khan|caliph|tsar|shah)\b', occ)):
        role.insert(0, 'ruler')
        tags.append('leader')
    mon_pos = {p['pos'].rsplit('/', 1)[1] for p in a.get('pos', []) if p['kind'] == 'mon'} - {'Q19546'}   # a pope is not counted as a monarch
    if mon_pos or re.search(r'\b(monarch|sovereign|emperor|empress|pharaoh|king|queen regnant|sultan|tsar|caliph)\b', occ):
        tags.append('monarch')
    if a.get('nobel'):
        tags.append('nobel')
    man = {m['m'].rsplit('/', 1)[1] for m in a.get('manner', [])}
    if 'Q149086' in man:
        tags.append('assassinated')
    if 'Q8454' in man:
        tags.append('executed')
    al = []
    for x in [title, basic.get('label', '')] + [x['al'] for x in a.get('alias', [])]:
        x = re.sub(r'\s*\(.*?\)$', '', x).strip()
        if len(norm(x)) >= 3 and norm(x) != norm(name) and x not in al and len(x) <= 40:
            al.append(x)
    g = {'Q6581097': 'M', 'Q6581072': 'F'}.get(basic.get('g', '').rsplit('/', 1)[-1], 'X')
    o = {'c': code(name, used), 'n': name, 'al': al[:8], 'born': b, 'died': d, 'era': era(b, d), 'r': prim or '', 'rs': regs,
         'role': role, 'g': g, 'tags': tags, 'q': q}
    if apb or apd:
        o['ap'] = 1
        if bys and dys:
            o['lr'] = [dys[0] - bys[-1], dys[-1] - bys[0]]   # shortest and longest lifespan the sources allow
    if d is None and b is not None and b < 1900:
        o['nd'] = 1                                   # death not recorded (ancient), not alive
    # the same person in the curated FIGURES: Figures uses the curated entry and adds these attributes to it
    cands = [f for k in [norm(name), norm(CURATED_SAME.get(name, name))] + [norm(x) for x in al] for f in fig_index.get(k, [])]
    cands += [f for f in FIG if CURATED_SAME.get(f['n']) == name]
    same = next((f for f in cands if b is None or abs(f['born'] - b) <= 15), None)
    if same:
        o['f'] = same['c']
    people.append(o)

people.sort(key=lambda p: (p['born'] if p['born'] is not None else 9999, p['n']))
out = os.path.join(ROOT, 'data', 'people.js')
with open(out, 'w') as f:
    f.write('/* Histomingo: the large pool of historical figures accepted as answers in Figures.\n'
            '   Premise: every person on Wikipedia\'s "Vital articles, Level 4, People" list, living or dead (groups left out).\n'
            '   Attributes from Wikidata; built by tools/people/build.py, so do not edit by hand. "f" names the curated\n'
            '   FIGURES entry (data/history.js) for the same person: Figures uses that entry and adds these attributes to it. */\n')
    f.write('const PEOPLE = [\n')
    for p in people:
        f.write('  ' + json.dumps(p, ensure_ascii=False, separators=(',', ':')) + ',\n')
    f.write('];\n')
print(len(people), 'people written to', out)
