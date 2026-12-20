"""Build data/portraits.js for the Portraits lab game (run from the repository root after fetch.py).

Inclusion rules, all objective:
  1. The person is in data/people.js (Wikipedia's Vital articles, Level 4, People), has died, and is among the
     best known (most Wikipedia language editions, from Wikidata sitelinks).
  2. Two independent sources agree on the picture: it is the infobox portrait of the person's English Wikipedia
     article AND either the person's Wikidata image (P18) or a Commons file page whose description or categories
     name the person. A mismatch is left out rather than guessed.
  3. The Commons licence is public domain (a PD-* template) or CC0, with no CC-BY/GFDL licence on the same file
     (that rules out modern photos of old busts and paintings). The author and the Commons page go in the credit line.
  4. Raster image, not a wide landscape (height >= 0.8 x width). Files listed in skip.json (checked by eye:
     name written on the image, group scenes, statues the face can't be seen on...) are left out, with the reason.
Fame tier from sitelinks among the kept portraits: t=1 top third, t=2 middle third, t=3 bottom third.
The daily set takes 3 from each tier. Images are resized to 330 px wide JPEGs in img/portraits/.
"""
import json, os, re, html

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
raw = json.load(open(os.path.join(HERE, 'raw.json')))
A, F = raw['art'], raw['file']
from PIL import Image
IMG = os.path.join(ROOT, 'img', 'portraits')
src = open(os.path.join(ROOT, 'data', 'people.js')).read()
people = {p['q']: p for p in (json.loads(l.strip().rstrip(',')) for l in src.splitlines() if l.strip().startswith('{"c"'))}
skip = json.load(open(os.path.join(HERE, 'skip.json'))) if os.path.exists(os.path.join(HERE, 'skip.json')) else {}

FREE = re.compile(r'\{\{\s*(PD[-_ |}]|PD-|Cc-zero|CC0|Public domain|Pd-)', re.I)
NONFREE = re.compile(r'\{\{\s*(cc-by|cc-by-sa|GFDL|self\s*\||FAL\b|Attribution|LicenseReview\s*\}\}\s*\{\{cc)', re.I)
def license_of(t):
    lic = t[t.lower().find('license-header'):] if 'license-header' in t.lower() else t
    if NONFREE.search(lic) or not FREE.search(lic): return None
    m = FREE.search(lic); name = re.match(r'\{\{\s*([^|}]+)', lic[m.start():]).group(1).strip()
    return 'CC0' if 'cc' in name.lower() else 'Public domain (' + name + ')'
def unwiki(v):
    v = re.sub(r'<!--.*?-->', '', v, flags=re.S)
    v = re.sub(r'\{\{\s*[Cc]reator:([^|}]+)[^}]*\}\}', r'\1', v)
    for _ in range(3): v = re.sub(r'\{\{[^{}]*\}\}', '', v)
    v = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', v)
    v = re.sub(r'\[https?://\S+\s*([^\]]*)\]', r'\1', v)
    v = html.unescape(re.sub(r'<[^>]+>', ' ', v))
    v = re.sub(r"'{2,}", '', v); v = re.sub(r'\s+', ' ', v).strip(' ,;.:')
    return v if len(v) <= 70 else v[:70].rsplit(' ', 1)[0].rstrip(' ,;.:') + '…'
def author_of(t):
    m = re.search(r'^\s*\|\s*(?:author|artist|photographer|Author|Artist|Photographer)[ \t]*=[ \t]*(\S.*)$', t, re.M)
    a = unwiki(m.group(1)) if m else ''
    return a if a and not re.search(r'unknown|^\?$|^\|', a, re.I) else ''  # empty: the credit links to Commons
def names(q):
    p = people[q]; out = {p['n']} | set(p.get('al') or []) | {A[q]['art']}
    return {re.sub(r'\s*\(.*?\)', '', x).lower() for x in out if len(x) > 3}

def passes(q):
    """Rules 1-3 (no image needed); returns the reason it fails, or None."""
    a, pe = A[q], people.get(q)
    if not pe or pe.get('died') is None: return 'alive or unknown'
    if q in skip: return 'left out by eye'
    f = a['lead']
    if not f: return 'no infobox image'
    t = (F.get(f) or {}).get('text')
    if not t: return 'Commons page missing'
    if f not in a['imgs'] and not any(n in t.lower() for n in names(q)): return 'sources disagree'
    if not license_of(t): return 'not public domain'
    return None
def main():
    kept, why = [], {}
    def no(r): why[r] = why.get(r, 0) + 1
    for q, a in A.items():
        r = passes(q)
        if r: no(r); continue
        pe, f = people[q], a['lead']; t = F[f]['text']; lic = license_of(t)
        path = os.path.join(IMG, q + '.jpg')
        if not os.path.exists(path): no('image not downloaded'); continue
        im = Image.open(path)
        if im.height < 0.8 * im.width: no('landscape image'); continue
        if im.mode != 'RGB' or im.width > 330 or im.format != 'JPEG':
            im = im.convert('RGB')
            if im.width > 330: im = im.resize((330, round(im.height * 330 / im.width)), Image.LANCZOS)
            im.save(path, 'JPEG', quality=82)
        kept.append({'c': pe['c'], 'img': 'img/portraits/' + q + '.jpg', 'src': 'https://commons.wikimedia.org/wiki/File:' + f.replace(' ', '_'),
                     'lic': lic, 'by': author_of(t), 'sl': a['sl'], 'q': q})
    kept.sort(key=lambda k: -k['sl'])
    n = len(kept)
    for i, k in enumerate(kept): k['t'] = 1 + (3 * i) // n
    used = {k['q'] + '.jpg' for k in kept}
    for x in os.listdir(IMG):
        if x not in used: os.remove(os.path.join(IMG, x))  # keep only what the game shows
    out = ['/* Histomingo Portraits (lab): public-domain portraits from Wikimedia Commons, copied to img/portraits/.',
           '   Built by tools/portraits/build.py, do not edit by hand. c = person in data/people.js, img = image path from the',
           '   site root, src = Commons file page (credit), lic = licence, by = author, t = fame tier (1 best known),',
           '   sl = number of Wikipedia editions. */',
           'const PORTRAITS = [']
    for k in kept:
        out.append('  ' + json.dumps({x: k[x] for x in ('c', 't', 'sl', 'img', 'src', 'lic', 'by')}, ensure_ascii=False) + ',')
    out.append('];')
    open(os.path.join(ROOT, 'data', 'portraits.js'), 'w').write('\n'.join(out) + '\n')
    print('kept', n, 'left out', why)

if __name__ == '__main__':
    main()
    import subprocess, sys; subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'credits', 'apply.py')], check=True)  # hand-fixed credit lines
