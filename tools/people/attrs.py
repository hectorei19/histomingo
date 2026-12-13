import json,sys,time
from sp import sparql
qid=json.load(open('qid.json'));Q=sorted(set(v[0] for v in qid.values()))
A={}
def run(tpl,key,n=80):
    for i in range(0,len(Q),n):
        vals=' '.join('wd:'+q for q in Q[i:i+n])
        for x in sparql(tpl%vals):
            p=x['p']['value'].rsplit('/',1)[1];A.setdefault(p,{}).setdefault(key,[]).append({k:v['value'] for k,v in x.items() if k!='p'})
        time.sleep(0.5)
    print(key,'done',file=sys.stderr)
run('''SELECT ?p ?label ?desc ?g ?isHuman WHERE { VALUES ?p { %s }
 OPTIONAL{?p rdfs:label ?label FILTER(lang(?label)="en")} OPTIONAL{?p schema:description ?desc FILTER(lang(?desc)="en")}
 OPTIONAL{?p wdt:P21 ?g} BIND(EXISTS{?p wdt:P31 wd:Q5} AS ?isHuman) }''','basic')
run('''SELECT ?p ?t ?prec ?circa WHERE { VALUES ?p { %s } ?p p:P569 ?s . ?s psv:P569 [wikibase:timeValue ?t; wikibase:timePrecision ?prec] . ?s wikibase:rank ?rk FILTER(?rk!=wikibase:DeprecatedRank) OPTIONAL{?s pq:P1480 ?circa} }''','birth')
run('''SELECT ?p ?t ?prec ?circa WHERE { VALUES ?p { %s } ?p p:P570 ?s . ?s psv:P570 [wikibase:timeValue ?t; wikibase:timePrecision ?prec] . ?s wikibase:rank ?rk FILTER(?rk!=wikibase:DeprecatedRank) OPTIONAL{?s pq:P1480 ?circa} }''','death')
run('''SELECT ?p ?which ?coord ?cont WHERE { VALUES ?p { %s } VALUES (?prop ?which) {(wdt:P19 "b") (wdt:P20 "d")} ?p ?prop ?pl . OPTIONAL{?pl wdt:P625 ?coord} OPTIONAL{?pl wdt:P17/wdt:P30 ?cont} }''','place')
run('''SELECT ?p ?al WHERE { VALUES ?p { %s } ?p skos:altLabel ?al FILTER(lang(?al)="en") }''','alias')
run('''SELECT ?p ?occ WHERE { VALUES ?p { %s } ?p wdt:P106 ?o . ?o rdfs:label ?occ FILTER(lang(?occ)="en") }''','occ')
run('''SELECT ?p ?aw ?y WHERE { VALUES ?p { %s } ?p p:P166 ?s . ?s ps:P166 ?a . ?a wdt:P31|wdt:P279 wd:Q7191 . ?a rdfs:label ?aw FILTER(lang(?aw)="en") OPTIONAL{?s pq:P585 ?y} }''','nobel')
run('''SELECT ?p ?m WHERE { VALUES ?p { %s } ?p wdt:P1196 ?m }''','manner')
run('''SELECT ?p ?pos ?kind WHERE { VALUES ?p { %s } ?p wdt:P39 ?pos . VALUES (?cls ?kind) {(wd:Q48352 "hos") (wd:Q2285706 "hog") (wd:Q116 "mon")} ?pos wdt:P31?/wdt:P279* ?cls }''','pos',40)
run('''SELECT ?p ?nt WHERE { VALUES ?p { %s } ?p wdt:P97 ?t . ?t wdt:P31?/wdt:P279* wd:Q355567 . BIND("noble" AS ?nt) }''','title',60)
json.dump(A,open('attrs.json','w'));print(len(A))
