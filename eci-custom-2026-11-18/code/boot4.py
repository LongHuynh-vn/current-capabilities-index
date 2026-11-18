import sys, json, time, numpy as np
sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
import run4 as R
from fit import fit, anchor
name=sys.argv[1]; N=int(sys.argv[2])
SS={'E0':R.E0,'S4':R.S4}[name]
keys=R.KEYS
bs=sorted(set(b for _,b,_ in SS)); rng=np.random.default_rng(7); out=[]; t=time.time()
for i in range(N):
    drop=set(rng.choice(bs,size=int(0.2*len(bs)),replace=False))
    E=anchor(fit([r for r in SS if r[1] not in drop],lam=0.01)[0])
    out.append([R.adj(E,k) if k in E else np.nan for k in keys])
A=np.array(out,dtype=float)
json.dump({'keys':keys,'A':A.tolist()},open(OUT+f'boot4_{name}.json','w'))
print(name,'n',len(A),'time',round(time.time()-t))
for j,k in enumerate(keys):
    a=A[:,j]; a=a[~np.isnan(a)]
    print(f"{k:20s} med {np.median(a):.2f} [{np.percentile(a,5):.2f}, {np.percentile(a,95):.2f}] n={len(a)}")
B=np.nan_to_num(A,nan=-1e9); Rk=(-B).argsort(1).argsort(1)+1
for j,k in enumerate(keys[:6]): print(f"{k:20s} ranks", np.bincount(Rk[:,j],minlength=8)[1:8])
P=lambda a,b:np.mean(A[:,keys.index(a)]>A[:,keys.index(b)])
print('P(Astra62>Fable52)',P('GPT-6.2 Astra','Claude Fable 5.2'),'P(Astra62>Carbon)',P('GPT-6.2 Astra','Gemini 4 Carbon'),
      'P(Sol62>Carbon)',P('GPT-6.2 Sol','Gemini 4 Carbon'),'P(Sol62>Astra6)',P('GPT-6.2 Sol','GPT-6 Astra'))
