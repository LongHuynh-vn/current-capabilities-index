import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
from run3 import *
base=anchor(fit(data,lam=0.01)[0])
top=[m for m in sc if sc[m]>163 and m in base]
bias=np.mean([sc[m]-base[m] for m in top])
adj=lambda S,m:(sc[m]+S[m]-base[m]) if m in sc else S[m]+bias
keys=[F,C,'GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra','Gemini 4 Argon','Claude Fable 5.1','Claude Sonnet 5.5']
S=S4; bs=sorted(set(b for _,b,_ in S)); rng=np.random.default_rng(1); out=[]
import time; t=time.time()
for i in range(int(sys.argv[1])):
    drop=set(rng.choice(bs,size=int(0.2*len(bs)),replace=False))
    E=anchor(fit([r for r in S if r[1] not in drop],lam=0.01)[0]); out.append([adj(E,k) for k in keys])
A=np.array(out); print('n',len(A),'time',round(time.time()-t))
for j,k in enumerate(keys): print(f"{k:20s} med {np.median(A[:,j]):.2f} 5% {np.percentile(A[:,j],5):.2f} 95% {np.percentile(A[:,j],95):.2f}")
R=(-A).argsort(1).argsort(1)+1
for j,k in enumerate(keys): print(f"{k:20s}", np.bincount(R[:,j],minlength=10)[1:10])
p=lambda a,b:np.mean(A[:,keys.index(a)]>A[:,keys.index(b)])
print('F>C',p(F,C),'C>Astra',p(C,'GPT-6 Astra'),'Astra>Sol',p('GPT-6 Astra','GPT-6.1 Sol'),'Sol>Opus',p('GPT-6.1 Sol','Claude Opus 5.5'),'Argon>Fable5.1',p('Gemini 4 Argon','Claude Fable 5.1'),'Terra>Argon',p('GPT-6.1 Terra','Gemini 4 Argon'))
