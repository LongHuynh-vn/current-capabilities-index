#!/usr/bin/env bash
# Reproduce the current snapshot (2026-12-25): headline (S4) and all sensitivity tables. Outputs go to results/rerun/.
# Earlier snapshots are still reproducible: 2026-12-22 with run9.py and boot9.py; 2026-12-17 with run8.py and boot8.py; 2026-11-18 with run6.py, s6.py, boot5.py, boot6.py and run7.py.
set -euo pipefail
cd "$(dirname "$0")/code"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1   # one thread per process, as in the archived runs
python3 run10.py                     # headline: O / S2 / S4 / S5 / S6 / S4-without-SpireClimb / S4-without-DeepRSI, relative-delta adjusted
python3 boot10.py loo                # leave-one-benchmark-out (GPT-6.3 Astra - Opus 5.6 gap) on Epoch's set and on S4
python3 boot10.py repl               # raw fits of Epoch's set with single benchmarks removed
for s in 1 2 3 4; do python3 boot10.py S4 40 $s & done; wait   # 160 bootstrap refits of S4 (~1 min on 4 cores)
for s in 1 2 3 4; do python3 boot10.py S5 40 $s & done; wait
python3 export_tables.py             # data/external/*.csv + results/final/*.csv
# Tested with Python 3.14, numpy 2.4.2, scipy 1.17.1
