"""Fetch the raw data for the Monuments photos (run from the repository root, then build.py).
Input: tools/monuments/top500.json (the 500 best-known human-made monuments, by number of Wikipedia editions in
Wikidata, curated by hand; see the "How it was built" notes in build.py) plus EXTRA (monuments already drawn in the
game that fall just outside the top 500).
1. Wikidata (SPARQL): image (P18) and English Wikipedia article of each monument.
2. English Wikipedia (index.php?action=raw): the article's wikitext, for the infobox image and the build date.
3. Wikimedia Commons (index.php?action=raw): the chosen file's page, for its licence and author.
4. upload.wikimedia.org: a 330 px wide copy, saved under img/monuments/ (self-hosted: the game makes no
   third-party requests).
The Wikipedia/Commons API is heavily rate-limited from shared networks, so this uses the plain page-source endpoints,
one request at a time. Everything is cached in raw.json, so a rerun only fetches what is missing.
PHOTO in overrides.json can force another Commons file for a monument (chosen by eye)."""
import json, os, re, sys, time, urllib.parse, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'people'))
from sp import sparql
import urllib.request, urllib.error
UA = {'User-Agent': 'HistoGameDataBot/0.1 (educational game data; low volume)'}
# get / raw_page / infobox_image: same as tools/portraits/fetch.py
def get(url, binary=False, tries=12):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                b = r.read(); time.sleep(2); return b if binary else b.decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            print('retry', a, e.code, url[:90], file=sys.stderr); time.sleep(3 if tries == 1 else 30 * (a + 1))
        except Exception as e:
            print('retry', a, str(e)[:60], file=sys.stderr); time.sleep(10)
    return None
def raw_page(host, title):
    t = get(f'https://{host}/w/index.php?' + urllib.parse.urlencode({'title': title, 'action': 'raw', 'redirect': 'no'}))
    for _ in range(3):  # follow redirects by hand
        m = t and re.match(r'#REDIRECT\s*\[\[([^\]|#]+)', t, re.I)
        if not m: break
        t = get(f'https://{host}/w/index.php?' + urllib.parse.urlencode({'title': m.group(1), 'action': 'raw'}))
    return t
def infobox_image(text):
    if not text: return None
    m = re.search(r'\|\s*(?:image|image_name|image_file|portrait)\s*=\s*(?:\[\[)?(?:File:|Image:)?([^|\]\n<{}]+?\.(?:jpe?g|png|tiff?|gif|webp))', text, re.I)
    if not m: m = re.search(r'\[\[(?:File|Image):([^|\]\n]+?\.(?:jpe?g|png|tiff?|gif|webp))', text, re.I)
    if not m: return None
    f = m.group(1).strip().replace('_', ' ')
    return f[0].upper() + f[1:]
IMG = os.path.join(ROOT, 'img', 'monuments')
EXTRA = ['Gateway Arch', 'Space Needle', 'Hallgrímskirkja', 'Cathedral of Brasília', 'Marina Bay Sands', 'Wat Arun']
top = json.load(open(os.path.join(HERE, 'top500.json')))
over = json.load(open(os.path.join(HERE, 'overrides.json'))) if os.path.exists(os.path.join(HERE, 'overrides.json')) else {}
RAW = os.path.join(HERE, 'raw.json')
raw = json.load(open(RAW)) if os.path.exists(RAW) else {'wd': {}, 'art': {}, 'file': {}}
def save(): json.dump(raw, open(RAW, 'w'), ensure_ascii=False, indent=0)

qs = [m['q'] for m in top]
if 'extra' not in raw:
    vals = ' '.join('"%s"@en' % t for t in EXTRA)
    rows = sparql(f'SELECT ?i ?t ?sl WHERE {{ VALUES ?t {{ {vals} }} ?a schema:name ?t; schema:isPartOf <https://en.wikipedia.org/>; schema:about ?i . ?i wikibase:sitelinks ?sl }}')
    raw['extra'] = [{'q': r['i']['value'].rsplit('/', 1)[1], 'n': r['t']['value'], 'sl': int(r['sl']['value'])} for r in rows]
qs += [e['q'] for e in raw['extra']]
need = [q for q in qs if q not in raw['wd']]
for i in range(0, len(need), 150):
    vals = ' '.join('wd:' + q for q in need[i:i+150])
    for r in sparql(f'''SELECT ?p ?img ?art WHERE {{ VALUES ?p {{ {vals} }} OPTIONAL {{ ?p wdt:P18 ?img }}
        OPTIONAL {{ ?art schema:about ?p; schema:isPartOf <https://en.wikipedia.org/> }} }}'''):
        q = r['p']['value'].rsplit('/', 1)[1]; o = raw['wd'].setdefault(q, {'imgs': []})
        if 'img' in r:
            f = urllib.parse.unquote(r['img']['value'].rsplit('/', 1)[1]).replace('_', ' ')
            if f not in o['imgs']: o['imgs'].append(f)
        if 'art' in r: o['art'] = urllib.parse.unquote(r['art']['value'].rsplit('/', 1)[1]).replace('_', ' ')
    time.sleep(1)
save()

def choice(q):
    if q in over: return over[q]
    a = raw['art'].get(q) or {}
    return a.get('lead') or (raw['wd'][q]['imgs'] or [None])[0]

os.makedirs(IMG, exist_ok=True)
for n, q in enumerate(qs):
    o = raw['wd'][q]
    if q not in raw['art'] and o.get('art'):
        t = raw_page('en.wikipedia.org', o['art'])
        box = t[:t.find('\n==')] if t else ''
        raw['art'][q] = {'lead': infobox_image(box), 'box': box[:6000]}
    f = choice(q)
    if f and f not in raw['file']:
        raw['file'][f] = {'text': (raw_page('commons.wikimedia.org', 'File:' + f) or '')[:8000]}
    if f:
        out = os.path.join(IMG, q + '.jpg')
        if not os.path.exists(out) or raw['file'][f].get('saved') != q:
            name = f.replace(' ', '_'); h = hashlib.md5(name.encode()).hexdigest()
            ext = '.jpg' if re.search(r'\.(tiff?|webp|gif|svg)$', name, re.I) else ''
            b = None
            for w in (330, 250, 220, 300, 400):
                b = get(f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}/{w}px-{urllib.parse.quote(name)}{ext}', True, tries=1)
                if b: break
            if not b: b = get(f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}', True, tries=1)
            if b: open(out + '.part', 'wb').write(b); os.replace(out + '.part', out); raw['file'][f]['saved'] = q
            else: print('no image', q, f, file=sys.stderr)
    if n % 10 == 0: save(); print(n, q, f, file=sys.stderr, flush=True)
save()
print('done', len(raw['art']), len(raw['file']))
