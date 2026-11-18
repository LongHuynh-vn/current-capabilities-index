import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
import csv, numpy as np, time, json
from fit import load, fit, anchor
data=load(EP1+'eci_bench.csv')
sc={r['Model']:float(r['eci']) for r in csv.DictReader(open(EP1+'eci_scores.csv')) if r['eci']}
fable=[('Claude Fable 5.2','ARC-AGI',0.985),('Claude Fable 5.2','ARC-AGI-2',0.938),('Claude Fable 5.2','FrontierSWE',0.699),
       ('Claude Fable 5.2','ProofBench',1.0),('Claude Fable 5.2','DTBench',0.98667),('Claude Fable 5.2','LMCA',70.08/85),
       ('Claude Fable 5.2','Remote Labor Index',0.413),('Claude Fable 5.2','APEX-Agents',0.801)]
carbon=[('Gemini 4 Carbon','APEX-Agents',0.842),('Gemini 4 Carbon','ARC-AGI',0.985),('Gemini 4 Carbon','ARC-AGI-2',0.942),('Gemini 4 Carbon','FrontierSWE',0.612)]
show=['Claude Fable 5.2','Gemini 4 Carbon','GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra','Claude Fable 5.1','Gemini 4 Argon','Claude Sonnet 5.5']
t=time.time()
base=anchor(fit(data,lam=0.01)[0])
s1=anchor(fit(data+fable,lam=0.01)[0])
s2=anchor(fit(data+fable+carbon,lam=0.01)[0])
print('time',round(time.time()-t,1))
top=[m for m in sc if sc[m]>163 and m in base]
bias=np.mean([sc[m]-base[m] for m in top])
def adj(S,m): return (sc[m]+S[m]-base[m]) if m in sc else S[m]+bias
print('bias',round(bias,2))
for name,S in [('base',base),('fable_added',s1),('fable+carbon',s2)]:
    print('\n'+name)
    ms=[m for m in show if m in S]
    for m in sorted(ms,key=lambda m:-adj(S,m)): print(f"  {m:20s} {adj(S,m):7.2f}  (raw {S[m]:.2f})")
json.dump({'base':base,'s1':s1,'s2':s2,'bias':bias},open(OUT+'res.json','w'))
