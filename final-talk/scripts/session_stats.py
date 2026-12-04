"""Write build/session_stats.json for the deck's 'made with pi' note.
Usage: python3 scripts/session_stats.py <session.jsonl> [more.jsonl ...]"""
import json,sys
t=dict(input=0,output=0,cacheRead=0,cacheWrite=0,totalTokens=0);c=0;n=0
for f in sys.argv[1:]:
    for line in open(f):
        j=json.loads(line)
        if j.get('type')=='message' and j['message'].get('role')=='assistant':
            u=j['message'].get('usage') or {}; n+=1
            for k in t: t[k]+=u.get(k,0)
            c+=(u.get('cost') or {}).get('total',0)
out=dict(cost=round(c,2),calls=n,tokensM=round(t['totalTokens']/1e6,2),cachePct=round(100*t['cacheRead']/max(t['totalTokens'],1)))
json.dump(out,open('build/session_stats.json','w')); print(out)
