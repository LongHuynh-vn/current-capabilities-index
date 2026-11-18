"""Our ECI variant, refreshed 2026-11-18.
- Epoch data: eci_bench (2026-11-17 snapshot) + official GPT-6.2 Astra rows (11 Epoch-run benches).
- Official Epoch scores refreshed (top ~100 from eci_scores.csv 2026-11-18).
- MathArena refreshed (adds Fable 5.2, Carbon; re-estimated values), TB 4.1 refreshed.
"""
import sys, csv, json
sys.path.insert(0, '.'); from paths import EP1, EP2, EP3, OUT
import numpy as np
from fit import fit, anchor
import run4 as R4
import run5 as R5

A, F, C, S = R4.A, R4.F, R4.C, R4.S
O = R5.O
allm = {m for m, _, _ in O}

# ---- official scores (new for top ~100, old file for the rest)
sc = {r['Model']: float(r['eci']) for r in csv.DictReader(open(EP2+'eci_scores.csv')) if r['eci']}
for item in open(EP3+'scores_raw.txt').read().strip().split(';'):
    m, v = item.split('|')[:2]
    sc[m] = float(v)

# ---- refreshed benchmark dicts
matharena = {'GPT-6.1 Sol': 80.6, 'GPT-6 Astra': 78.0, 'GPT-6 Sol': 75.9, 'Claude Opus 5.5': 75.3, 'Claude Fable 5.1': 73.6,
             'Claude Opus 5': 63.6, 'Gemini 4 Argon': 62.1, 'GPT-5.6 Sol': 56.0, 'Kimi K3.1 Pro': 54.3, 'GPT-5.5': 54.5,
             'Muse Wonder': 51.3, 'Qwen 3.8 Max': 47.1, 'GPT-5.4 Pro': 47.4, 'DeepSeek V4.1 Flash 1017': 46.7, 'Claude Fable 5': 46.2,
             'Kimi K3': 42.9, 'DeepSeek V4.1 Flash': 39.3, 'Muse Spark 1.1': 39.1, 'Muse Spark 1.3': 36.7, 'Claude Opus 4.8': 35.3,
             'Grok 4.7': 35.0, 'GPT-5.4': 34.2, 'GPT-5.2': 31.2, 'Gemini 3.8 Flash': 31.0, 'Grok 4.5': 30.8, 'Gemini 3.1 Pro': 28.1,
             'Muse Spark Open': 25.6, 'DeepSeek-V4-Flash': 24.7, 'DeepSeek-V4-Pro': 24.5, 'Gemini 3.5 Flash': 23.8,
             'Gemini 3.7 Flash': 23.9, 'Kimi K2.6': 23.0, 'Mistral Large 4': 21.1, 'Claude Opus 4.6': 22.2, 'Gemini 3.6 Flash': 22.0,
             'GLM-5.2': 21.7, 'Claude Opus 4.7': 19.5, 'Gemini 3 Pro': 19.5, 'GLM-5.1': 19.3, 'GLM-5': 19.0, 'Kimi K2.5': 17.5,
             'GPT-5.1': 17.0, 'GPT-5': 16.9, F: 82.8, C: 85.4}
tb41 = dict(R4.tb41)
tb41.update({'GLM-5.3-Flash': 37.0, 'MiniMax-M3': 7.6, 'DeepSeek V4 Pro 0813': 6.7, 'Beam 1.0': 6.4, 'Gemini 3.1 Pro': 2.7,
             'GPT-5.4 Mini': 1.8, 'Inkling-Small': 0.9, 'Inkling': 0.0})
NEW = dict(R4.NEW)
NEW['MathArena'] = matharena
for k, d in list(NEW.items()) + [('TB4.1', tb41)]:
    for m in d:
        assert m in allm or m == S, (k, m)

rows = R4.rows
O_arc = O + R4.arc_new
S2 = [r for r in O_arc if r[1] not in R4.OLD] + rows('FrontierCode 2.0', R4.fc2) + rows('ARC-AGI-3 Standard', R4.arc3) + \
     rows('Terminal-Bench 4.1', tb41)
S4 = S2 + sum([rows(k, d) for k, d in NEW.items()], [])
S5 = [r for r in S4 if r[1] not in set(R4.SAT)]
S4_noSpire = [r for r in S4 if r[1] != 'SpireClimb']

base = anchor(fit(O, lam=0.01)[0])
top = [m for m in sc if sc[m] > 163 and m in base]
bias = float(np.mean([sc[m] - base[m] for m in top]))
mae = float(np.mean([abs(sc[m] - base[m]) for m in top]))
adj = lambda E, m: (sc[m] + E[m] - base[m]) if m in sc else E[m] + bias

KEYS = [A, F, C, S, 'GPT-6 Astra', 'Claude Opus 5.5', 'GPT-6.1 Sol', 'GPT-6.1 Terra', 'Claude Fable 5.1', 'Claude Sonnet 5.5',
        'Gemini 4 Argon', 'Claude Opus 5', 'Claude Fable 5', 'GPT-6 Sol', 'GPT-5.6 Sol', 'Muse Wonder', 'Kimi K3.1 Pro',
        'Claude Haiku 5.5']
SCEN = {'S2': S2, 'S4': S4, 'S5': S5, 'S4_noSpire': S4_noSpire}

if __name__ == '__main__':
    print('bias', round(bias, 3), 'MAE', round(mae, 3), 'n_top', len(top))
    print('nbench S4', len({b for _, b, _ in S4}))
    out = {}
    for name, SS in SCEN.items():
        E = anchor(fit(SS, lam=0.01)[0])
        v = {k: adj(E, k) for k in KEYS if k in E}
        out[name] = v
    out['official'] = {k: sc.get(k) for k in KEYS}
    json.dump(out, open(OUT+'res6.json', 'w'), indent=1)
    hdr = f"{'model':20s} {'Epoch':>7s}" + ''.join(f"{n:>11s}" for n in SCEN)
    print(hdr)
    for k in sorted(KEYS, key=lambda k: -out['S4'].get(k, 0)):
        print(f"{k:20s} {str(sc.get(k,'-')):>7s}" + ''.join(f"{out[n].get(k, float('nan')):11.2f}" for n in SCEN))
    # per-model benchmark counts in S4
    from collections import Counter
    cnt = Counter(m for m, _, _ in S4)
    print({k: cnt[k] for k in [A, F, C, S, 'GPT-6 Astra', 'Claude Opus 5.5']})
