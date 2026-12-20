"""Find replacement photos on Wikimedia Commons for the 8 Histomingo images with an unclear licence.
Run from a home connection (Wikimedia rate-limits cloud networks): python find_alternatives.py
Writes candidates.json and up to 12 thumbnails (330 px) per item in candidates/<key>/, next to this script.
Keeps only files under CC0, public domain, CC BY or CC BY-SA (no GFDL-only), without a deletion tag."""
import json, os, re, sys, time, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'HistomingoBot/0.1 (https://github.com/hectorei19/histomingo; educational game)'}
ITEMS = [  # key, Commons category, current file (to skip), public domain only
    ('Q486080', 'Al-Masjid an-Nabawi', 'Masjid Nabawi The Prophet\'s Mosque, Madina.jpg', False),
    ('Q151897', 'Reichstag (building)', 'Berlin reichstag west panorama 2.jpg', False),
    ('Q189648', "Humayun's Tomb, Delhi", 'Tomb of Humayun, Delhi.jpg', False),
    ('Q144825', 'Kiel Canal', '13-09-23-Fotoflug-Nordsee-RalfR-N3S 0008.jpg', False),
    ('Q276569', 'Quba Mosque', 'Masjid Quba Mosque.jpg', False),
    ('Q863759', 'Maidan Nezalezhnosti', '17-07-02-Maidan Nezalezhnosti RR74346.jpg', False),
    ('Q870258', 'Plain of Jars', 'Plainofjars 2.jpg', False),
    ('Q1316', 'Saddam Hussein', '', True),
]
BAD = ['Delete', 'Speedydelete', 'Copyvio', 'No permission since', 'No source since', 'No license since', 'PD-Iraq', 'Fair use', 'Non-free']
GOOD = {'Featured picture': 3, 'Quality image': 2, 'Valued image': 1}
def api(params):
    params = dict(params, action='query', format='json', formatversion=2)
    for a in range(8):
        try:
            req = urllib.request.Request('https://commons.wikimedia.org/w/api.php', data=urllib.parse.urlencode(params).encode(), headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except Exception as e:
            print('retry', a, e, file=sys.stderr); time.sleep(5 * (a + 1))
    raise SystemExit('API failed')
def members(cat, kind, limit=500):
    out, cont = [], {}
    while len(out) < limit:
        r = api(dict({'list': 'categorymembers', 'cmtitle': 'Category:' + cat, 'cmtype': kind, 'cmlimit': 500}, **cont))
        out += [m['title'] for m in r['query']['categorymembers']]
        if 'continue' not in r: break
        cont = r['continue']; time.sleep(1)
    return out
def free(lic, pd_only):
    l = (lic or '').strip()
    if pd_only: return bool(re.match(r'(public domain|cc0)', l, re.I))
    return bool(re.match(r'(public domain|cc0|cc[ -]by(-sa)?[ -]\d)', l, re.I))
res = {}
for key, cat, cur, pd_only in ITEMS:
    files = members(cat, 'file')
    for sub in members(cat, 'subcat', 40)[:25]:
        if len(files) > 600: break
        files += members(sub.split(':', 1)[1], 'file', 200); time.sleep(1)
    files = [f for f in dict.fromkeys(files) if re.search(r'\.(jpe?g|png|tiff?)$', f, re.I) and f != 'File:' + cur]
    cands = []
    for i in range(0, len(files), 50):
        r = api({'titles': '|'.join(files[i:i+50]), 'prop': 'imageinfo|templates', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 330,
                 'iiextmetadatafilter': 'LicenseShortName|Artist|LicenseUrl|Attribution|Credit|ImageDescription', 'tllimit': 'max',
                 'tltemplates': '|'.join('Template:' + t for t in BAD + list(GOOD))})
        for p in r['query']['pages']:
            ii = (p.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {}); v = lambda k: em.get(k, {}).get('value')
            tl = [t['title'].split(':', 1)[1] for t in p.get('templates', [])]
            if any(t in BAD for t in tl) or not free(v('LicenseShortName'), pd_only) or not ii.get('thumburl'): continue
            cands.append({'file': p['title'][5:], 'page': ii.get('descriptionurl'), 'thumb': ii.get('thumburl'), 'w': ii.get('width'), 'h': ii.get('height'),
                          'lic': v('LicenseShortName'), 'licurl': v('LicenseUrl'), 'by': v('Artist'), 'attribution': v('Attribution'),
                          'desc': re.sub(r'<[^>]+>', '', v('ImageDescription') or '')[:200], 'rank': max([GOOD.get(t, 0) for t in tl] + [0])})
        time.sleep(1)
    cands.sort(key=lambda c: (-c['rank'], -min(c['w'] or 0, 4000)))
    cands = cands[:12]
    d = os.path.join(HERE, 'candidates', key); os.makedirs(d, exist_ok=True)
    for n, c in enumerate(cands):
        c['saved'] = f'{n:02d}.jpg'
        for a in range(5):
            try:
                with urllib.request.urlopen(urllib.request.Request(c['thumb'], headers=UA), timeout=60) as r: open(os.path.join(d, c['saved']), 'wb').write(r.read())
                break
            except Exception as e: print('retry', key, n, e, file=sys.stderr); time.sleep(5 * (a + 1))
        time.sleep(0.5)
    res[key] = cands
    print(key, len(files), 'files,', len(cands), 'candidates kept')
    json.dump(res, open(os.path.join(HERE, 'candidates.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('done')
