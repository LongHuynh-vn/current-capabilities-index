"""Export every hand-collected benchmark table to data/external/*.csv and write the final result tables.

Run from inside code/:  python3 export_tables.py
"""
import sys, os, csv, json, glob
sys.path.insert(0, '.')
from paths import ROOT, OUT
import numpy as np
from fit import fit, anchor
import run6 as R6
import run7 as R7

R4 = R6.R4
A, F, C, S = R6.A, R6.F, R6.C, R6.S
EXT = os.path.join(ROOT, 'data', 'external'); os.makedirs(EXT, exist_ok=True)
FIN = os.path.join(ROOT, 'results', 'final'); os.makedirs(FIN, exist_ok=True)

# (benchmark name used in the fit, dict of model -> score in %, source label, accessed)
TABLES = [
    ('FrontierCode 2.0', R4.fc2, 'Cognition FrontierCode leaderboard (pre-rescore scale); GPT-6.2 Astra/Sol from OpenAI GPT-6.2 launch page chart (max effort)', '2026-11-11 / 2026-11-17'),
    ('ARC-AGI-3 Standard', R4.arc3, 'ARC Prize leaderboard (Leaderboard Breakdown); GPT-6.2 added after launch', '2026-11-11 / 2026-11-17'),
    ('Terminal-Bench 4.1', R6.tb41, 'tbench.ai leaderboard (TB 4.1 table)', '2026-11-18'),
    ('HLE-Diamond', R4.hle, 'Artificial Analysis evaluation pages (hleDiamond) + AA GPT-6.2 launch post', '2026-11-11 / 2026-11-17'),
    ('MKA', R4.NEW['MKA'], 'Artificial Analysis MKA page (mkaClimbWsr)', '2026-11-11 (re-checked 2026-11-18: no GPT-6.2 yet)'),
    ('AA-3D (Elo)', R4.elo, 'Artificial Analysis 3D arena (aa3dElo); converted to win-prob vs GPT-6 Luna (Elo 1000)', '2026-11-11 / 2026-11-17'),
    ('Chartography', R4.NEW['Chartography'], 'Surge AI Chartography leaderboard; Fable 5.2 & Carbon from Anthropic Fable 5.2 launch table (no tools)', '2026-11-11 (re-checked 2026-11-18)'),
    ('RoboDojo Sim', R4.NEW['RoboDojo Sim'], 'Anthropic Claude Fable 5.2 launch page (RoboDojo Sim, run internally on one harness)', '2026-11-11'),
    ('Riemann-bench', R4.NEW['Riemann-bench'], 'Surge AI Riemann-bench v1.1 leaderboard', '2026-11-11 (re-checked 2026-11-18)'),
    ('MathArena', R6.matharena, 'MathArena models page, expected performance (best variant per model)', '2026-11-18'),
    ('BenchCAD 2.1', R4.benchcad, 'OpenAI GPT-6.2 launch page chart "BenchCAD 2.1 Core" (max); Sonnet 5.5 / Fable 5.1 / Haiku 5.5 from Claude Fable 5.2 system card sec. 8.13.2 (with tools)', '2026-11-17'),
    ('Vals Code Migration v1.1 (tested, not in S4)', R7.vals['Vals Code Migration v1.1'], 'Vals Index v2.2 accuracy-by-benchmark table', '2026-11-18'),
    ('Vals Index v2.2 (tested, not in S4)', R7.vals['Vals Index'], 'vals.ai/benchmarks/vals_index', '2026-11-18'),
    ('Vals RSI Index (tested, not in S4)', R7.rsi, 'vals.ai/benchmarks/rsi_index (x100); Fable 5 row dropped (Opus 4.8 substitution)', '2026-11-18'),
]

def slug(s):
    return ''.join(ch if ch.isalnum() else '_' for ch in s).strip('_').lower()

with open(os.path.join(EXT, 'INDEX.csv'), 'w', newline='') as fi:
    wi = csv.writer(fi); wi.writerow(['file', 'benchmark', 'n_models', 'source', 'accessed'])
    for name, d, src, acc in TABLES:
        fn = slug(name) + '.csv'
        with open(os.path.join(EXT, fn), 'w', newline='') as f:
            w = csv.writer(f); w.writerow(['model_epoch_name', 'score_percent'] + (['win_prob_vs_gpt6_luna_percent'] if 'Elo' in name else []))
            for m, v in sorted(d.items(), key=lambda kv: -kv[1]):
                if 'Elo' in name:
                    w.writerow([m, v, round(100 / (1 + 10 ** ((1000 - v) / 400)), 3)])
                else:
                    w.writerow([m, v])
        wi.writerow([fn, name, len(d), src, acc])
    # Vals Index v2.2 all components
    fn = 'vals_index_v2_2_components.csv'
    with open(os.path.join(EXT, fn), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['model_epoch_name'] + R7.COLS)
        ms = list(R7.vals['Vals Index'])
        for m in ms:
            w.writerow([m] + [R7.vals[c].get(m) for c in R7.COLS])
    wi.writerow([fn, 'Vals Index v2.2 (all 8 components + index)', len(ms), 'vals.ai/benchmarks/vals_index', '2026-11-18'])
    # Official GPT-6.2 Astra rows and ARC rows added in E0
    fn = 'gpt62_astra_official_epoch_rows.csv'
    with open(os.path.join(EXT, fn), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['model', 'benchmark', 'performance'])
        for r in R6.R5.off: w.writerow(r)
    wi.writerow([fn, 'Epoch official rows for GPT-6.2 Astra (11 Epoch-run benches)', 1, 'epoch.ai/data/eci_benchmarks.csv', '2026-11-18'])
    fn = 'gpt62_arc_agi_1_2_rows.csv'
    with open(os.path.join(EXT, fn), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['model', 'benchmark', 'performance'])
        for r in R4.arc_new: w.writerow(r)
    wi.writerow([fn, 'ARC-AGI-1/-2 rows for GPT-6.2 Astra/Sol (ARC-AGI-1 is dropped in S2+)', 2, 'ARC Prize leaderboard', '2026-11-17'])

# ---------- final tables ----------
models_all = sorted({m for m, _, _ in R6.S4})
fits = {}
for name in ['S2', 'S4', 'S5', 'S4_noSpire']:
    fits[name] = anchor(fit(R6.SCEN[name], lam=0.01)[0])
rows = []
for m in models_all:
    rows.append([m, R6.sc.get(m)] + [(round(R6.adj(fits[n], m), 2) if m in fits[n] else '') for n in ['S2', 'S4', 'S5', 'S4_noSpire']])
rows.sort(key=lambda r: -(r[3] if r[3] != '' else -1e9))
with open(os.path.join(FIN, 'leaderboard_all_models.csv'), 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['rank_S4', 'model', 'epoch_official_eci_2026-11-18', 'S2', 'S4_headline', 'S5_drop_saturated', 'S4_minus_SpireClimb'])
    for i, r in enumerate(rows, 1): w.writerow([i] + r)

# bootstrap summaries from the archived runs (results/original/boot6_*.json)
for scen in ['S4', 'S5']:
    As, keys = [], None
    for fjs in sorted(glob.glob(os.path.join(ROOT, 'results', 'original', f'boot6_{scen}_*.json'))):
        d = json.load(open(fjs)); keys = d['keys']; As += d['A']
    Arr = np.array(As, dtype=float)
    B = np.nan_to_num(Arr, nan=-1e9); Rk = (-B).argsort(1).argsort(1) + 1
    with open(os.path.join(FIN, f'bootstrap_{scen}_summary.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['model', 'n_resamples', 'median', 'p05', 'p95', 'P_rank1', 'P_rank2', 'P_rank3', 'P_rank4'])
        for j, k in enumerate(keys):
            a = Arr[:, j]; a = a[~np.isnan(a)]
            pr = [round(float(np.mean(Rk[:, j] == r)), 3) for r in (1, 2, 3, 4)]
            w.writerow([k, len(a), round(float(np.median(a)), 2), round(float(np.percentile(a, 5)), 2), round(float(np.percentile(a, 95)), 2)] + pr)
print('exported', len(TABLES) + 3, 'external tables;', len(rows), 'models in leaderboard')
