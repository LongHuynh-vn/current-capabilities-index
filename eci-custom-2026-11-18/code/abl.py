import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
from run2 import *
base=anchor(fit(data,lam=0.01)[0])
top=[m for m in sc if sc[m]>163 and m in base]
bias=np.mean([sc[m]-base[m] for m in top])
adj=lambda S,m:(sc[m]+S[m]-base[m]) if m in sc else S[m]+bias
keys=[F,C,'GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6 Sol']
def run(name,S):
    E=anchor(fit(S,lam=0.01)[0]); v=[adj(E,m) for m in keys]
    print(f"{name:34s}"+" ".join(f"{x:7.2f}" for x in v)+f"  F-Op {v[0]-v[4]:.2f} F-C {v[0]-v[1]:.2f}")
print(' '*34+'  '.join(k.split()[-1] for k in keys))
run('S1 (FC2 only)',S1)
add={'ARC-AGI-3 Standard':arc3,'Terminal-Bench 4.1':tb41}
for o in ['WeirdML','ARC-AGI','Terminal Bench','OSWorld','FrontierMath-2025-02-28-Private','FrontierMath-Tier-4-2025-07-01-Private']:
    run('S1 - '+o[:28],[r for r in S1 if r[1]!=o])
run('S1 + ARC3',S1+rows('ARC-AGI-3 Standard',arc3))
run('S1 + TB4.1',S1+rows('Terminal-Bench 4.1',tb41))
run('S1 - ARC1 + ARC3',[r for r in S1 if r[1]!='ARC-AGI']+rows('ARC-AGI-3 Standard',arc3))
run('S1 - TB2 + TB4.1',[r for r in S1 if r[1]!='Terminal Bench']+rows('Terminal-Bench 4.1',tb41))
run('S2',S2)
