"""Usage: python3 session_cost.py <session.jsonl>  -> model, calls, tokens, cost for one pi session."""
import json,sys
t=dict(input=0,output=0,cacheRead=0,cacheWrite=0,totalTokens=0);c=0;n=0;models=set()
for line in open(sys.argv[1]):
    j=json.loads(line)
    if j.get('type')=='message' and j['message'].get('role')=='assistant':
        u=j['message'].get('usage') or {}; models.add(j['message'].get('model')); n+=1
        for k in t: t[k]+=u.get(k,0)
        c+=(u.get('cost') or {}).get('total',0)
print(f"models={sorted(models)} calls={n} " + " ".join(f"{k}={v:,}" for k,v in t.items()) + f" cost=${c:.2f}")
