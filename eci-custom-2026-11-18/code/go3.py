import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
from run3 import *
base=anchor(fit(data,lam=0.01)[0])
top=[m for m in sc if sc[m]>163 and m in base]
bias=np.mean([sc[m]-base[m] for m in top])
adj=lambda S,m:(sc[m]+S[m]-base[m]) if m in sc else S[m]+bias
keys=[F,C,'GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra','Gemini 4 Argon','Claude Fable 5.1','Claude Sonnet 5.5']
res={}
for name,S in [('S2',S2),('S4',S4),('S5',S5),('S4-RoboDojo',S4_noRB),('S4-Math',S4_noMath)]+[('S2+'+k,S2+rows(k,d)) for k,d in NEW.items()]:
    Cd,x,models,benches=fit(S,lam=0.01); E=anchor(Cd)
    v={k:adj(E,k) for k in keys}; res[name]=v
    print(f"{name:22s}"+" ".join(f"{v[k]:7.2f}" for k in keys)+f" | F-C {v[F]-v[C]:.2f} F-Op {v[F]-v['Claude Opus 5.5']:.2f}")
    if name=='S4':
        M,B=len(models),len(benches); D=x[M:M+B]; A=np.exp(x[M+B:]); c1,c2=Cd['Claude 3.5 Sonnet'],Cd['GPT-5']; s=20/(c2-c1)
        for b in NEW:
            i=benches.index(b); print(f"     {b:14s} diff {130+(D[i]-c1)*s:6.1f} slope/10 {A[i]*10/s:5.2f}")
json.dump(res,open(OUT+'res3.json','w'))
