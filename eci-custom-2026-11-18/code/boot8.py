"""Robustness checks for the 2026-12-17 refresh (run8.py). Run from inside code/.

  python3 boot8.py S4 40 <seed>   bootstrap: 40 resamples, each drops a random 20% of benchmarks -> boot8_S4_<seed>.json
  python3 boot8.py S5 40 <seed>   same for S5
  python3 boot8.py loo            leave-one-benchmark-out on Epoch's set (O) and on S4 for the leader - runner-up gap -> loo8.txt
  python3 boot8.py repl           raw fits of Epoch's set with single benchmarks removed, plus S4/S5 -> repl8.json
"""
import sys, json, time
sys.path.insert(0, '.'); from paths import OUT
import numpy as np
from fit import fit, anchor
import run8 as R

a, b = R.LEAD
mode = sys.argv[1]

if mode == 'loo':
    lines = []
    for tag, rows in [('O', R.O), ('S4', R.S4)]:
        benches = sorted({bb for m, bb, _ in rows if m in (a, b)})
        E = anchor(fit(rows, lam=0.01)[0]); g0 = E[a] - E[b]
        out = []
        for bb in benches:
            E = anchor(fit([r for r in rows if r[1] != bb], lam=0.01)[0])
            out.append((bb, round(E[a] - E[b] - g0, 2)))
        lines.append(f"{tag} base gap ({a} - {b}) {g0:+.2f}")
        lines += [f"  {tag} drop {bb:38s} gap change {d:+.2f}" for bb, d in sorted(out, key=lambda x: x[1])]
    open(OUT + 'loo8.txt', 'w').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))
    sys.exit()

if mode == 'repl':
    drop = lambda rows, bs: [r for r in rows if r[1] not in bs]
    show = [a, b, R.A2, R.N]
    variants = [('O official replication', R.O), ('O -SpireClimb', drop(R.O, {'SpireClimb'})),
                ('O -MirrorCode', drop(R.O, {'MirrorCode'})), ('O -CritPt v2', drop(R.O, {'CritPt v2'})),
                ('O -MazeBench', drop(R.O, {'MazeBench'})), ('O -EBR-bench', drop(R.O, {'EBR-bench'})),
                ('O -Chess Puzzles', drop(R.O, {'Chess Puzzles'})), ('O -saturated', drop(R.O, set(R.SAT))),
                ('O +ARC (ARC Prize rows)', R.O_arc), ('S4', R.S4), ('S5', R.S5)]
    res = {}
    for name, rows in variants:
        E = anchor(fit(rows, lam=0.01)[0])
        res[name] = {m: round(float(E[m]), 2) for m in show if m in E}
        print(f"{name:28s} " + '  '.join(f"{m.split()[-1] if m != R.N else 'Neon'} {res[name].get(m)}" for m in show) +
              f"  gap {res[name][a] - res[name][b]:+.2f}", flush=True)
    json.dump(res, open(OUT + 'repl8.json', 'w'), indent=1)
    sys.exit()

N, seed = int(sys.argv[2]), int(sys.argv[3])
SS = R.SCEN[mode]
bs = sorted({bb for _, bb, _ in SS})
rng = np.random.default_rng(seed)
out = []
t = time.time()
for i in range(N):
    dropb = set(rng.choice(bs, size=int(0.2 * len(bs)), replace=False))
    E = anchor(fit([r for r in SS if r[1] not in dropb], lam=0.01)[0])
    out.append([R.adj(E, k) if k in E else np.nan for k in R.KEYS])
json.dump({'keys': R.KEYS, 'A': out}, open(OUT + f'boot8_{mode}_{seed}.json', 'w'))
print(mode, seed, 'done', round(time.time() - t))
