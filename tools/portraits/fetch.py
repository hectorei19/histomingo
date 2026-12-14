"""Fetch the raw data for data/portraits.js (run from the repository root, then build.py).
1. Wikidata (SPARQL): every person in data/people.js -> image (P18), English Wikipedia article, number of Wikipedia
   editions (sitelinks). Cached in wd-cache.json.
2. English Wikipedia (index.php?action=raw): the article's infobox image (the lead portrait).
3. Wikimedia Commons (index.php?action=raw): the file's description page wikitext, for its licence, author and categories.
4. upload.wikimedia.org: a 330 px wide copy of the image, saved under img/portraits/ (self-hosted, so the game needs no
   third-party requests).
The Wikipedia/Commons API is heavily rate-limited from shared networks, so this uses the plain page-source endpoints,
one request at a time. Everything is cached in raw.json, so a rerun only fetches what is missing.
Writes tools/portraits/raw.json."""
import json, re, sys, time, urllib.request, urllib.parse, os, hashlib
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'people'))
from sp import sparql
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
IMG = os.path.join(ROOT, 'img', 'portraits')
UA = {'User-Agent': 'HistoGameDataBot/0.1 (educational game data; low volume)'}
TOP = int(os.environ.get('TOP', 330))
src = open(os.path.join(ROOT, 'data', 'people.js')).read()
people = [json.loads(l.strip().rstrip(',')) for l in src.splitlines() if l.strip().startswith('{"c"')]

CACHE = os.path.join(HERE, 'wd-cache.json')
wd = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
if not wd:
    qs = [p['q'] for p in people]
    for i in range(0, len(qs), 200):
        vals = ' '.join('wd:' + q for q in qs[i:i+200])
        rows = sparql(f'''SELECT ?p ?img ?n ?art WHERE {{ VALUES ?p {{ {vals} }}
          OPTIONAL {{ ?p wdt:P18 ?img }} OPTIONAL {{ ?p wikibase:sitelinks ?n }}
          OPTIONAL {{ ?art schema:about ?p; schema:isPartOf <https://en.wikipedia.org/> }} }}''')
        for r in rows:
            q = r['p']['value'].rsplit('/', 1)[1]; o = wd.setdefault(q, {'imgs': []})
            if 'img' in r:
                f = urllib.parse.unquote(r['img']['value'].rsplit('/', 1)[1]).replace('_', ' ')
                if f not in o['imgs']: o['imgs'].append(f)
            if 'n' in r: o['sl'] = int(r['n']['value'])
            if 'art' in r: o['art'] = urllib.parse.unquote(r['art']['value'].rsplit('/', 1)[1]).replace('_', ' ')
        time.sleep(1)
    json.dump(wd, open(CACHE, 'w'))

RAW = os.path.join(HERE, 'raw.json')
raw = json.load(open(RAW)) if os.path.exists(RAW) else {'art': {}, 'file': {}}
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
def save():
    json.dump(raw, open(RAW, 'w'), ensure_ascii=False, indent=0)

dead = {p['q'] for p in people if p.get('died') is not None}
cand = sorted((q for q, o in wd.items() if q in dead and 'art' in o), key=lambda q: -wd[q].get('sl', 0))[:TOP]
os.makedirs(IMG, exist_ok=True)
for n, q in enumerate(cand):
    o = wd[q]
    if q not in raw['art']:
        raw['art'][q] = {'lead': infobox_image(raw_page('en.wikipedia.org', o['art'])), 'imgs': o['imgs'], 'sl': o.get('sl', 0), 'art': o['art']}
    f = raw['art'][q]['lead']
    if f and f not in raw['file']:
        raw['file'][f] = {'text': raw_page('commons.wikimedia.org', 'File:' + f)}
    if n % 10 == 0: save(); print(n, q, f, file=sys.stderr)
save()
# download a 330 px copy of each image that passes build.py's source and licence rules
sys.path.insert(0, HERE)
import build
for q, a in raw['art'].items():
    if build.passes(q): continue
    f = a['lead']
    name = f.replace(' ', '_'); h = hashlib.md5(name.encode()).hexdigest()
    out = os.path.join(IMG, q + '.jpg')
    if os.path.exists(out): continue
    ext = '.jpg' if re.search(r'\.(tiff?|webp|gif)$', name, re.I) else ''
    # thumbnails at the widths Wikipedia itself uses are already cached; new sizes and originals get rate-limited
    b = None
    for w in (330, 250, 220, 300, 400):
        url = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}/{w}px-{urllib.parse.quote(name)}{ext}'
        b = get(url, True, tries=1)
        if b: break
    if not b:  # smaller than every thumbnail width: the original is small enough to take as it is
        b = get(f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}', True, tries=1)
    if b: open(out + '.part', 'wb').write(b); os.replace(out + '.part', out)
    else: print('no image', q, f, file=sys.stderr)
print('done', len(raw['art']), len(raw['file']))
