import json,glob,collections as C,datetime as D,statistics as S
top=[f for f in glob.glob('*/*.jsonl')]; nest=[f for f in glob.glob('**/*.jsonl',recursive=True) if f.count('/')>1]
def stats(fs):
    um=0;cost=0;durs=[];cm=0;reads=0;bashes=0;wk=C.Counter()
    for f in fs:
        ts=[]
        for line in open(f,errors='ignore'):
            try:j=json.loads(line)
            except:continue
            if isinstance(j.get('timestamp'),str): ts.append(j['timestamp'])
            if j.get('type')!='message':continue
            m=j['message']
            if m.get('role')=='user': um+=1
            if m.get('role')=='assistant':
                cost+=((m.get('usage') or {}).get('cost') or {}).get('total',0) or 0
                for x in m.get('content',[]):
                    if isinstance(x,dict) and x.get('type')=='toolCall':
                        a=json.dumps(x.get('arguments',''))
                        if 'codemap' in a.lower() or 'code_map' in a.lower() or 'codegraph' in a.lower(): cm+=1
                        if x.get('name')=='read': reads+=1
        if len(ts)>1:
            a=D.datetime.fromisoformat(min(ts).replace('Z','+00:00'));b=D.datetime.fromisoformat(max(ts).replace('Z','+00:00'));durs.append((b-a).total_seconds()/60)
            wk[min(ts)[:10]]+=1
    d=sorted(durs)
    print(len(fs),'user msgs',um,'cost',round(cost,2),'codemap calls',cm,'reads',reads)
    print(' dur median %.1f p25 %.1f p75 %.1f p90 %.1f'%(S.median(d),d[len(d)//4],d[3*len(d)//4],d[int(.9*len(d))]))
    b=C.Counter(); 
    for x in d: b['<3' if x<3 else '3-5' if x<5 else '5-10' if x<10 else '10-15' if x<15 else '15-30' if x<30 else '30-60' if x<60 else '>60']+=1
    print(' buckets',dict(b)); print(' active days',len(wk))
print('TOP');stats(top);print('NESTED');stats(nest)
