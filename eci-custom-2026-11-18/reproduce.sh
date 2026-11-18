#!/usr/bin/env bash
# Reproduce the headline results (S4) and all sensitivity tables. Outputs go to results/rerun/.
set -euo pipefail
cd "$(dirname "$0")/code"
python3 run6.py                      # headline: S2 / S4 / S5 / S4-without-SpireClimb, relative-delta adjusted
python3 s6.py                        # S6 sensitivity (drop saturated + near-saturated)
python3 boot5.py loo 0               # leave-one-benchmark-out on Epoch's official set (Astra - Fable gap)
python3 run7.py                      # Vals Index / Vals components / Vals RSI Index tests
for s in 1 2 3 4; do python3 boot6.py S4 40 $s & done; wait   # 160 bootstrap refits of S4 (~3 min on 4 cores)
for s in 1 2 3 4; do python3 boot6.py S5 40 $s & done; wait
python3 export_tables.py             # data/external/*.csv + results/final/*.csv
