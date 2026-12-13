import json,urllib.request,urllib.parse,time,sys
UA={'User-Agent':'HistoGameDataBot/0.1 (educational game data; low volume)','Accept':'application/sparql-results+json'}
def sparql(q):
    for a in range(6):
        try:
            req=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q}).encode(),headers=UA)
            with urllib.request.urlopen(req,timeout=120) as r: return json.load(r)['results']['bindings']
        except Exception as e:
            print('retry',a,str(e)[:100],file=sys.stderr);time.sleep(10*(a+1))
    raise SystemExit('failed')
