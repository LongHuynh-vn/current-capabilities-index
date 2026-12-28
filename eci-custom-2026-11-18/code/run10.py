"""Current Capabilities Index (CCI), refresh of 2026-12-25. HEADLINE (supersedes run9.py).

What changed against the 2026-12-22 run (run9.py):
- Epoch snapshot 2026-12-25 (data/epoch_2026-12-25): Epoch now scores Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium,
  so they are no longer provisional and the hand-added rows on Epoch's benchmarks are gone. No model is provisional now.
- New benchmark: DeepRSI v1.1 (Hillclimb, run by Artificial Analysis): 13 long-horizon ML-research tasks on a private verifier.
  The board reports a Bradley-Terry Elo with the starter code fixed at 1000. It enters like AA-3D: the win probability against
  the board's own fixed anchor. 8 of its 11 models are in Epoch's data (not: Muse Wonder Full, MiniMax-M4, DeepSeek V4.1 Flash 1214).
- External tables re-read on 2026-12-25 (raw pages in captures/2026-12-25_pages/):
    AA-3D v2, Riemann-bench   + Opus 5.6 (and Sonnet 5.6 on AA-3D)
    Chartography v1.1         + Opus 5.6; Surge changed Fable 5.2 from 80.8 to 82.6
    MathArena                 full refresh (MathArena re-estimates its IRT model as models are added); Opus 5.6 left out, see EXCLUDED
    FrontierCode 2.0, ARC-AGI-3, Terminal-Bench 4.1, HLE-Diamond, MKA   unchanged for every model in Epoch's data
    RoboDojo Sim, BenchCAD 2.1   unchanged (launch posts only)
- Correction of 2026-12-28, same data: Opus 5.6's MathArena score is left out, because it mostly counts refusals (EXCLUDED below).

Run from inside code/:  python3 run10.py
"""
import sys, csv, json
sys.path.insert(0, '.'); from paths import EP6, OUT
import numpy as np
from fit import load, fit, anchor
import run9 as P   # 2026-12-22 tables; only the differences are written out below

ADA, A3, F, A2, N, C, O56, S56, HE = P.ADA, P.A3, P.F, P.A2, P.N, P.C, P.O56, P.S56, P.HE

# ---------------- Epoch data (official benchmark rows and scores)
O = load(EP6 + 'eci_bench.csv')
SCORES = list(csv.DictReader(open(EP6 + 'eci_scores.csv')))
sc = {r['Model']: float(r['eci']) for r in SCORES if r['eci']}
allm = {m for m, _, _ in O}

# ---------------- provisional models: none in this snapshot (same interface as run9.py)
PROV, prov_rows = {}, []
O_prov = O + prov_rows

# ---------------- external tables (score in %, keyed by Epoch model name). Accessed 2026-12-25.
fc2, arc3, tb41, hle, mka, robo, benchcad = P.fc2, P.arc3, P.tb41, P.hle, P.mka, P.robo, P.benchcad
win = lambda elo: 100 / (1 + 10 ** ((1000 - elo) / 400))   # win probability (%) against the board's anchor at Elo 1000
elo3d = {**P.elo3d, S56: 1259, O56: 1246}                  # anchor: GPT-6 Luna
aa3d = {m: win(v) for m, v in elo3d.items()}
chart = {**P.chart, O56: 91.0, F: 82.6}
riemann = {**P.riemann, O56: 70.7}
elorsi = {O56: 1986.6, A3: 1793.9, 'Claude Opus 5.5': 1693.6, F: 1690.3, C: 1648.7, N: 1642.3, 'GPT-6.2 Sol': 1570.4,
          'Kimi K3.1 Pro': 1250.7}                         # anchor: the starter code
deeprsi = {m: win(v) for m, v in elorsi.items()}
matharena = {'GPT-6.3 Astra': 97.7, 'GPT-6.2 Astra': 86.4, 'Gemini 4 Neon': 84.8, 'GPT-6.2 Sol': 83.4, 'Gemini 4 Carbon': 80.1,
             'GPT-6.1 Sol': 75.0, 'GPT-6 Astra': 74.6, 'Claude Fable 5.2': 74.1, 'GPT-6 Sol': 70.5, 'Claude Opus 5.5': 68.7,
             'Claude Fable 5.1': 67.7, 'Gemini 4 Argon': 58.0, 'Claude Opus 5': 57.9, 'Mistral 5 Flash Preview': 51.5,
             'GPT-5.6 Sol': 50.4, 'GPT-5.5': 49.0, 'Kimi K3.1 Pro': 47.5, 'Mistral 5 Nano Preview': 46.6,
             'Muse Wonder': 44.6, 'Qwen4-Max': 43.7, 'GPT-5.4 Pro': 42.9, 'Claude Fable 5': 41.5, 'DeepSeek V4.1 Flash 1017': 40.1,
             'Kimi K3': 39.2, 'Qwen 3.8 Max': 39.2, 'Muse Spark 1.3': 37.7, 'Inkling 2 Small': 37.1, 'Muse Spark 1.1': 35.7,
             'DeepSeek V4.1 Flash': 34.5, 'Claude Opus 4.8': 32.7, 'Grok 4.7': 32.6, 'GPT-5.4': 32.2, 'GPT-5.2': 29.9,
             'Gemini 3.8 Flash': 29.6, 'Grok 4.5': 29.2, 'Gemini 3.1 Pro': 27.0, 'Muse Spark Open': 25.2, 'DeepSeek-V4-Flash': 24.2,
             'DeepSeek-V4-Pro': 24.0, 'Gemini 3.7 Flash': 23.5, 'Gemini 3.5 Flash': 23.4, 'Mistral Large 4': 23.3, 'Kimi K2.6': 22.7,
             'Claude Opus 4.6': 22.0, 'Gemini 3.6 Flash': 21.8, 'GLM-5.2': 21.5, 'Claude Opus 4.7': 19.5, 'Gemini 3 Pro': 19.5,
             'Gemini 3 Flash': 19.5, 'GLM-5.1': 19.3, 'GLM-5': 19.1, 'Kimi K2.5': 17.7, 'GPT-5.1': 17.2, 'GPT-5': 17.1}
assert set(matharena) == set(P.matharena)
# Published scores left out of the fit, with the reason (METHODOLOGY.md, section 5, decision of 2026-12-28)
EXCLUDED = {('MathArena', O56): (50.2, 'safety classifiers refused 104 of its 212 MathArena problems and each refusal scored zero')}

SWAP = {'FrontierCode 2.0': fc2, 'ARC-AGI-3 Standard': arc3, 'Terminal-Bench 4.1': tb41}
NEW = {'HLE-Diamond': hle, 'MKA': mka, 'AA-3D v2': aa3d, 'Chartography v1.1': chart, 'RoboDojo Sim': robo,
       'Riemann-bench': riemann, 'MathArena': matharena, 'BenchCAD 2.1': benchcad, 'DeepRSI v1.1': deeprsi}
for k, d in list(SWAP.items()) + list(NEW.items()):
    for m in d:
        assert m in allm, (k, m)
        assert (k, m) not in EXCLUDED, (k, m)

# ---------------- scenarios
rows = lambda name, d: [(m, name, v / 100) for m, v in d.items()]
OLD, SAT, NEAR = P.OLD, P.SAT, P.NEAR

S2 = [r for r in O_prov if r[1] not in OLD] + sum([rows(k, d) for k, d in SWAP.items()], [])
S4 = S2 + sum([rows(k, d) for k, d in NEW.items()], [])
S5 = [r for r in S4 if r[1] not in set(SAT)]
S6 = [r for r in S5 if r[1] not in NEAR]
S4_noSpire = [r for r in S4 if r[1] != 'SpireClimb']
S4_noRSI = [r for r in S4 if r[1] != 'DeepRSI v1.1']   # what adding DeepRSI does to the headline
SCEN = {'S2': S2, 'S4': S4, 'S5': S5, 'S6': S6, 'S4_noSpire': S4_noSpire}

# ---------------- relative-delta adjustment to Epoch's official scale
base = anchor(fit(O, lam=0.01)[0])
top = [m for m in sc if sc[m] > 163 and m in base]
bias = float(np.mean([sc[m] - base[m] for m in top]))
mae = float(np.mean([abs(sc[m] - base[m]) for m in top]))
adj = lambda E, m: (sc[m] + E[m] - base[m]) if m in sc else E[m] + bias

# tracked models (bootstrap, rank probabilities), in S4 order; the first 7 form the head-to-head grid
KEYS = [ADA, O56, A3, F, A2, S56, N, C, 'GPT-6.2 Sol', 'GPT-6 Astra', 'Claude Opus 5.5', 'GPT-6.1 Sol', 'Gemini 4 Argon', 'GPT-6.1 Terra', HE,
        'Claude Fable 5.1', 'Claude Sonnet 5.5', 'Gemini 4 Hydrogen', 'Claude Opus 5', 'GPT-6 Sol', 'Claude Fable 5', 'GPT-5.6 Sol',
        'Muse Wonder', 'Kimi K3.1 Pro', 'Muse Ember 1.1', 'Qwen4-Max', 'Claude Haiku 5.5', 'Tencent Hy4']
assert set(KEYS) == set(P.KEYS)
# Models that are not public (Epoch: "Limited access"); see run9.py
LIMITED = {r['Model'] for r in SCORES if r['eci'] and r['Model accessibility'] == 'Limited access'}
LEAD = (A3, O56)   # gap, replication and leave-one-out views: the top two public models, both scored by Epoch
assert not LIMITED & set(LEAD)

if __name__ == '__main__':
    print('bias', round(bias, 3), 'MAE', round(mae, 3), 'n_top', len(top))
    print({k: len({b for _, b, _ in v}) for k, v in dict(O=O, **SCEN).items()}, 'models S4', len({m for m, _, _ in S4}), 'rows S4', len(S4))
    out = {'O': {k: round(float(adj(base, k)), 3) for k in KEYS if k in base}}
    for name, SS in dict(SCEN, S4_noRSI=S4_noRSI).items():
        E = anchor(fit(SS, lam=0.01)[0])
        out[name] = {k: round(float(adj(E, k)), 3) for k in KEYS if k in E}
    out['official'] = {k: sc.get(k) for k in KEYS}
    json.dump(out, open(OUT + 'res10.json', 'w'), indent=1)
    names = ['O'] + list(SCEN) + ['S4_noRSI']
    print(f"{'model':20s} {'Epoch':>7s}" + ''.join(f"{n:>11s}" for n in names))
    for k in sorted(KEYS, key=lambda k: -out['S4'].get(k, 0)):
        print(f"{k:20s} {str(sc.get(k, '-')):>7s}" + ''.join(f"{out[n].get(k, float('nan')):11.2f}" for n in names))
    from collections import Counter
    cnt, cntO = Counter(m for m, _, _ in S4), Counter(m for m, _, _ in O_prov)
    print('rows in Epoch set / S4:', {k: (cntO[k], cnt[k]) for k in KEYS[:14]})
