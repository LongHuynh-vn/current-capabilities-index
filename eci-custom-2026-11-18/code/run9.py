"""Current Capabilities Index (CCI), refresh of 2026-12-22. HEADLINE (supersedes run8.py).

What changed against the 2026-12-17 run (run8.py):
- Epoch snapshot 2026-12-22 (data/epoch_2026-12-22): 17 new models (GPT-Ada, Mistral 5 Flash / Nano Preview, Muse Glimmer 1.5, ...),
  GPT-6.3 Astra's SpireClimb, SimpleBench and ARC-AGI rows, and Epoch's refit. Epoch also rescaled every ARC-AGI-1/-2 score by 1/0.985.
- Three PROVISIONAL models that Epoch has not scored yet: Claude Opus 5.6, Claude Sonnet 5.6 (2026-12-21), Gemini Helium (2026-12-18).
  They have no official ECI, so their CCI is the raw fit plus the mean frontier offset (`bias`), as was done for GPT-6.2 on 2026-11-17.
  Their rows on Epoch's own benchmarks come from
    * Epoch's published raw runs (benchmark_data.zip, data/epoch_2026-12-22/raw/), mapped to ECI performance (see EPOCH_RAW below);
    * the public boards Epoch itself reads: ARC Prize, Artificial Analysis CritPt v2, FrontierSWE.
- External tables re-read on 2026-12-22 (raw pages in captures/2026-12-22_pages/):
    FrontierCode 2.0, ARC-AGI-3, Terminal-Bench 4.1, HLE-Diamond, MKA, Chartography v1.1, Riemann-bench: new models added, old values unchanged
    MathArena          full refresh (MathArena re-estimates its IRT model as models are added)
    RoboDojo Sim, BenchCAD 2.1   + rows of Anthropic's Opus 5.6 / Sonnet 5.6 launch table (repeated models have identical values)
    AA-3D v2           unchanged (no new models on the board)
  Terminal-Bench 4.1 for Opus 5.6 / Sonnet 5.6 is left out: only Anthropic's launch table has it, and that table disagrees with
  tbench.ai on models both list (Opus 5.5 69.2 vs 65.8), so mixing them would not be like for like.

Run from inside code/:  python3 run9.py
"""
import sys, csv, json
sys.path.insert(0, '.'); from paths import EP5, OUT
import numpy as np
from fit import load, fit, anchor
import run8 as P   # 2026-12-17 tables; only the differences are written out below

ADA, A3, F, A2, N, C = 'GPT-Ada', 'GPT-6.3 Astra', 'Claude Fable 5.2', 'GPT-6.2 Astra', 'Gemini 4 Neon', 'Gemini 4 Carbon'
O56, S56, HE = 'Claude Opus 5.6', 'Claude Sonnet 5.6', 'Gemini Helium'

# ---------------- Epoch data (official benchmark rows and scores)
O = load(EP5 + 'eci_bench.csv')
SCORES = list(csv.DictReader(open(EP5 + 'eci_scores.csv')))
sc = {r['Model']: float(r['eci']) for r in SCORES if r['eci']}

# ---------------- provisional models (not in Epoch's ECI yet)
_us = dict(country='United States of America', access='Closed weights', detail='API access')
PROV = {O56: dict(org='Anthropic', date='2026-12-21', **_us), S56: dict(org='Anthropic', date='2026-12-21', **_us),
        HE: dict(org='Google DeepMind', date='2026-12-18', **_us)}
assert not set(PROV) & set(sc), 'Epoch now scores a provisional model: drop it from PROV'
allm = {m for m, _, _ in O} | set(PROV)

# Epoch raw score -> ECI performance: per-benchmark linear map fitted on models that have both (raw >= 0.5), as in run4.py
EPOCH_RAW = {'Chess Puzzles': 'chess_puzzles', 'OTIS Mock AIME 2024-2025': 'otis_mock_aime_2024_2025',
             'Mystery Game Puzzles': 'mystery_game_puzzles', 'SimpleQA Verified': 'simpleqa_verified',
             'Furniture Assembly': 'furniture_assembly'}
RAW_VERSION = {O56: 'claude-opus-5-6_max', S56: 'claude-sonnet-5-6_max'}
prov_rows, maps = [], {}
_eci_rows = list(csv.DictReader(open(EP5 + 'eci_bench.csv')))
for b, f in EPOCH_RAW.items():
    raw = {r['Model version']: float(r['mean_score']) for r in csv.DictReader(open(EP5 + 'raw/' + f + '.csv')) if r['mean_score']}
    xy = [(raw[r['model_version']], float(r['performance'])) for r in _eci_rows
          if r['benchmark'] == b and raw.get(r['model_version'], 0) >= 0.5 and float(r['performance']) < 0.999]
    xs, ys = np.array(xy).T
    k, c = np.polyfit(xs, ys, 1)
    maps[b] = dict(k=round(float(k), 4), c=round(float(c), 4), n=len(xy), max_resid=round(float(np.max(np.abs(ys - k * xs - c))), 4))
    prov_rows += [(m, b, float(np.clip(k * raw[v] + c, 0, 1))) for m, v in RAW_VERSION.items()]
ARC_SCALE = 0.985   # Epoch divides ARC Prize scores by this since 2026-12-22 (0.985 -> 1.0 on every row)
prov_rows += [(O56, 'ARC-AGI', 0.985 / ARC_SCALE), (O56, 'ARC-AGI-2', 0.954 / ARC_SCALE),       # ARC Prize leaderboard
              (S56, 'ARC-AGI', 0.975 / ARC_SCALE), (S56, 'ARC-AGI-2', 0.921 / ARC_SCALE),
              (O56, 'CritPt v2', 0.8314), (S56, 'CritPt v2', 0.8057), (HE, 'CritPt v2', 0.7886),  # Artificial Analysis (Epoch's source)
              (HE, 'FrontierSWE', 0.552)]                                                        # frontierswe.com, mean@5

# ---------------- external tables (score in %, keyed by Epoch model name). Accessed 2026-12-22.
M5F, M5N = 'Mistral 5 Flash Preview', 'Mistral 5 Nano Preview'
fc2 = {**P.fc2, O56: 57.6, S56: 52.1, HE: 37.0}
arc3 = {**P.arc3, O56: 86.6, S56: 70.7}
tb41 = {**P.tb41, HE: 60.6}
hle = {**P.hle, O56: 75.9, S56: 65.7, HE: 64.7, M5F: 32.7, 'Muse Glimmer 1.5': 24.7}
mka = {**P.mka, O56: 57.50, HE: 53.81, S56: 53.52}
elo3d, aa3d = P.elo3d, P.aa3d
chart = {**P.chart, HE: 85.7}
robo = {**P.robo, O56: 82.2, A3: 75.5, S56: 59.6, 'GPT-6.2 Sol': 53.2, N: 44.2, 'Claude Sonnet 5.5': 37.6}
riemann = {**P.riemann, HE: 78.7, 'Gemini 4 Hydrogen': 76.0}
benchcad = {**P.benchcad, O56: 91.4, S56: 82.0}
matharena = {'GPT-6.3 Astra': 97.7, 'GPT-6.2 Astra': 86.4, 'Gemini 4 Neon': 84.8, 'GPT-6.2 Sol': 83.4, 'Gemini 4 Carbon': 80.1,
             'GPT-6.1 Sol': 75.1, 'GPT-6 Astra': 74.7, 'Claude Fable 5.2': 74.3, 'GPT-6 Sol': 70.5, 'Claude Opus 5.5': 68.8,
             'Claude Fable 5.1': 67.5, 'Gemini 4 Argon': 57.6, 'Claude Opus 5': 57.2, M5F: 51.5, 'GPT-5.6 Sol': 50.3,
             'GPT-5.5': 49.1, 'Kimi K3.1 Pro': 47.5, M5N: 46.6, 'Muse Wonder': 45.2, 'Qwen4-Max': 43.9, 'GPT-5.4 Pro': 43.7,
             'Claude Fable 5': 42.1, 'DeepSeek V4.1 Flash 1017': 40.9, 'Kimi K3': 39.8, 'Qwen 3.8 Max': 39.8, 'Muse Spark 1.3': 38.3,
             'Inkling 2 Small': 37.3, 'Muse Spark 1.1': 36.2, 'DeepSeek V4.1 Flash': 35.0, 'Claude Opus 4.8': 33.4, 'Grok 4.7': 33.1,
             'GPT-5.4': 32.6, 'GPT-5.2': 30.1, 'Gemini 3.8 Flash': 30.0, 'Grok 4.5': 29.6, 'Gemini 3.1 Pro': 27.4,
             'Muse Spark Open': 25.4, 'DeepSeek-V4-Flash': 24.6, 'DeepSeek-V4-Pro': 24.4, 'Gemini 3.7 Flash': 23.9,
             'Gemini 3.5 Flash': 23.8, 'Mistral Large 4': 23.5, 'Kimi K2.6': 23.1, 'Claude Opus 4.6': 22.4, 'Gemini 3.6 Flash': 22.2,
             'GLM-5.2': 21.9, 'Claude Opus 4.7': 19.9, 'Gemini 3 Pro': 19.9, 'Gemini 3 Flash': 19.9, 'GLM-5.1': 19.7, 'GLM-5': 19.5,
             'Kimi K2.5': 18.1, 'GPT-5.1': 17.6, 'GPT-5': 17.5}

SWAP = {'FrontierCode 2.0': fc2, 'ARC-AGI-3 Standard': arc3, 'Terminal-Bench 4.1': tb41}
NEW = {'HLE-Diamond': hle, 'MKA': mka, 'AA-3D v2': aa3d, 'Chartography v1.1': chart, 'RoboDojo Sim': robo,
       'Riemann-bench': riemann, 'MathArena': matharena, 'BenchCAD 2.1': benchcad}
for k, d in list(SWAP.items()) + list(NEW.items()):
    for m in d:
        assert m in allm, (k, m)

# ---------------- scenarios
rows = lambda name, d: [(m, name, v / 100) for m, v in d.items()]
OLD, SAT, NEAR = P.OLD, P.SAT, P.NEAR

O_prov = O + prov_rows
S2 = [r for r in O_prov if r[1] not in OLD] + sum([rows(k, d) for k, d in SWAP.items()], [])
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
KEYS = [ADA, O56, A3, F, S56, A2, N, C, 'GPT-6.2 Sol', 'GPT-6 Astra', 'Claude Opus 5.5', 'GPT-6.1 Sol', HE, 'GPT-6.1 Terra',
        'Gemini 4 Argon', 'Claude Fable 5.1', 'Claude Sonnet 5.5', 'Gemini 4 Hydrogen', 'Claude Opus 5', 'GPT-6 Sol', 'Claude Fable 5',
        'GPT-5.6 Sol', 'Muse Wonder', 'Kimi K3.1 Pro', 'Muse Ember 1.1', 'Qwen4-Max', 'Tencent Hy4', 'Claude Haiku 5.5']
# Models that are not public (Epoch: "Limited access"). They stay in the fit, where they move other models by less than 0.1,
# but the headline ranking counts public models only and the site hides them by default.
LIMITED = {r['Model'] for r in SCORES if r['eci'] and r['Model accessibility'] == 'Limited access'}
LEAD = (A3, F)   # gap, replication and leave-one-out views: the top two public models that Epoch itself scores (Opus 5.6 is provisional)
assert not LIMITED & set(LEAD)

if __name__ == '__main__':
    print('bias', round(bias, 3), 'MAE', round(mae, 3), 'n_top', len(top))
    print('raw maps', json.dumps(maps))
    print('provisional rows', [(m, b, round(v, 4)) for m, b, v in prov_rows])
    print({k: len({b for _, b, _ in v}) for k, v in dict(O=O, **SCEN).items()}, 'models S4', len({m for m, _, _ in S4}), 'rows S4', len(S4))
    out = {'O': {k: round(float(adj(base, k)), 3) for k in KEYS if k in base}}
    Ep = anchor(fit(O_prov, lam=0.01)[0])
    out['O_est'] = {k: round(float(adj(Ep, k)), 3) for k in PROV}   # what Epoch's own set would give the provisional models today
    print('Epoch-set estimate for provisional models', out['O_est'])
    for name, SS in SCEN.items():
        E = anchor(fit(SS, lam=0.01)[0])
        out[name] = {k: round(float(adj(E, k)), 3) for k in KEYS if k in E}
    out['official'] = {k: sc.get(k) for k in KEYS}
    json.dump(out, open(OUT + 'res9.json', 'w'), indent=1)
    names = ['O'] + list(SCEN)
    print(f"{'model':20s} {'Epoch':>7s}" + ''.join(f"{n:>11s}" for n in names))
    for k in sorted(KEYS, key=lambda k: -out['S4'].get(k, 0)):
        print(f"{k:20s} {str(sc.get(k, '-')):>7s}" + ''.join(f"{out[n].get(k, float('nan')):11.2f}" for n in names))
    from collections import Counter
    cnt, cntO = Counter(m for m, _, _ in S4), Counter(m for m, _, _ in O_prov)
    print('rows in Epoch set / S4:', {k: (cntO[k], cnt[k]) for k in KEYS[:13]})
