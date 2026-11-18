"""S6 sensitivity: S5 minus five near-saturated benchmarks (frontier best >= ~92%)."""
import sys
sys.path.insert(0, '.'); from paths import OUT
import json
from fit import fit, anchor
import run6 as R
NEAR = {'Mystery Game Puzzles', 'EBR-bench', 'MirrorCode', 'SimpleQA Verified', 'SimpleBench'}
S6 = [r for r in R.S5 if r[1] not in NEAR]
out = {}
for name, SS in [('S4', R.S4), ('S5', R.S5), ('S6', S6)]:
    E = anchor(fit(SS, lam=0.01)[0])
    out[name] = {k: round(float(R.adj(E, k)), 2) for k in R.KEYS if k in E}
    print(name, len({b for _, b, _ in SS}), sorted(out[name].items(), key=lambda kv: -kv[1])[:8])
json.dump(out, open(OUT + 's6.json', 'w'), indent=1)
