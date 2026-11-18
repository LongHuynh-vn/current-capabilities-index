import sys, json
sys.path.insert(0, '.'); from paths import EP1, EP2, EP3, OUT
import numpy as np
from fit import fit, anchor
import run5 as R5  # noqa: runs base fits on import (fast)

A, F, C = R5.A, R5.F, R5.C
mode, N = sys.argv[1], int(sys.argv[2])

if mode == 'loo':
    O = R5.O
    benches = sorted({b for m, b, _ in O if m in (A, F)})
    E = anchor(fit(O, lam=0.01)[0]); g0 = E[A] - E[F]
    out = []
    for b in benches:
        E = anchor(fit([r for r in O if r[1] != b], lam=0.01)[0])
        out.append((b, round(E[A] - E[F] - g0, 2)))
    for b, d in sorted(out, key=lambda x: x[1]):
        print(f"  drop {b:38s} gap change {d:+.2f}")
    sys.exit()

rows = {'O': R5.O, 'S4': R5.S4o}[mode]
benches = sorted({b for _, b, _ in rows})
rng = np.random.default_rng(11)
gaps, astra_rank1 = [], 0
keep_models = [A, F, C, 'GPT-6 Astra', 'Claude Opus 5.5', 'GPT-6.1 Sol']
for i in range(N):
    dropb = set(rng.choice(benches, size=int(0.2 * len(benches)), replace=False))
    sub = [r for r in rows if r[1] not in dropb]
    try:
        E = anchor(fit(sub, lam=0.01)[0])
    except Exception:
        continue
    if A not in E or F not in E:
        continue
    gaps.append(E[A] - E[F])
    top = max([m for m in keep_models if m in E], key=lambda m: E[m])
    astra_rank1 += (top == A)
g = np.array(gaps)
print(mode, 'n', len(g), 'median gap', round(float(np.median(g)), 2),
      '5-95%', np.round(np.percentile(g, [5, 95]), 2).tolist(),
      'P(Astra>Fable)', round(float((g > 0).mean()), 2), 'Astra #1 frac', round(astra_rank1 / len(g), 2))
