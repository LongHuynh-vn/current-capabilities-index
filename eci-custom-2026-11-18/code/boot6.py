import sys, json, time
sys.path.insert(0, '.'); from paths import EP1, EP2, EP3, OUT
import numpy as np
from fit import fit, anchor
import run6 as R

name, N, seed = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
SS = R.SCEN[name]
keys = R.KEYS
bs = sorted({b for _, b, _ in SS})
rng = np.random.default_rng(seed)
out = []
t = time.time()
for i in range(N):
    drop = set(rng.choice(bs, size=int(0.2 * len(bs)), replace=False))
    E = anchor(fit([r for r in SS if r[1] not in drop], lam=0.01)[0])
    out.append([R.adj(E, k) if k in E else np.nan for k in keys])
json.dump({'keys': keys, 'A': out}, open(OUT+f'boot6_{name}_{seed}.json', 'w'))
print(name, seed, 'done', round(time.time() - t))
