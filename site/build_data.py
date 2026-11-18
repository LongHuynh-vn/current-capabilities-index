"""Build site/data.js from the ECI archive (eci-custom-2026-11-18).

Reads the archived results as-is and runs one extra S4 fit to expose per-benchmark
difficulty / slope / frontier information for the charts. Nothing in the archive is modified.

    python3 site/build_data.py
"""
import csv, json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ARCH = os.path.join(os.path.dirname(HERE), 'eci-custom-2026-11-18')
CODE = os.path.join(ARCH, 'code')
os.chdir(CODE)
sys.path.insert(0, CODE)

import numpy as np
from fit import fit, anchor
import run6 as R

RES = os.path.join(ARCH, 'results')
EP3 = os.path.join(ARCH, 'data', 'epoch_2026-11-18')


def jload(p):
    return json.load(open(os.path.join(RES, p)))


# ---------- Epoch official scores (all models) ----------
ORG_ALIAS = {'Google': 'Google DeepMind', 'Microsoft Research': 'Microsoft'}


def norm_org(o):
    """Lead organization only ('DeepSeek,Peking University' -> 'DeepSeek'), with a few aliases merged."""
    o = (o or '').split(',')[0].strip() or 'Unknown'
    return ORG_ALIAS.get(o, o)


epoch = []
meta = {}
for r in csv.DictReader(open(os.path.join(EP3, 'eci_scores.csv'))):
    if not r['eci']:
        continue
    org = norm_org(r['Organization'])
    meta[r['Model']] = dict(org=org, date=r['date'],
                            lo=float(r['eci_ci_low']) if r['eci_ci_low'] else None,
                            hi=float(r['eci_ci_high']) if r['eci_ci_high'] else None,
                            access=r['Accessibility group'] or 'Other',
                            detail=r['Model accessibility'] or 'Unknown',
                            country=r['Country (of organization)'] or 'Unknown')
    mm = meta[r['Model']]
    epoch.append(dict(m=r['Model'], eci=float(r['eci']), date=r['date'], org=org, lo=mm['lo'], hi=mm['hi'],
                      access=mm['access'], detail=mm['detail'], country=mm['country']))
meta.setdefault('GPT-6.2 Sol', dict(org='OpenAI', date='2026-11-17', lo=None, hi=None, access='Closed weights',
                                    detail='API access', country='United States of America'))


def org_of(m):
    return meta.get(m, {}).get('org', 'Unknown')


# ---------- headline + sensitivity ----------
res6 = jload('original/res6.json')
NEAR = {'Mystery Game Puzzles', 'EBR-bench', 'MirrorCode', 'SimpleQA Verified', 'SimpleBench'}
S6 = [r for r in R.S5 if r[1] not in NEAR]

print('fitting S4 (parameters) ...', flush=True)
Cd, x, models, benches = fit(R.S4, lam=0.01)
c1, c2 = Cd['Claude 3.5 Sonnet'], Cd['GPT-5']
s = 20.0 / (c2 - c1)
M, B = len(models), len(benches)
Draw, logA = x[M:M + B], x[M + B:]
E4 = anchor(Cd)

print('fitting S6 ...', flush=True)
E6 = anchor(fit(S6, lam=0.01)[0])
s6 = {k: float(R.adj(E6, k)) for k in R.KEYS if k in E6}

# ---------- bootstrap ----------
def boot(name):
    A = []
    keys = None
    for seed in (1, 2, 3, 4):
        d = jload(f'original/boot6_{name}_{seed}.json')
        keys = d['keys']
        A += d['A']
    return keys, A

bk, b4 = boot('S4')
_, b5 = boot('S5')

from collections import Counter
cnt = Counter(m for m, _, _ in R.S4)

tracked = []
for i, k in enumerate(R.KEYS):
    col4 = [row[i] for row in b4 if row[i] is not None and not math.isnan(row[i])]
    col5 = [row[i] for row in b5 if row[i] is not None and not math.isnan(row[i])]
    tracked.append(dict(
        m=k, org=org_of(k), date=meta.get(k, {}).get('date'),
        official=res6['official'].get(k), lo=meta.get(k, {}).get('lo'), hi=meta.get(k, {}).get('hi'),
        S2=res6['S2'].get(k), S4=res6['S4'].get(k), S5=res6['S5'].get(k), S6=s6.get(k),
        noSpire=res6['S4_noSpire'].get(k), n=cnt[k],
        boot4=[round(v, 3) for v in col4], boot5=[round(v, 3) for v in col5]))

# rank probabilities per resample (within tracked set)
def rank_probs(A):
    n = len(A)
    P = {k: [0] * len(bk) for k in bk}
    for row in A:
        order = sorted(range(len(bk)), key=lambda j: -(row[j] if row[j] == row[j] else -1e9))
        for r, j in enumerate(order):
            P[bk[j]][r] += 1 / n
    return P

rp4 = rank_probs(b4)
for t in tracked:
    t['rank4'] = [round(v, 4) for v in rp4[t['m']][:8]]

# pairwise P(row > col)
top = R.KEYS[:7]
idx = {k: bk.index(k) for k in top}
pair = [[round(sum(1 for row in b4 if row[idx[a]] > row[idx[b]]) / len(b4), 3) if a != b else None for b in top] for a in top]

# ---------- benchmarks (S4 fit) ----------
group_new = set(R.NEW) | {'BenchCAD 2.1'}
group_swap = {'FrontierCode 2.0', 'ARC-AGI-3 Standard', 'Terminal-Bench 4.1'}
SAT = set(R.R4.SAT)
bmeta = {}
bm_path = os.path.join(ARCH, 'data', 'epoch_2026-11-17', 'bd', 'benchmark_metadata.csv')
for r in csv.DictReader(open(bm_path)):
    bmeta[r['benchmark']] = r['release_date']
obs = {}
for m, b, y in R.S4:
    obs.setdefault(b, []).append((m, y))

bench = []
for j, b in enumerate(benches):
    D = 130 + (Draw[j] - c1) * s
    a = math.exp(logA[j]) / s
    p = 1 / (1 + math.exp(-a * (172 - D)))
    info = a * a * p * (1 - p) * 1000
    grp = 'new' if b in group_new else 'swap' if b in group_swap else 'epoch'
    status = 'saturated' if b in SAT else 'near' if b in NEAR else 'active'
    pts = sorted(obs[b], key=lambda t: -t[1])
    bench.append(dict(b=b, D=round(D, 2), a=round(a, 4), info=round(info, 3), p172=round(p, 4), group=grp,
                      status=status, n=len(pts), released=bmeta.get(b),
                      best=round(max(y for _, y in pts), 4),
                      obs=[[mm, round(min(max(y, 0), 1), 4)] for mm, y in pts]))
bench.sort(key=lambda d: -d['info'])

# capability of every model in this raw S4 fit (for the benchmark explorer x-axis)
cap = {m: round(v, 3) for m, v in E4.items()}

# ---------- leave-one-out, Epoch-set replications, Vals ----------
loo = []
for line in open(os.path.join(RES, 'original', 'loo5.txt')):
    mm = re.match(r'\s+drop (.+?)\s+gap change ([+-][\d.]+)', line)
    if mm:
        loo.append(dict(b=mm.group(1), d=float(mm.group(2))))
res5 = jload('original/res5.json')
A_, F_ = R.A, R.F
repl = [dict(name=k, astra=v.get(A_), fable=v.get(F_), carbon=v.get(R.C)) for k, v in res5.items()]
res7 = jload('original/res7.json')
vals = [dict(name=k, **{m: v.get(m) for m in [F_, A_, R.C, R.S]}) for k, v in res7.items()]

# ---------- full leaderboard ----------
lb = []
for r in csv.DictReader(open(os.path.join(RES, 'final', 'leaderboard_all_models.csv'))):
    f = lambda c: float(r[c]) if r[c] else None
    mm = meta.get(r['model'], {})
    lb.append(dict(rank=int(r['rank_S4']), m=r['model'], org=org_of(r['model']), date=mm.get('date'),
                   access=mm.get('access', 'Other'), detail=mm.get('detail', 'Unknown'), country=mm.get('country', 'Unknown'),
                   official=f('epoch_official_eci_2026-11-18'), S2=f('S2'), S4=f('S4_headline'),
                   S5=f('S5_drop_saturated'), noSpire=f('S4_minus_SpireClimb')))

# ---------- external sources index ----------
src = list(csv.DictReader(open(os.path.join(ARCH, 'data', 'external', 'INDEX.csv'))))

out = dict(
    snapshot='2026-11-18', bias=round(R.bias, 3), mae=round(R.mae, 3), nbenchS4=len(benches),
    nobsS4=len(R.S4), nmodelsS4=len({m for m, _, _ in R.S4}),
    nbench={k: len({b for _, b, _ in v}) for k, v in
            dict(S2=R.S2, S4=R.S4, S5=R.S5, S6=S6, noSpire=R.S4_noSpire, O=R.O).items()},
    tracked=tracked, pair=dict(keys=top, P=pair), bench=bench, cap=cap,
    loo=loo, repl=repl, vals=vals, leaderboard=lb, epoch=epoch, sources=src,
    nboot=len(b4))
js = 'window.ECI = ' + json.dumps(out, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, 'data.js'), 'w').write(js)
print('wrote data.js', round(len(js) / 1024), 'KB;', len(bench), 'benchmarks,', len(tracked), 'tracked,', len(epoch), 'epoch models')
print('top info:', [(d['b'], d['info']) for d in bench[:6]])
print('S6:', {k: round(v, 2) for k, v in list(s6.items())[:4]})
