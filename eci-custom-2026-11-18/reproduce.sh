#!/usr/bin/env bash
# Reproduce the current snapshot (2026-12-17): headline (S4) and all sensitivity tables. Outputs go to results/rerun/.
# The 2026-11-18 snapshot is still reproducible with run6.py, s6.py, boot5.py, boot6.py and run7.py.
set -euo pipefail
cd "$(dirname "$0")/code"
python3 run8.py                      # headline: O / S2 / S4 / S5 / S6 / S4-without-SpireClimb, relative-delta adjusted
python3 boot8.py loo                 # leave-one-benchmark-out (GPT-6.3 Astra - Fable 5.2 gap) on Epoch's set and on S4
python3 boot8.py repl                # raw fits of Epoch's set with single benchmarks removed
for s in 1 2 3 4; do python3 boot8.py S4 40 $s & done; wait   # 160 bootstrap refits of S4 (~1 min on 4 cores)
for s in 1 2 3 4; do python3 boot8.py S5 40 $s & done; wait
python3 export_tables.py             # data/external/*.csv + results/final/*.csv
