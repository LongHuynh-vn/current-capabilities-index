"""Export the hand-collected benchmark tables of the current snapshot (run8.py, 2026-12-17) to data/external/*.csv
and write the final result tables to results/final/.

The 2026-11-18 tables (run6.py, plus the Vals tests of run7.py) are frozen in data/external/2026-11-18/.

Run from inside code/:  python3 export_tables.py
"""
import sys, os, csv, json, glob
sys.path.insert(0, '.')
from paths import ROOT
import numpy as np
from fit import fit, anchor
import run8 as R

EXT = os.path.join(ROOT, 'data', 'external'); os.makedirs(EXT, exist_ok=True)
FIN = os.path.join(ROOT, 'results', 'final'); os.makedirs(FIN, exist_ok=True)
ACC = '2026-12-17'

# (benchmark name used in the fit, dict of model -> score in %, source label, accessed)
TABLES = [
    ('FrontierCode 2.0', R.fc2, 'Cognition FrontierCode leaderboard, rescored scale (best effort per model)', ACC),
    ('ARC-AGI-3 Standard', R.arc3, 'ARC Prize leaderboard (ARC-AGI-3 Standard column)', ACC),
    ('Terminal-Bench 4.1', R.tb41, 'tbench.ai leaderboard (TB 4.1, best effort per model)', ACC),
    ('HLE-Diamond', R.hle, 'Artificial Analysis HLE-Diamond page (best variant); models no longer on the page keep their 2026-11-11/17 values', '2026-11-11 / 2026-11-17 / ' + ACC),
    ('MKA', R.mka, 'Artificial Analysis MKA page (mkaClimbWsr, best variant)', '2026-11-11 / ' + ACC),
    ('AA-3D v2 (Elo)', R.elo3d, 'Artificial Analysis AA-3D v2.0 leaderboard; converted to win-prob vs GPT-6 Luna (Elo 1000)', ACC),
    ('Chartography v1.1', R.chart, 'Surge AI Chartography v1.1 leaderboard', ACC),
    ('RoboDojo Sim', R.robo, 'Anthropic Claude Fable 5.2 launch page (RoboDojo Sim, run internally on one harness)', '2026-11-11'),
    ('Riemann-bench', R.riemann, 'Surge AI Riemann-bench leaderboard', ACC),
    ('MathArena', R.matharena, 'MathArena models page, expected performance (best variant per model, >= 17%)', ACC),
    ('BenchCAD 2.1', R.benchcad, 'OpenAI GPT-6.2 launch page chart "BenchCAD 2.1 Core" (max); Sonnet 5.5 / Fable 5.1 / Haiku 5.5 from Claude Fable 5.2 system card sec. 8.13.2 (with tools)', '2026-11-17'),
]


def slug(s):
    return ''.join(ch if ch.isalnum() else '_' for ch in s).strip('_').lower()


with open(os.path.join(EXT, 'INDEX.csv'), 'w', newline='') as fi:
    wi = csv.writer(fi); wi.writerow(['file', 'benchmark', 'n_models', 'source', 'accessed'])
    for name, d, src, acc in TABLES:
        fn = slug(name) + '.csv'
        elo = 'Elo' in name
        with open(os.path.join(EXT, fn), 'w', newline='') as f:
            w = csv.writer(f); w.writerow(['model_epoch_name', 'score_percent'] + (['win_prob_vs_gpt6_luna_percent'] if elo else []))
            for m, v in sorted(d.items(), key=lambda kv: -kv[1]):
                w.writerow([m, v, round(100 / (1 + 10 ** ((1000 - v) / 400)), 3)] if elo else [m, v])
        wi.writerow([fn, name, len(d), src, acc])
    fn = 'gpt63_arc_agi_rows.csv'
    with open(os.path.join(EXT, fn), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['model', 'benchmark', 'performance'])
        for r in R.arc_new: w.writerow(r)
    wi.writerow([fn, 'ARC-AGI-1/-2 rows for GPT-6.3 Astra (not yet in Epoch; ARC-AGI-1 is dropped in S2+)', 1, 'ARC Prize leaderboard', ACC])

# ---------- final tables ----------
SC = ['S2', 'S4', 'S5', 'S6', 'S4_noSpire']
models_all = sorted({m for m, _, _ in R.S4})
fits = {n: anchor(fit(R.SCEN[n], lam=0.01)[0]) for n in SC}
rows = []
for m in models_all:
    rows.append([m, R.sc.get(m)] + [(round(R.adj(fits[n], m), 2) if m in fits[n] else '') for n in SC])
rows.sort(key=lambda r: -(r[3] if r[3] != '' else -1e9))
with open(os.path.join(FIN, 'leaderboard_all_models.csv'), 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['rank_S4', 'model', 'epoch_official_eci_' + ACC, 'S2', 'S4_headline', 'S5_drop_saturated', 'S6_drop_near_saturated',
                'S4_minus_SpireClimb'])
    for i, r in enumerate(rows, 1): w.writerow([i] + r)

# bootstrap summaries from the archived runs (results/original/boot8_*.json)
for scen in ['S4', 'S5']:
    As, keys = [], None
    for fjs in sorted(glob.glob(os.path.join(ROOT, 'results', 'original', f'boot8_{scen}_*.json'))):
        d = json.load(open(fjs)); keys = d['keys']; As += d['A']
    Arr = np.array(As, dtype=float)
    B = np.nan_to_num(Arr, nan=-1e9); Rk = (-B).argsort(1).argsort(1) + 1
    with open(os.path.join(FIN, f'bootstrap_{scen}_summary.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['model', 'n_resamples', 'median', 'p05', 'p95', 'P_rank1', 'P_rank2', 'P_rank3', 'P_rank4'])
        for j, k in enumerate(keys):
            a = Arr[:, j]; a = a[~np.isnan(a)]
            pr = [round(float(np.mean(Rk[:, j] == r)), 3) for r in (1, 2, 3, 4)]
            w.writerow([k, len(a), round(float(np.median(a)), 2), round(float(np.percentile(a, 5)), 2), round(float(np.percentile(a, 95)), 2)] + pr)
print('exported', len(TABLES) + 1, 'external tables;', len(rows), 'models in leaderboard')
