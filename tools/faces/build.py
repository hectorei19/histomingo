"""Build data/faces.js: a portrait for every figure who speaks in Impostor (run from the repository root).

1. If the Portraits lab already has the person (data/portraits.js), the same image is used.
2. Otherwise the candidates are the Wikidata image (P18) and the English Wikipedia infobox image (both cached in
   tools/portraits/raw.json and wd-cache.json), or the file named in choices.json (picked by eye, with the reason; it can also give the licence and author
   when the Commons page states them in a template this script doesn't read).
   The Commons licence must be public domain, CC0, or CC BY / CC BY-SA (then the author and licence are credited).
   Names written on the image are fine here, because Impostor shows the name anyway.
3. A square crop around the face (crops.json, checked by eye) goes to img/faces/<Q>.jpg, 168 px (self-hosted).
Commons page texts are cached in tools/faces/commons.json, so a rerun only fetches what is missing."""
import json, os, re, sys, hashlib, urllib.parse
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'portraits'))
import build as pb  # licence/author helpers and the Portraits data
from fetch_util import get, raw_page

people = [json.loads(l.strip().rstrip(',')) for l in open(os.path.join(ROOT, 'data', 'people.js')) if l.strip().startswith('{"c"')]
byf = {p['f']: p for p in people if p.get('f')}
por = {d['c']: d for d in (json.loads(l.strip().rstrip(',')) for l in open(os.path.join(ROOT, 'data', 'portraits.js')) if l.strip().startswith('{"c"'))}
lies = open(os.path.join(ROOT, 'impostor', 'lies.js')).read()
codes = sorted(set(re.findall(r"\[\s*'([A-Z0-9_]+)',\s*\d", lies)) - {'CONSTANTI_BAD', 'HAN_DYNASTY'})
wd = json.load(open(os.path.join(ROOT, 'tools', 'portraits', 'wd-cache.json')))
choices = json.load(open(os.path.join(HERE, 'choices.json')))
CACHE = os.path.join(HERE, 'commons.json')
commons = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
IMG = os.path.join(ROOT, 'img', 'faces')
ORIG = os.path.join(HERE, 'cache')  # full 330 px downloads (not committed); img/faces holds the square crops
os.makedirs(IMG, exist_ok=True); os.makedirs(ORIG, exist_ok=True)
crops = json.load(open(os.path.join(HERE, 'crops.json')))
SQ = 168
def square(src, out, c):
    """Square crop around the face: crops.json gives [centre x, centre y, side], as fractions of the width/height/width.
    Without an entry: the full width, from the top (portraits are framed head first)."""
    im = Image.open(src).convert('RGB'); W, H = im.size
    cx, cy, s = crops.get(c, [0.5, 0, 1])
    side = min(round(s * W), W, H); x = round(cx * W - side / 2); y = round(cy * H - side / 2)
    x = max(0, min(W - side, x)); y = max(0, min(H - side, y))
    im.crop((x, y, x + side, y + side)).resize((SQ, SQ), Image.LANCZOS).save(out, 'JPEG', quality=84)

CC = re.compile(r'\{\{\s*(?:self\s*\|\s*)?(cc-by(?:-sa)?-[0-9.]+)', re.I)
def licence(t):
    l = pb.license_of(t)
    if l: return l
    m = CC.search(t)
    if m and not re.search(r'\{\{\s*(?:self\s*\|\s*)?cc-by-nc', t, re.I):
        return m.group(1).upper().replace('CC-BY-SA-', 'CC BY-SA ').replace('CC-BY-', 'CC BY ')
    return None
def text_of(f):
    if f not in commons:
        commons[f] = pb.F.get(f, {}).get('text') or raw_page('commons.wikimedia.org', 'File:' + f)
        json.dump(commons, open(CACHE, 'w'), ensure_ascii=False, indent=0)
    return commons[f]
def download(f, out):
    name = f.replace(' ', '_'); h = hashlib.md5(name.encode()).hexdigest()
    ext = '.jpg' if re.search(r'\.(tiff?|webp|gif)$', name, re.I) else ''
    q = urllib.parse.quote(name)
    for w in (330, 250, 220, 300, 400, 500):
        b = get(f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}{ext}', True, tries=1)
        if b: break
    else:
        b = get(f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}', True, tries=2)
    if not b: return False
    open(out + '.part', 'wb').write(b)
    im = Image.open(out + '.part').convert('RGB')
    if im.width > 330: im = im.resize((330, round(im.height * 330 / im.width)), Image.LANCZOS)
    im.save(out, 'JPEG', quality=82); os.remove(out + '.part')
    return True

faces, missing = {}, []
for c in codes:
    if choices.get(c, {}).get('skip'): missing.append((c, 'left out by eye')); continue
    p = byf.get(c) or ({'q': choices[c]['q'], 'c': None} if c in choices else None)  # choices.json can name the Wikidata id
    if not p: missing.append((c, 'not in people.js')); continue
    q = p['q']
    if p['c'] in por and q not in choices:
        d = por[p['c']]; square(os.path.join(ROOT, d['img']), os.path.join(IMG, q + '.jpg'), c)
        faces[c] = dict({k: d[k] for k in ('src', 'lic', 'by')}, img='img/faces/' + q + '.jpg'); continue
    a = pb.A.get(q, {})
    cands = [choices[q]['file']] if q in choices else [x for x in [a.get('lead')] + wd.get(q, {}).get('imgs', []) if x]
    got = None
    for f in dict.fromkeys(cands):
        t = text_of(f)
        lic = choices[q].get('lic') if q in choices else None
        lic = lic or (t and licence(t))
        if not lic: print('  no licence', c, f, file=sys.stderr); continue
        full = os.path.join(ORIG, q + '.jpg')
        if (os.path.exists(full) and commons.get('@' + q) == f) or download(f, full):
            square(full, os.path.join(IMG, q + '.jpg'), c)
            commons['@' + q] = f; json.dump(commons, open(CACHE, 'w'), ensure_ascii=False, indent=0)
            got = {'img': 'img/faces/' + q + '.jpg', 'src': 'https://commons.wikimedia.org/wiki/File:' + f.replace(' ', '_'), 'lic': lic, 'by': choices.get(q, {}).get('by') or pb.author_of(t)}
            break
    if got: faces[c] = got
    else: missing.append((c, q))
used = {os.path.basename(v['img']) for v in faces.values()}
for x in os.listdir(IMG):
    if x not in used: os.remove(os.path.join(IMG, x))
out = ['/* Histomingo faces: a portrait for each figure who speaks in Impostor, from Wikimedia Commons (public domain, CC0,',
       '   or CC BY / CC BY-SA with the author credited). Built by tools/faces/build.py, do not edit by hand.',
       '   Key = figure code in data/history.js; img = path from the site root, src = Commons file page, lic = licence, by = author. */',
       'const FACES = {']
out += ['  ' + json.dumps(c) + ': ' + json.dumps(faces[c], ensure_ascii=False) + ',' for c in sorted(faces)]
out.append('};')
open(os.path.join(ROOT, 'data', 'faces.js'), 'w').write('\n'.join(out) + '\n')
print('faces', len(faces), 'missing', missing)
import subprocess, sys; subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'credits', 'apply.py')], check=True)  # hand-fixed credit lines
