"""Test adding Vals AI data (Vals Index v2.2 + components, Vals RSI Index), 2026-11-18 snapshot."""
import sys, json
sys.path.insert(0, '.'); from paths import EP1, EP2, EP3, OUT
import numpy as np
from fit import fit, anchor
import run6 as R

A, F, C, S = R.A, R.F, R.C, R.S
NAME = {'Wonder': 'Muse Wonder', 'GLM 5.3': 'GLM-5.3', 'Qwen 3.8 Max 0902': 'Qwen3.8 Max (0902)', 'GLM 5.3 Flash': 'GLM-5.3-Flash',
        'Inkling Small': 'Inkling-Small'}
raw = """Claude Fable 5.2|69.5|77.4|65.2|93.8|85.8|46.2|5.0|32.1|71.3
Claude Sonnet 5.5|67.3|75.9|64.1|92.4|87.4|48.1|10.4|42.0|70.9
Gemini 4 Carbon|67.2|76.5|63.1|89.1|80.1|55.8|17.5|51.8|70.5
Claude Opus 5.5|67.8|75.8|65.2|90.3|80.5|50.5|9.2|44.5|70.1
Gemini 4 Argon|67.7|74.8|57.6|91.9|74.4|54.8|27.1|49.2|69.4
GPT-6.2 Astra|60.7|76.0|63.1|89.9|83.6|42.8|16.3|21.8|67.7
GPT-6.2 Sol|58.9|74.3|60.6|87.6|85.3|37.0|12.1|24.8|66.1
GPT-6 Astra|60.4|72.7|59.6|89.6|78.0|39.4|7.1|20.7|65.0
Wonder|65.5|72.5|49.5|83.1|69.8|50.5|23.8|36.3|64.9
GPT-6.1 Sol|61.8|71.1|55.1|88.9|75.1|38.5|6.3|21.8|63.9
Kimi K3.1 Pro|61.5|70.0|63.6|84.9|59.7|37.5|11.7|24.9|62.5
DeepSeek V4.1 Flash 1017|62.9|69.2|31.8|87.7|68.5|45.2|14.2|44.4|61.3
GPT-6.1 Terra|56.0|73.3|49.5|84.0|72.2|26.0|1.7|17.1|60.5
GLM 5.3|65.0|69.1|38.9|78.1|54.1|49.0|14.6|43.3|59.8
Qwen 3.8 Max 0902|58.8|72.0|38.9|77.1|54.5|46.2|15.4|49.7|59.0
Claude Haiku 5.5|65.4|65.5|36.4|90.4|50.2|43.8|4.2|31.9|58.7
Grok 4.7|60.6|71.5|28.8|86.2|51.8|47.1|18.3|35.8|58.6
Mistral Large 4|61.7|68.7|26.3|81.6|51.3|35.6|15.8|30.7|56.5
Gemini 3.8 Flash|65.8|72.9|19.7|78.7|38.2|38.9|12.1|32.1|56.0
DeepSeek V4 Pro 0813|57.1|65.1|14.1|82.3|52.0|40.9|10.8|26.8|53.0
Kimi K3|60.0|71.3|17.2|85.0|22.7|46.2|12.9|33.4|53.0
GPT-6 Luna|56.8|70.0|13.6|81.6|45.5|30.3|4.2|19.9|52.3
GLM 5.3 Flash|60.6|66.3|37.4|30.8|50.6|45.2|10.4|31.6|50.9
Muse Spark Open|60.7|62.0|6.6|76.2|25.1|38.5|25.0|26.3|48.6
Beam 1.0|51.8|64.7|4.0|66.4|22.6|28.8|4.6|8.8|43.4
Inkling|49.9|41.0|0.5|19.2|8.6|28.4|3.8|15.3|29.0
Inkling Small|44.8|40.8|0.0|19.1|10.4|25.5|2.9|15.4|27.6"""
COLS = ['Vals Finance Agent v2.1', 'Vals EMB v1.1', 'Vals TB4.0', 'Vals Vibe Code v1.1', 'Vals Code Migration v1.1',
        'Vals Legal Research', 'Vals HLAB 1.1', 'Vals Tax Agent', 'Vals Index']
vals = {c: {} for c in COLS}
for line in raw.splitlines():
    p = line.split('|')
    m = NAME.get(p[0], p[0])
    for c, v in zip(COLS, p[1:]):
        vals[c][m] = float(v)
# Vals RSI Index (mean of 4 reference-anchored task scores, 0..1). Fable 5 dropped (Opus 4.8 substitution after refusals).
rsi = {F: 38, 'Claude Opus 5.5': 37, 'Claude Fable 5.1': 36, 'Claude Opus 5': 33, 'Gemini 4 Argon': 31, A: 29, 'GPT-6 Sol': 28,
       C: 28, 'GPT-6 Astra': 27, 'GPT-6.1 Sol': 27, 'Grok 4.6': 25, 'Claude Opus 4.8': 24, 'GPT-5.6 Sol': 24, 'GLM-5.3': 23,
       'Kimi K3': 21, 'Grok 4.7': 20, 'Gemini 3.8 Flash': 20, 'Muse Spark 1.3': 20, 'Claude Opus 4.7': 19, 'Gemini 3.7 Flash': 18,
       'GPT-5.5': 16, 'GPT-5.2': 16, 'GPT-5.4': 15, 'Kimi K2.5': 7}
allm = {m for m, _, _ in R.S4}
for d in list(vals.values()) + [rsi]:
    for m in d:
        assert m in allm, m

rows = R.R4.rows
COMP = ['Vals Finance Agent v2.1', 'Vals EMB v1.1', 'Vals Vibe Code v1.1', 'Vals Code Migration v1.1', 'Vals Legal Research',
        'Vals Tax Agent']  # skip TB4.0 (dup of TB4.1) and HLAB (near floor)
V = {
    'S4': R.S4,
    'S4+ValsIndex': R.S4 + rows('Vals Index', vals['Vals Index']),
    'S4+Vals comps': R.S4 + sum([rows(c, vals[c]) for c in COMP], []),
    'S4+RSI': R.S4 + rows('Vals RSI Index', rsi),
    'S4+comps+RSI': R.S4 + sum([rows(c, vals[c]) for c in COMP], []) + rows('Vals RSI Index', rsi),
}
KEYS = R.KEYS[:12]

if __name__ == '__main__':
    out = {}
    for name, SS in V.items():
        Cd, x, models, benches = fit(SS, lam=0.01)
        E = anchor(Cd)
        out[name] = {k: R.adj(E, k) for k in KEYS if k in E}
        if name == 'S4+comps+RSI':
            M, B = len(models), len(benches); D = x[M:M + B]; As = np.exp(x[M + B:])
            c1, c2 = Cd['Claude 3.5 Sonnet'], Cd['GPT-5']; s = 20 / (c2 - c1); to = lambda v: 130 + (v - c1) * s
            print('new-bench diagnostics (difficulty, slope/pt, info@172 x1000):')
            for i, b in enumerate(benches):
                if b.startswith('Vals') or b in ('ARC-AGI-3 Standard', 'Terminal-Bench 4.1'):
                    a = As[i] / s; d = to(D[i]); p = 1 / (1 + np.exp(-a * (172 - d)))
                    print(f"  {b:28s} {d:6.1f} {a:.3f} {1000*a*a*p*(1-p):6.2f}")
    json.dump(out, open(OUT+'res7.json', 'w'), indent=1)
    names = list(V)
    print(f"{'model':20s}" + ''.join(f"{n:>15s}" for n in names))
    for k in sorted(KEYS, key=lambda k: -out['S4'][k]):
        print(f"{k:20s}" + ''.join(f"{out[n][k]:15.2f}" for n in names))
