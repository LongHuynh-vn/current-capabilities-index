import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
from run2 import *
base=anchor(fit(data,lam=0.01)[0])
top=[m for m in sc if sc[m]>163 and m in base]
bias=np.mean([sc[m]-base[m] for m in top])
adj=lambda S,m:(sc[m]+S[m]-base[m]) if m in sc else S[m]+bias
# S3: also drop saturated benches (median of 6 frontier >= 0.9)
fr=[F,C,'GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra','Claude Fable 5.1','Gemini 4 Argon']
bs=sorted(set(b for _,b,_ in S2)); sat=[]
for b in bs:
    v=[p for m,bb,p in S2 if bb==b and m in fr]
    if len(v)>=2 and np.median(v)>=0.9: sat.append(b)
print('saturated',sat)
S3=[r for r in S2 if r[1] not in sat]
E=anchor(fit(S3,lam=0.01)[0])
keys=[F,C,'GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra','Gemini 4 Argon','Claude Fable 5.1','Claude Sonnet 5.5']
print('S3',{k:round(adj(E,k),2) for k in keys})
rng=np.random.default_rng(1); out=[]
bs=sorted(set(b for _,b,_ in S2))
for i in range(int(sys.argv[1])):
    drop=set(rng.choice(bs,size=int(0.2*len(bs)),replace=False))
    E=anchor(fit([r for r in S2 if r[1] not in drop],lam=0.01)[0])
    out.append({k:adj(E,k) for k in keys})
json.dump(out,open(OUT+'boot2.json','w'))
A=np.array([[o[k] for k in keys] for o in out])
for j,k in enumerate(keys): print(f"{k:20s} med {np.median(A[:,j]):.2f} 5% {np.percentile(A[:,j],5):.2f} 95% {np.percentile(A[:,j],95):.2f}")
R=(-A).argsort(1).argsort(1)+1
for j,k in enumerate(keys[:7]): print(k, np.bincount(R[:,j],minlength=10)[1:8])
print('P(F>C)',np.mean(A[:,0]>A[:,1]),'P(C>Astra)',np.mean(A[:,1]>A[:,2]),'P(Sol>Opus)',np.mean(A[:,3]>A[:,4]),'P(Astra>Sol)',np.mean(A[:,2]>A[:,3]))
