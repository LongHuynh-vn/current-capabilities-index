import csv, json, sys
from paths import EP2
new = json.load(open(sys.argv[1]))
old = {}
for r in csv.DictReader(open(EP2+'eci_bench.csv')):
    k = r['model']
    old.setdefault(k, [0, 0.0])
    old[k][0] += 1
    old[k][1] += float(r['performance'])
for k, n, s in new:
    o = old.get(k)
    if o is None:
        print('NEW MODEL', k, n, s)
    elif o[0] != n or abs(o[1] - s) > 1e-4:
        print('DIFF', k, 'old', o[0], round(o[1], 5), 'new', n, s)
for k in old:
    if k not in {x[0] for x in new}:
        print('GONE', k)
