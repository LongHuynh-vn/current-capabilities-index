"""Current Capabilities Index (CCI), refresh of 2026-12-17. HEADLINE (supersedes run6.py).

What changed against the 2026-11-18 run (run6.py):
- Epoch snapshot 2026-12-17 (data/epoch_2026-12-17): 15 new models (GPT-6.3 Astra, Gemini 4 Neon, Gemini 4 Hydrogen,
  official GPT-6.2 Sol rows, Muse Ember / Ember 1.1, Qwen4-Max, GLM-5.4, Amazon Ergo, Tencent Hy4, Inkling 2 Small / Mini, ...),
  two new Epoch benchmarks (CritPt v2, MazeBench), and Epoch's own refit of every official score.
  Epoch now has the GPT-6.2 ARC-AGI rows, so the hand-added ones are gone; only GPT-6.3 Astra's ARC-AGI-1/-2 are added.
- External tables re-read on 2026-12-17 (raw pages in captures/2026-12-17_pages/):
    FrontierCode 2.0   whole table from Cognition's rescored board (the 11-18 table mixed the old scale with GPT-6.2's
                       new-scale launch numbers; the board now lists every model on one scale)
    ARC-AGI-3 Standard + GPT-6.3 Astra, Inkling 2 Small
    Terminal-Bench 4.1 full refresh (12 more models)
    HLE-Diamond, MKA   new models added; overlapping values unchanged
    AA-3D v2           AA-3D v1.0 was replaced by v2.0 (new briefs and limits; Elo not comparable) -> whole table swapped
    Chartography v1.1  Surge replaced v1.0 with v1.1 (scores re-run) -> whole table swapped
    Riemann-bench      new models added; overlapping values unchanged
    MathArena          full refresh (MathArena re-estimates its IRT model as models are added)
    RoboDojo Sim, BenchCAD 2.1  unchanged (no new published runs)

Run from inside code/:  python3 run8.py
"""
import sys, csv, json
sys.path.insert(0, '.'); from paths import EP4, OUT
import numpy as np
from fit import load, fit, anchor

A3, F, A2, S2M, N, C = 'GPT-6.3 Astra', 'Claude Fable 5.2', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'Gemini 4 Neon', 'Gemini 4 Carbon'

# ---------------- Epoch data (official benchmark rows and scores)
O = load(EP4 + 'eci_bench.csv')
allm = {m for m, _, _ in O}
SCORES = list(csv.DictReader(open(EP4 + 'eci_scores.csv')))
sc = {r['Model']: float(r['eci']) for r in SCORES if r['eci']}
# ARC Prize leaderboard (2026-12-17): GPT-6.3 Astra has no Epoch ARC rows yet. ARC-AGI-1 is dropped from S2 onward.
arc_new = [(A3, 'ARC-AGI', 0.985), (A3, 'ARC-AGI-2', 0.958)]

# ---------------- external tables (score in %, keyed by Epoch model name). Accessed 2026-12-17.
fc2 = {'Claude Fable 5.2': 50.2, 'Claude Opus 5.5': 47.3, 'Gemini 4 Neon': 46.2, 'GPT-6.2 Astra': 44.2, 'GPT-6.3 Astra': 44.1,
       'GPT-6 Astra': 44.0, 'GPT-6.2 Sol': 43.8, 'Gemini 4 Carbon': 42.6, 'Claude Sonnet 5.5': 42.2, 'GPT-6.1 Sol': 39.6,
       'Gemini 4 Hydrogen': 38.9, 'GPT-6 Sol': 34.9, 'Claude Fable 5.1': 34.0, 'GPT-5.6 Sol': 28.9, 'Grok 4.7': 28.9,
       'Claude Haiku 5.5': 28.9, 'Claude Opus 5': 28.1, 'Gemini 4 Argon': 27.6, 'Muse Wonder': 25.3, 'GPT-5.5': 23.6,
       'GPT-6 Luna': 22.7, 'Inkling 2 Small': 22.6, 'DeepSeek V4.1 Flash 1017': 20.2, 'GLM-5.3': 20.2, 'Kimi K3.1 Pro': 19.9,
       'Mistral Large 4': 19.7, 'Kimi K3': 18.9, 'Claude Opus 4.8': 15.3, 'GLM-5.3-Flash': 14.9, 'Muse Spark Open': 6.5,
       'Inkling-Small': 4.0, 'Beam 1.0': 3.4}
arc3 = {'GPT-6.3 Astra': 83.0, 'Claude Fable 5.2': 81.2, 'GPT-6.2 Astra': 70.3, 'Gemini 4 Carbon': 65.1, 'GPT-6 Astra': 62.7,
        'GPT-6.2 Sol': 54.9, 'GPT-6.1 Sol': 52.7, 'Gemini 4 Argon': 49.8, 'Claude Opus 5': 30.2, 'Claude Sonnet 5.5': 24.3,
        'Gemini 3.8 Flash': 10.4, 'GPT-5.6 Sol': 7.8, 'GPT-6 Sol': 4.6, 'Grok 4.6': 2.1, 'Grok 4.7': 1.8, 'Claude Opus 4.8': 1.5,
        'DeepSeek V4.1 Flash': 0.9, 'GPT-5.6 Terra': 0.8, 'Claude Haiku 5.5': 0.5, 'Claude Opus 4.6': 0.5, 'GPT-5.5': 0.4,
        'Gemini 3.1 Pro': 0.4, 'Inkling 2 Small': 0.3, 'Grok 4.5': 0.3, 'DeepSeek V4.1 Flash 1017': 0.2, 'GPT-6 Luna': 0.2,
        'GPT-5.6 Luna': 0.2, 'Claude Opus 4.7': 0.2, 'GPT-5.4': 0.2, 'Muse Spark Open': 0.1, 'Grok 4.20': 0.1}
tb41 = {'GPT-6.3 Astra': 68.2, 'Claude Opus 5.5': 65.8, 'Claude Fable 5.2': 65.8, 'Gemini 4 Carbon': 64.5,
        'Claude Sonnet 5.5': 63.9, 'GPT-6.2 Astra': 62.1, 'GPT-6.2 Sol': 61.5, 'Gemini 4 Neon': 61.2, 'GPT-6.1 Sol': 60.9,
        'GPT-6 Astra': 60.3, 'Kimi K3.1 Pro': 59.7, 'Claude Fable 5.1': 57.6, 'Gemini 4 Hydrogen': 56.4, 'Gemini 4 Argon': 55.5,
        'Claude Opus 5': 53.3, 'GPT-6.1 Terra': 53.3, 'GPT-6 Sol': 50.3, 'Muse Ember 1.1': 47.3, 'Muse Wonder': 47.0,
        'Qwen4-Max': 45.1, 'Claude Fable 5': 44.9, 'GLM-5.4': 44.2, 'GLM-5.3': 41.2, 'Claude Haiku 5.5': 40.0, 'Grok 4.7': 38.8,
        'GPT-5.6 Sol': 38.5, 'DeepSeek V4.1 Flash 1017': 38.5, 'Tencent Hy4': 37.9, 'GLM-5.3-Flash': 37.0, 'Amazon Ergo': 33.9,
        'Muse Ember': 30.6, 'Mistral Large 4': 27.6, 'Qwen3.8 Max (0902)': 27.0, 'Claude Opus 4.8': 23.6, 'Kimi K3': 23.0,
        'GPT-5.6 Terra': 21.5, 'Grok 4.6': 19.7, 'Gemini 3.8 Flash': 18.2, 'GPT-5.6 Luna': 17.6, 'GPT-6 Luna': 15.2,
        'Muse Spark 1.3': 14.8, 'Inkling 2 Small': 13.0, 'Gemini 3.7 Flash': 12.4, 'Grok 4.5': 12.4, 'Claude Sonnet 5': 12.1,
        'MiniMax-M3': 7.6, 'DeepSeek V4 Pro 0813': 6.7, 'Beam 1.0': 6.4, 'Gemini 3.1 Pro': 2.7, 'GPT-5.4 Mini': 1.8,
        'Inkling-Small': 0.9, 'Inkling': 0.0}
hle = {'Claude Fable 5.2': 80.2, 'GPT-6.3 Astra': 73.9, 'GPT-6.2 Astra': 72.2, 'Gemini 4 Neon': 71.3, 'Gemini 4 Carbon': 69.1,
       'Claude Opus 5.5': 67.9, 'GPT-6.2 Sol': 64.0, 'GPT-6 Astra': 63.8, 'Claude Fable 5.1': 60.1, 'GPT-6.1 Sol': 58.8,
       'Gemini 4 Hydrogen': 58.8, 'Claude Sonnet 5.5': 53.3, 'GPT-6.1 Terra': 47.3, 'Qwen4-Max': 44.9, 'Muse Wonder': 39.0,
       'Kimi K3.1 Pro': 37.3, 'GLM-5.4': 36.9, 'Gemini 3.8 Flash': 33.1, 'Tencent Hy4': 32.7, 'Claude Haiku 5.5': 29.6,
       'Muse Ember 1.1': 29.0, 'Inkling 2 Small': 28.7, 'DeepSeek V4.1 Flash 1017': 25.3, 'Qwen3.8 Max (0902)': 24.0,
       'Grok 4.7': 23.2, 'GPT-6 Luna': 22.2, 'Amazon Ergo': 20.5, 'GLM-5.3': 17.9, 'Mistral Large 4': 17.3, 'Qwen 3.8 27B': 15.3,
       'Beam 1.0': 12.8, 'Qwen4-35B-A3B': 11.1}
mka = {'Claude Fable 5.2': 56.56, 'Gemini 4 Neon': 56.48, 'GPT-6.3 Astra': 55.82, 'Gemini 4 Carbon': 54.34,
       'Claude Opus 5.5': 53.01, 'GPT-6.2 Astra': 52.67, 'Claude Sonnet 5.5': 51.99, 'Gemini 4 Argon': 51.26,
       'GPT-6 Astra': 50.24, 'GPT-6.1 Sol': 47.72, 'Muse Wonder': 47.49, 'Kimi K3.1 Pro': 43.86, 'GPT-6.1 Terra': 43.76,
       'Claude Haiku 5.5': 40.96, 'Grok 4.7': 40.14, 'DeepSeek V4.1 Flash 1017': 38.54, 'Qwen3.8 Max (0902)': 37.43,
       'GPT-6 Luna': 36.75, 'GLM-5.3-Flash': 36.24, 'Gemini 3.8 Flash': 35.27, 'Mistral Large 4': 35.06}
elo3d = {'GPT-6.3 Astra': 1360, 'GPT-6.2 Sol': 1281, 'Gemini 4 Neon': 1219, 'Claude Fable 5.2': 1208, 'Gemini 4 Carbon': 1174,
         'Gemini 4 Hydrogen': 1119, 'Claude Opus 5.5': 1115, 'Kimi K3.1 Pro': 1114, 'Claude Sonnet 5.5': 1110,
         'Muse Ember 1.1': 1101, 'Muse Spark 1.3': 1060, 'GLM-5.4': 1046, 'GPT-6 Luna': 1000, 'Inkling 2 Small': 999,
         'Amazon Ergo': 920, 'Grok 4.7': 905, 'Claude Haiku 5.5': 891, 'Mistral Large 4': 887, 'MiniMax-M3': 683,
         'Nemotron 3 Ultra': 498}
aa3d = {m: 100 / (1 + 10 ** ((1000 - e) / 400)) for m, e in elo3d.items()}   # win-prob vs GPT-6 Luna (anchor, Elo 1000)
chart = {'GPT-6.3 Astra': 92.3, 'GPT-6.2 Astra': 90.7, 'Claude Opus 5.5': 89.6, 'GPT-6 Astra': 88.6, 'GPT-6.2 Sol': 87.7,
         'Gemini 4 Hydrogen': 87.2, 'Gemini 4 Neon': 86.6, 'Gemini 4 Carbon': 85.5, 'Muse Spark 1.3': 84.6, 'Claude Opus 5': 84.4,
         'Gemini 3.8 Flash': 81.7, 'Claude Fable 5.2': 80.8, 'Claude Fable 5.1': 79.6, 'GPT-6 Sol': 79.4, 'Muse Ember': 79.3,
         'Claude Fable 5': 79.0, 'GPT-5.6 Sol': 78.6, 'Inkling 2 Small': 75.6, 'Qwen4-Max': 75.3, 'Qwen 3.8 Max': 75.2,
         'Gemini 3.7 Flash': 74.9, 'Grok 4.7': 74.6, 'GLM-5.4': 74.3, 'GLM-5.3-Flash': 72.7, 'GPT-5.6 Luna': 72.2,
         'GPT-6 Luna': 68.0, 'Muse Spark 1.2': 66.7, 'Kimi K3': 66.4, 'GLM-5.3': 64.2, 'Claude Sonnet 5': 64.0,
         'GPT-5.6 Terra': 58.8, 'Tencent Hy4': 56.6, 'Gemini 3.1 Pro': 54.2, 'Grok 4.6': 44.4, 'Amazon Ergo': 37.3,
         'Kimi K2.7 Code': 31.5, 'Beam 1.0': 27.3, 'Inkling': 15.0, 'Nemotron 3 Ultra': 6.8}
robo = {'Claude Fable 5.2': 64.9, 'Claude Opus 5.5': 39.4, 'Gemini 4 Argon': 34.2, 'GPT-6 Astra': 29.8,
        'Claude Fable 5.1': 27.6}
riemann = {'Gemini 4 Neon': 87.2, 'GPT-6.2 Sol': 84.0, 'Claude Fable 5.2': 83.2, 'GPT-5.6 Sol': 83.2, 'GPT-6 Astra': 81.6,
           'GPT-6.3 Astra': 80.0, 'GPT-6.2 Astra': 80.0, 'Gemini 4 Carbon': 80.0, 'Claude Opus 5.5': 80.0, 'GPT-6.1 Sol': 79.2,
           'Claude Sonnet 5.5': 76.8, 'Gemini 4 Argon': 74.4, 'Claude Fable 5.1': 71.2, 'Kimi K3.1 Pro': 60.8, 'Muse Wonder': 59.2,
           'Grok 4.7': 57.6, 'Gemini 3.8 Flash': 56.8, 'Muse Ember': 53.6, 'Muse Spark 1.3': 53.6, 'Tencent Hy4': 51.2,
           'Qwen 3.8 Max': 48.0, 'Amazon Ergo': 41.6, 'DeepSeek V4.1 Flash 1017': 38.4, 'Beam 1.0': 37.6, 'Kimi K3': 36.8,
           'GLM-5.4': 21.6, 'GLM-5.3': 20.8, 'Mistral Large 4': 20.0}
matharena = {'GPT-6.3 Astra': 97.7, 'GPT-6.2 Astra': 86.4, 'Gemini 4 Neon': 84.8, 'GPT-6.2 Sol': 83.4, 'Gemini 4 Carbon': 80.4,
             'GPT-6.1 Sol': 75.2, 'GPT-6 Astra': 74.7, 'Claude Fable 5.2': 74.1, 'GPT-6 Sol': 70.5, 'Claude Opus 5.5': 68.7,
             'Claude Fable 5.1': 67.5, 'Claude Opus 5': 57.9, 'Gemini 4 Argon': 57.3, 'GPT-5.6 Sol': 50.7, 'GPT-5.5': 49.4,
             'Kimi K3.1 Pro': 47.5, 'Muse Wonder': 45.6, 'Qwen4-Max': 44.1, 'GPT-5.4 Pro': 43.6, 'Claude Fable 5': 42.1,
             'DeepSeek V4.1 Flash 1017': 41.1, 'Kimi K3': 39.8, 'Qwen 3.8 Max': 39.7, 'Muse Spark 1.3': 38.3, 'Inkling 2 Small': 37.5,
             'Muse Spark 1.1': 36.2, 'DeepSeek V4.1 Flash': 35.1, 'Claude Opus 4.8': 33.3, 'Grok 4.7': 33.3, 'GPT-5.4': 32.6,
             'GPT-5.2': 30.2, 'Gemini 3.8 Flash': 30.0, 'Grok 4.5': 29.6, 'Gemini 3.1 Pro': 27.4, 'Muse Spark Open': 25.7,
             'DeepSeek-V4-Flash': 24.7, 'DeepSeek-V4-Pro': 24.5, 'Gemini 3.7 Flash': 24.0, 'Gemini 3.5 Flash': 23.9,
             'Mistral Large 4': 23.9, 'Kimi K2.6': 23.2, 'Claude Opus 4.6': 22.5, 'Gemini 3.6 Flash': 22.4, 'GLM-5.2': 22.1,
             'Claude Opus 4.7': 20.2, 'Gemini 3 Pro': 20.1, 'Gemini 3 Flash': 20.1, 'GLM-5.1': 19.9, 'GLM-5': 19.7, 'Kimi K2.5': 18.3,
             'GPT-5.1': 17.9, 'GPT-5': 17.7}
benchcad = {'Claude Fable 5.2': 83.5, 'GPT-6.2 Astra': 82.5, 'GPT-6.2 Sol': 73.1, 'Claude Opus 5.5': 65.3, 'GPT-6 Astra': 62.6,
            'Claude Sonnet 5.5': 60.9, 'GPT-6.1 Sol': 52.6, 'Claude Fable 5.1': 44.4, 'Claude Haiku 5.5': 22.9}

SWAP = {'FrontierCode 2.0': fc2, 'ARC-AGI-3 Standard': arc3, 'Terminal-Bench 4.1': tb41}
NEW = {'HLE-Diamond': hle, 'MKA': mka, 'AA-3D v2': aa3d, 'Chartography v1.1': chart, 'RoboDojo Sim': robo,
       'Riemann-bench': riemann, 'MathArena': matharena, 'BenchCAD 2.1': benchcad}
for k, d in list(SWAP.items()) + list(NEW.items()):
    for m in d:
        assert m in allm, (k, m)

# ---------------- scenarios
rows = lambda name, d: [(m, name, v / 100) for m, v in d.items()]
OLD = {'FrontierCode', 'WeirdML', 'ARC-AGI', 'Terminal Bench', 'OSWorld', 'FrontierMath-2025-02-28-Private',
       'FrontierMath-Tier-4-2025-07-01-Private'}
SAT = ['ARC-AGI-2', 'DTBench', 'FrontierMath-Tier-4-v2-Private', 'FrontierMath-Tiers-1-3-v2-Private', 'GPQA diamond',
       'OTIS Mock AIME 2024-2025', 'ProofBench']
NEAR = {'Mystery Game Puzzles', 'EBR-bench', 'MirrorCode', 'SimpleQA Verified', 'SimpleBench'}

O_arc = O + arc_new
S2 = [r for r in O_arc if r[1] not in OLD] + sum([rows(k, d) for k, d in SWAP.items()], [])
S4 = S2 + sum([rows(k, d) for k, d in NEW.items()], [])
S5 = [r for r in S4 if r[1] not in set(SAT)]
S6 = [r for r in S5 if r[1] not in NEAR]
S4_noSpire = [r for r in S4 if r[1] != 'SpireClimb']
SCEN = {'S2': S2, 'S4': S4, 'S5': S5, 'S6': S6, 'S4_noSpire': S4_noSpire}

# ---------------- relative-delta adjustment to Epoch's official scale
base = anchor(fit(O, lam=0.01)[0])
top = [m for m in sc if sc[m] > 163 and m in base]
bias = float(np.mean([sc[m] - base[m] for m in top]))
mae = float(np.mean([abs(sc[m] - base[m]) for m in top]))
adj = lambda E, m: (sc[m] + E[m] - base[m]) if m in sc else E[m] + bias

# tracked models (bootstrap, rank probabilities), in S4 order; the first 7 form the head-to-head grid
KEYS = [A3, F, A2, N, C, 'GPT-6 Astra', 'GPT-6.1 Sol', S2M, 'Claude Opus 5.5', 'Gemini 4 Argon', 'GPT-6.1 Terra',
        'Claude Fable 5.1', 'Gemini 4 Hydrogen', 'Claude Sonnet 5.5', 'Claude Opus 5', 'GPT-6 Sol', 'Claude Fable 5',
        'GPT-5.6 Sol', 'Muse Wonder', 'Kimi K3.1 Pro', 'Muse Ember 1.1', 'Qwen4-Max', 'Tencent Hy4', 'Claude Haiku 5.5']
LEAD = (A3, F)   # leader and runner-up in S4; the gap, replication and leave-one-out views compare these two

if __name__ == '__main__':
    print('bias', round(bias, 3), 'MAE', round(mae, 3), 'n_top', len(top))
    print({k: len({b for _, b, _ in v}) for k, v in dict(O=O, **SCEN).items()}, 'models S4', len({m for m, _, _ in S4}))
    out = {'O': {k: round(float(adj(base, k)), 3) for k in KEYS if k in base}}
    for name, SS in SCEN.items():
        E = anchor(fit(SS, lam=0.01)[0])
        out[name] = {k: round(float(adj(E, k)), 3) for k in KEYS if k in E}
    out['official'] = {k: sc.get(k) for k in KEYS}
    json.dump(out, open(OUT + 'res8.json', 'w'), indent=1)
    names = ['O'] + list(SCEN)
    print(f"{'model':20s} {'Epoch':>7s}" + ''.join(f"{n:>11s}" for n in names))
    for k in sorted(KEYS, key=lambda k: -out['S4'].get(k, 0)):
        print(f"{k:20s} {str(sc.get(k, '-')):>7s}" + ''.join(f"{out[n].get(k, float('nan')):11.2f}" for n in names))
    from collections import Counter
    cnt = Counter(m for m, _, _ in S4)
    print('rows in S4:', {k: cnt[k] for k in KEYS[:8]})
