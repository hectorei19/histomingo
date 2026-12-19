"""HTTP helpers shared by tools/portraits/fetch.py and tools/faces/build.py (rate-limit friendly)."""
import re, sys, time, urllib.request, urllib.parse, urllib.error
UA = {'User-Agent': 'HistoGameDataBot/0.1 (educational game data; low volume)'}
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
