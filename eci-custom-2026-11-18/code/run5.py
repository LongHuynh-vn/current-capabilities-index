import sys, time, json
sys.path.insert(0, '.'); from paths import EP1, EP2, EP3, OUT
import numpy as np
from fit import fit, anchor
import run4 as R4

A, F, C, S = R4.A, R4.F, R4.C, R4.S
# Official Epoch rows for GPT-6.2 Astra (eci_benchmarks.csv, 2026-11-18)
off = [(A, 'GPQA diamond', 0.9978254769921436), (A, 'OTIS Mock AIME 2024-2025', 1.0),
       (A, 'SimpleQA Verified', 0.785), (A, 'Chess Puzzles', 0.7685185185185186),
       (A, 'FrontierMath-Tiers-1-3-v2-Private', 0.9750692520775623),
       (A, 'FrontierMath-Tier-4-v2-Private', 1.0), (A, 'EBR-bench', 0.9238095238095236),
       (A, 'Mystery Game Puzzles', 0.9449217889402952), (A, 'MirrorCode', 0.6777777777777778),
       (A, 'Furniture Assembly', 0.8452380952380955), (A, 'SpireClimb', 0.4133333333333333)]
O = R4.data + off
KEYS = [A, F, C, 'GPT-6 Astra', 'Claude Opus 5.5', 'GPT-6.1 Sol', S]


def run(rows, tag):
    t = time.time()
    E = anchor(fit(rows, lam=0.01)[0])
    v = {k: round(E[k], 2) for k in KEYS if k in E}
    print(f"{tag:42s} Astra {v.get(A)}  Fable {v.get(F)}  gap {v[A]-v[F]:+.2f}  Carbon {v.get(C)}  ({time.time()-t:.0f}s)", flush=True)
    return v


res = {}
res['O official replication'] = run(O, 'O official replication')
drop = lambda rows, bs: [r for r in rows if r[1] not in bs]
res['O -SpireClimb'] = run(drop(O, {'SpireClimb'}), 'O -SpireClimb')
res['O -MirrorCode'] = run(drop(O, {'MirrorCode'}), 'O -MirrorCode')
res['O -Spire -Mirror'] = run(drop(O, {'SpireClimb', 'MirrorCode'}), 'O -Spire -Mirror')
res['O -saturated'] = run(drop(O, set(R4.SAT)), 'O -saturated')
res['O +ARC (OpenAI-reported)'] = run(O + R4.arc_new, 'O +ARC (OpenAI-reported)')
# S4 rebuilt on official Astra rows
S2o = [r for r in O + R4.arc_new if r[1] not in R4.OLD] + R4.rows('FrontierCode 2.0', R4.fc2) + \
      R4.rows('ARC-AGI-3 Standard', R4.arc3) + R4.rows('Terminal-Bench 4.1', R4.tb41)
S4o = S2o + sum([R4.rows(k, d) for k, d in R4.NEW.items()], [])
res['S4 official-rows'] = run(S4o, 'S4 (swap+new) official rows')
res['S5 official-rows'] = run(drop(S4o, set(R4.SAT)), 'S5 (S4 - saturated)')
json.dump(res, open(OUT+'res5.json', 'w'), indent=1)
