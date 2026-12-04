import json,glob,os,collections as C,datetime as D
files=glob.glob('**/*.jsonl',recursive=True)
bym=C.defaultdict(lambda:[0,0,0,0,0,0.0,0]) # in,out,cr,cw,tot,cost,calls
byproj=C.defaultdict(float); bymonth=C.defaultdict(float); byprov=C.defaultdict(float)
usermsgs=0; tools=C.Counter(); sess=0; durs=[]; sesscost=[]; subsess=0
sessuser=[]
for f in files:
    proj=f.split('/')[0]; sess+=1
    if 'subagent' in f.lower() or f.count('/')>1: subsess+=1
    ts=[];c=0;u=0
    for line in open(f,errors='ignore'):
        try:j=json.loads(line)
        except:continue
        t=j.get('timestamp')
        if isinstance(t,str): ts.append(t)
        if j.get('type')!='message':continue
        m=j['message']
        if m.get('role')=='user':
            if any(x.get('type')=='text' for x in m.get('content',[]) if isinstance(x,dict)) or isinstance(m.get('content'),str): u+=1
        if m.get('role')=='assistant':
            for x in m.get('content',[]):
                if isinstance(x,dict) and x.get('type')=='toolCall': tools[x.get('name')]+=1
            us=m.get('usage')
            if us:
                k=m.get('model','?'); b=bym[k]
                b[0]+=us.get('input',0);b[1]+=us.get('output',0);b[2]+=us.get('cacheRead',0);b[3]+=us.get('cacheWrite',0);b[4]+=us.get('totalTokens',0)
                cost=(us.get('cost') or {}).get('total',0) or 0
                b[5]+=cost;b[6]+=1;c+=cost
                byproj[proj]+=cost; byprov[m.get('provider','?')]+=cost
                if isinstance(t,str): bymonth[t[:7]]+=cost
    usermsgs+=u; sessuser.append(u)
    if len(ts)>1:
        a=D.datetime.fromisoformat(min(ts).replace('Z','+00:00'));b2=D.datetime.fromisoformat(max(ts).replace('Z','+00:00'));durs.append((b2-a).total_seconds()/60)
    sesscost.append(c)
print('files',sess,'nested',subsess,'user text msgs',usermsgs)
T=[0]*7
for k,v in sorted(bym.items(),key=lambda x:-x[1][5]):
    print(f"{k:45s} calls={v[6]:6d} in={v[0]:>11,} out={v[1]:>10,} cR={v[2]:>13,} cW={v[3]:>11,} tot={v[4]:>13,} ${v[5]:8.2f}")
    T=[a+b for a,b in zip(T,v)]
print('TOTAL',[f"{x:,.2f}" for x in T])
print('provider',dict(byprov))
print('month',dict(sorted(bymonth.items())))
for k,v in sorted(byproj.items(),key=lambda x:-x[1]): print(f"  {k[:90]:90s} ${v:.2f}")
print(tools.most_common(15))
import statistics as S
d=sorted(durs); print('sess dur min: median',S.median(d),'p25',d[len(d)//4],'p75',d[3*len(d)//4],'p90',d[int(.9*len(d))],'max',d[-1])
sc=[x for x in sesscost if x>0]; print('sessions w cost',len(sc),'median $',S.median(sc),'mean',S.mean(sc),'max',max(sc))
