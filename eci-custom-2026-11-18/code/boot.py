import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
import csv, numpy as np, json
from fit import load, fit, anchor
exec(open('run.py').read().split("show=")[0].split("data=load")[0])
data=load(EP1+'eci_bench.csv')
fable=[('Claude Fable 5.2','ARC-AGI',0.985),('Claude Fable 5.2','ARC-AGI-2',0.938),('Claude Fable 5.2','FrontierSWE',0.699),
       ('Claude Fable 5.2','ProofBench',1.0),('Claude Fable 5.2','DTBench',0.98667),('Claude Fable 5.2','LMCA',70.08/85),
       ('Claude Fable 5.2','Remote Labor Index',0.413),('Claude Fable 5.2','APEX-Agents',0.801)]
carbon=[('Gemini 4 Carbon','APEX-Agents',0.842),('Gemini 4 Carbon','ARC-AGI',0.985),('Gemini 4 Carbon','ARC-AGI-2',0.942),('Gemini 4 Carbon','FrontierSWE',0.612)]
full=data+fable+carbon
benches=sorted(set(b for _,b,_ in full))
rng=np.random.default_rng(1)
keys=['Claude Fable 5.2','Gemini 4 Carbon','GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra']
out=[]
N=int(sys.argv[1])
for i in range(N):
    drop=set(rng.choice(benches,size=int(0.2*len(benches)),replace=False))
    d=[r for r in full if r[1] not in drop]
    E=anchor(fit(d,lam=0.01)[0])
    out.append({k:E.get(k) for k in keys})
json.dump(out,open(OUT+'boot.json','w'))
print('done',len(out))
