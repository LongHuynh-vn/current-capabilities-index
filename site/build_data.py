"""Build site/data.js from the ECI archive (eci-custom-2026-11-18), current snapshot 2026-12-25 (code/run10.py).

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
import run10 as R

SNAP, PREV = '2026-12-25', '2026-12-22'
RES = os.path.join(ARCH, 'results')
EP = os.path.join(ARCH, 'data', 'epoch_' + SNAP)
EP_PREV = os.path.join(ARCH, 'data', 'epoch_' + PREV)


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
for r in csv.DictReader(open(os.path.join(EP, 'eci_scores.csv'))):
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
# provisional models: in the CCI, but not scored by Epoch yet
for m, v in R.PROV.items():
    meta[m] = dict(v, lo=None, hi=None)


def org_of(m):
    return meta.get(m, {}).get('org', 'Unknown')


# ---------- headline + sensitivity (results/original/res10.json) ----------
res = jload('original/res10.json')
prev = jload('original/res9.json')   # 2026-12-22 headline, for the "what changed" view

print('fitting S4 (parameters) ...', flush=True)
Cd, x, models, benches = fit(R.S4, lam=0.01)
c1, c2 = Cd['Claude 3.5 Sonnet'], Cd['GPT-5']
s = 20.0 / (c2 - c1)
M, B = len(models), len(benches)
Draw, logA = x[M:M + B], x[M + B:]
E4 = anchor(Cd)


# ---------- bootstrap ----------
def boot(name):
    A = []
    keys = None
    for seed in (1, 2, 3, 4):
        d = jload(f'original/boot10_{name}_{seed}.json')
        keys = d['keys']
        A += d['A']
    return keys, A


bk, b4 = boot('S4')
_, b5 = boot('S5')

from collections import Counter
cnt = Counter(m for m, _, _ in R.S4)
cntO = Counter(m for m, _, _ in R.O_prov)

tracked = []
for i, k in enumerate(R.KEYS):
    col4 = [row[i] for row in b4 if row[i] is not None and not math.isnan(row[i])]
    col5 = [row[i] for row in b5 if row[i] is not None and not math.isnan(row[i])]
    tracked.append(dict(
        m=k, org=org_of(k), date=meta.get(k, {}).get('date'), prov=k in R.PROV,
        official=res['official'].get(k), lo=meta.get(k, {}).get('lo'), hi=meta.get(k, {}).get('hi'),
        S2=res['S2'].get(k), S4=res['S4'].get(k), S5=res['S5'].get(k), S6=res['S6'].get(k),
        noSpire=res['S4_noSpire'].get(k), n=cnt[k], nO=cntO[k], prevS4=prev['S4'].get(k),
        boot4=[round(v, 3) for v in col4], boot5=[round(v, 3) for v in col5]))


# rank probabilities per resample (within tracked set), among public models (the default view) and among all of them
def rank_probs(A, skip=()):
    n = len(A)
    P = {k: [0] * len(bk) for k in bk}
    cols = [j for j, k in enumerate(bk) if k not in skip]
    for row in A:
        order = sorted(cols, key=lambda j: -(row[j] if row[j] == row[j] else -1e9))
        for r, j in enumerate(order):
            P[bk[j]][r] += 1 / n
    return P


rp4, rp4_all = rank_probs(b4, R.LIMITED), rank_probs(b4)
for t in tracked:
    t['lim'] = t['m'] in R.LIMITED
    t['rank4'] = [round(v, 4) for v in rp4[t['m']][:8]]
    t['rank4all'] = [round(v, 4) for v in rp4_all[t['m']][:8]]

# pairwise P(row > col): enough models for a top 7 with or without the limited-access ones
top = R.KEYS[:7 + len(R.LIMITED)]
idx = {k: bk.index(k) for k in top}
pair = [[round(sum(1 for row in b4 if row[idx[a]] > row[idx[b]]) / len(b4), 3) if a != b else None for b in top] for a in top]

# ---------- benchmarks (S4 fit) ----------
group_new = set(R.NEW)
group_swap = set(R.SWAP)
SAT = set(R.SAT)
bmeta = {}
for r in csv.DictReader(open(os.path.join(ARCH, 'data', 'epoch_2026-11-17', 'bd', 'benchmark_metadata.csv'))):
    bmeta[r['benchmark']] = r['release_date']
for r in csv.DictReader(open(os.path.join(EP, 'eci_bench.csv'))):
    if r.get('benchmark_release_date'):
        bmeta.setdefault(r['benchmark'], r['benchmark_release_date'])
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
    status = 'saturated' if b in SAT else 'near' if b in R.NEAR else 'active'
    pts = sorted(obs[b], key=lambda t: -t[1])
    bench.append(dict(b=b, D=round(D, 2), a=round(a, 4), info=round(info, 3), p172=round(p, 4), group=grp,
                      status=status, n=len(pts), released=bmeta.get(b),
                      best=round(max(y for _, y in pts), 4),
                      obs=[[mm, round(min(max(y, 0), 1), 4)] for mm, y in pts]))
bench.sort(key=lambda d: -d['info'])

# capability of every model in this raw S4 fit (for the benchmark explorer x-axis)
cap = {m: round(v, 3) for m, v in E4.items()}

# ---------- leave-one-out (Epoch's set and S4), Epoch-set replications ----------
loo = {'O': [], 'S4': []}
loo_base = {}
for line in open(os.path.join(RES, 'original', 'loo10.txt')):
    mm = re.match(r'\s+(O|S4) drop (.+?)\s+gap change ([+-][\d.]+)', line)
    if mm:
        loo[mm.group(1)].append(dict(b=mm.group(2), d=float(mm.group(3))))
    mb = re.match(r'(O|S4) base gap .*? ([+-][\d.]+)$', line.strip())
    if mb:
        loo_base[mb.group(1)] = float(mb.group(2))
LA, LB = R.LEAD
repl = [dict(name=k, a=v.get(LA), b=v.get(LB)) for k, v in jload('original/repl10.json').items()]

# ---------- full leaderboard ----------
lb = []
for r in csv.DictReader(open(os.path.join(RES, 'final', 'leaderboard_all_models.csv'))):
    f = lambda c: float(r[c]) if r[c] else None
    mm = meta.get(r['model'], {})
    lb.append(dict(rank=int(r['rank_S4']), prank=int(r['rank_S4_public']) if r['rank_S4_public'] else None,
                   lim=r['model'] in R.LIMITED, m=r['model'], org=org_of(r['model']), date=mm.get('date'), prov=r['model'] in R.PROV,
                   access=mm.get('access', 'Other'), detail=mm.get('detail', 'Unknown'), country=mm.get('country', 'Unknown'),
                   official=f('epoch_official_eci_' + SNAP), S2=f('S2'), S4=f('S4_headline'),
                   S5=f('S5_drop_saturated'), S6=f('S6_drop_near_saturated'), noSpire=f('S4_minus_SpireClimb')))

# ---------- models new since the previous snapshot ----------
prev_models = {r['Model'] for r in csv.DictReader(open(os.path.join(EP_PREV, 'eci_scores.csv'))) if r['eci']}
LBM = {r['m']: r for r in lb}
fresh = [dict(m=m, org=org_of(m), date=meta[m]['date'], official=LBM[m]['official'], S4=LBM[m]['S4'], rank=LBM[m]['rank'], prank=LBM[m]['prank'],
              n=cnt[m], prov=m in R.PROV) for m in meta if m not in prev_models and m in LBM]
fresh.sort(key=lambda d: d['rank'])

# ---------- external sources index ----------
src = list(csv.DictReader(open(os.path.join(ARCH, 'data', 'external', 'INDEX.csv'))))

out = dict(
    snapshot=SNAP, prevSnapshot=PREV, lead=dict(a=LA, b=LB),
    bias=round(R.bias, 3), mae=round(R.mae, 3), nbenchS4=len(benches),
    nobsS4=len(R.S4), nmodelsS4=len({m for m, _, _ in R.S4}),
    nbench={k: len({b for _, b, _ in v}) for k, v in
            dict(S2=R.S2, S4=R.S4, S5=R.S5, S6=R.S6, noSpire=R.S4_noSpire, O=R.O).items()},
    tracked=tracked, pair=dict(keys=top, P=pair), bench=bench, cap=cap,
    loo=loo['O'], looS4=loo['S4'], looBase=loo_base, repl=repl, leaderboard=lb, epoch=epoch, fresh=fresh, sources=src,
    nboot=len(b4))
js = 'window.ECI = ' + json.dumps(out, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, 'data.js'), 'w').write(js)
print('wrote data.js', round(len(js) / 1024), 'KB;', len(bench), 'benchmarks,', len(tracked), 'tracked,', len(epoch), 'epoch models,',
      len(fresh), 'new models')
print('top info:', [(d['b'], d['info']) for d in bench[:6]])
print('fresh:', [(d['m'], d['rank'], d['S4']) for d in fresh])
