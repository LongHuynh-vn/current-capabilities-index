import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
from run2 import *
Cd,x,models,benches=fit(S2,lam=0.01)
M,B=len(models),len(benches)
D=x[M:M+B]; A=np.exp(x[M+B:])
c1,c2=Cd['Claude 3.5 Sonnet'],Cd['GPT-5']; s=20/(c2-c1)
for b in ['ARC-AGI-3 Standard','FrontierCode 2.0','Terminal-Bench 4.1','ARC-AGI-2','WeirdML v3','FrontierSWE','APEX-Agents','Remote Labor Index']:
    i=benches.index(b)
    print(f"{b:22s} diff(ECI) {130+(D[i]-c1)*s:6.1f}  slope/10ECI {A[i]*10/s:5.2f}")
    if b in('ARC-AGI-3 Standard','FrontierCode 2.0'):
        for m in [F,C,'GPT-6 Astra','GPT-6.1 Sol','Gemini 4 Argon','Claude Opus 5','Claude Sonnet 5.5','GPT-6 Sol']:
            z=A[i]*(Cd[m]-D[i]); p=1/(1+np.exp(-z))
            obs=dict((mm,v) for mm,bb,v in S2 if bb==b).get(m)
            print(f"    {m:20s} pred {p:.3f} obs {obs}")
