"""Download free photos of the Histomingo monuments from Wikimedia Commons.
Input: tools/monuments/photo-input.json (q = Wikidata id, art = English Wikipedia article, p18 = Wikidata image files).
For each monument: the lead image of its English Wikipedia article (fallback: Wikidata P18), its licence and author
from Commons, and a 330 px wide JPEG copy in img/monuments/<q>.jpg. Writes photo-meta.json. Rerun-safe (skips what exists).
Uses only the Python standard library. Run from anywhere: python tools/monuments/fetch_photos.py, then build.py.
To replace a photo picked by eye, set "force": "<Commons file name>" for that id in photo-meta.json and rerun.
Wikimedia rate-limits shared cloud networks hard; this was run from a home connection."""
import json, os, sys, time, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))  # tools/monuments
IMG = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'img', 'monuments')
UA = {'User-Agent': 'HistomingoBot/0.1 (https://github.com/hectorei19/histomingo; educational game)'}
def api(host, params):
    params = dict(params, format='json', formatversion=2)
    for a in range(8):
        try:
            req = urllib.request.Request(f'https://{host}/w/api.php', data=urllib.parse.urlencode(params).encode(), headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except Exception as e:
            print('retry', a, e, file=sys.stderr); time.sleep(5 * (a + 1))
    raise SystemExit('API failed')
inp = json.load(open(os.path.join(HERE, 'photo-input.json'), encoding='utf-8'))
META = os.path.join(HERE, 'photo-meta.json')
meta = json.load(open(META, encoding='utf-8')) if os.path.exists(META) else {}
# 1. lead image of each English Wikipedia article (50 per request)
arts = [m for m in inp if m.get('art') and 'lead' not in meta.get(m['q'], {})]
for i in range(0, len(arts), 50):
    b = arts[i:i+50]
    r = api('en.wikipedia.org', {'action': 'query', 'prop': 'pageimages', 'piprop': 'name', 'titles': '|'.join(m['art'] for m in b), 'redirects': 1})
    norm = {x['from']: x['to'] for x in r['query'].get('normalized', []) + r['query'].get('redirects', [])}
    lead = {p['title']: p.get('pageimage') for p in r['query']['pages']}
    for m in b:
        t = m['art']; t = norm.get(t, t); t = norm.get(t, t)
        meta.setdefault(m['q'], {})['lead'] = (lead.get(t) or '').replace('_', ' ') or None
    time.sleep(1)
for m in inp:
    o = meta.setdefault(m['q'], {}); o.setdefault('lead', None)
    o['file'] = o.get('force') or o['lead'] or (m['p18'][0] if m['p18'] else None)
json.dump(meta, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
# 2. licence, author and a 330 px thumbnail URL from Commons (50 files per request)
todo = [q for q, o in meta.items() if o['file'] and o.get('info_for') != o['file']]
for i in range(0, len(todo), 50):
    b = todo[i:i+50]
    r = api('commons.wikimedia.org', {'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 330,
        'iiextmetadatafilter': 'LicenseShortName|Artist|LicenseUrl|UsageTerms', 'titles': '|'.join('File:' + meta[q]['file'] for q in b)})
    norm = {x['from']: x['to'] for x in r['query'].get('normalized', [])}
    pages = {p['title']: p for p in r['query']['pages']}
    for q in b:
        t = 'File:' + meta[q]['file']; p = pages.get(norm.get(t, t)) or {}
        ii = (p.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {})
        meta[q].update(info_for=meta[q]['file'], thumb=ii.get('thumburl'), page=ii.get('descriptionurl'), w=ii.get('width'), h=ii.get('height'),
                       lic=em.get('LicenseShortName', {}).get('value'), by=em.get('Artist', {}).get('value'), licurl=em.get('LicenseUrl', {}).get('value'))
    time.sleep(1)
json.dump(meta, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
# 3. download the thumbnails
os.makedirs(IMG, exist_ok=True)
for n, (q, o) in enumerate(meta.items()):
    out = os.path.join(IMG, q + '.jpg')
    if not o.get('thumb') or (os.path.exists(out) and o.get('saved') == o['file']): continue
    for a in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(o['thumb'], headers=UA), timeout=60) as r: data = r.read()
            open(out, 'wb').write(data); o['saved'] = o['file']; break
        except Exception as e:
            print('retry', a, q, e, file=sys.stderr); time.sleep(5 * (a + 1))
    time.sleep(0.5)
    if n % 25 == 0: print(n, 'of', len(meta)); json.dump(meta, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
json.dump(meta, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('done:', sum(1 for o in meta.values() if o.get('saved')), 'photos of', len(meta), '; missing:', [q for q, o in meta.items() if not o.get('saved')])
