# Custom ECI (Epoch Capabilities Index re-fit with newer benchmarks)

Current snapshot: **2026-12-17** (first snapshot 2026-11-18; the folder keeps its original name). This is an archive of everything used to recompute an ECI-style capability index, published as the Current Capabilities Index (CCI):
- the data
- the code
- the formulas
- every source

It runs on Epoch's official dataset, then swaps outdated benchmark versions for current ones and adds newer frontier benchmarks.

## Headline (S4, the agreed standard), 2026-12-17

| # | Model | Epoch official | S4 | P(rank) |
|---|---|---|---|---|
| 1 | GPT-6.3 Astra | 175.08 | **171.87** | 0.93 |
| 2 | Claude Fable 5.2 | 172.06 | **170.65** | 0.93 |
| 3 | GPT-6.2 Astra | 170.54 | **168.59** | 0.51 |
| 4 | Gemini 4 Neon | 170.48 | **168.55** | 0.48 |
| 5 | Gemini 4 Carbon | 168.64 | 167.40 | |
| 6 | GPT-6 Astra | 168.71 | 167.23 | |
| 7 | GPT-6.1 Sol | 167.90 | 167.00 | |

GPT-6.3 Astra is #1 on Epoch's set (+3.02 over Fable 5.2) and in S4 (+1.22, P = 0.93). On Epoch's set the gap rests most on SpireClimb (Fable 5.2 scores 17%; Astra has no score), EBR-bench and Mystery Game Puzzles. See `RESULTS.md`.

The 2026-11-18 headline (Fable 5.2 172.57, GPT-6.2 Astra 171.27) is kept in `RESULTS.md` and reproducible with `run6.py`.

## Contents

```
README.md          this file
METHODOLOGY.md     model, estimation, anchoring, relative-delta adjustment, transforms, bootstrap, diagnostics
RESULTS.md         final tables, sensitivity, leave-one-out, Vals tests, validation history
SOURCES.md         every source URL, access date, and which local capture backs it
requirements.txt   numpy, scipy
reproduce.sh       re-runs the headline + all sensitivity tables into results/rerun/

code/
  paths.py          path config (run every script from inside code/)
  fit.py            2PL logistic IRT fit (least squares) + anchoring
  run.py, run2.py   2026-11-11: add Fable 5.2 / Carbon by hand; S0-S2 (version swaps); dicts fc2, arc3, tb41
  abl.py, diag.py   2026-11-11: swap-by-swap ablation; difficulty/slope diagnostics
  run3.py, go3.py   2026-11-11: new benchmarks (HLE-D, MKA, AA-3D, Chartography, RoboDojo, Riemann, MathArena) -> S4, S5
  boot.py, boot2.py, boot3.py   2026-11-11 bootstraps
  run4.py, boot4.py 2026-11-17: GPT-6.2 pre-release estimate (Epoch raw -> ECI linear maps), BenchCAD 2.1; E0/S2/S4/S5
  cmp_counts.py     2026-11-18: compare per-model row counts/sums (JSON taken from the live CSV) with the 2026-11-17 snapshot
  run5.py, boot5.py 2026-11-18: official GPT-6.2 Astra rows; ablations; leave-one-out (boot5.py loo); bootstrap
  run6.py           2026-11-18: HEADLINE. Refreshed scores, MathArena, TB 4.1 -> S2/S4/S5/S4-noSpire
  boot6.py          2026-11-18: bootstrap of run6 scenarios (python3 boot6.py S4 40 <seed>)
  s6.py             2026-11-18: S6 sensitivity
  run7.py           2026-11-18: Vals Index / components / RSI Index tests + correlations
  run8.py           2026-12-17: HEADLINE. Epoch 2026-12-17 data + every added table re-read -> O/S2/S4/S5/S6/S4-noSpire
  boot8.py          2026-12-17: bootstrap (boot8.py S4 40 <seed>), leave-one-out (boot8.py loo), Epoch-set variants (boot8.py repl)
  export_tables.py  writes data/external/*.csv and results/final/*.csv for the current snapshot

data/
  epoch_2026-11-11/   eci_bench.csv, eci_scores.csv (before Epoch added Fable 5.2 / Carbon)
  epoch_2026-11-17/   eci_bench.csv, eci_scores.csv, bd/ (raw Benchmarking Hub files)
  epoch_2026-11-18/   eci_bench.csv, eci_scores.csv (official, incl. GPT-6.2 Astra 174.17), benchmark_data.zip, scores_raw.txt
  epoch_2026-12-17/   eci_bench.csv (= eci_benchmarks.csv), eci_scores.csv: 272 models, 59 benchmarks (adds CritPt v2, MazeBench)
  external/           current hand-collected benchmark tables as CSV + INDEX.csv (source and date per table)
  external/2026-11-18/  the tables used on 2026-11-18, frozen (incl. the Vals tests)

results/
  final/      leaderboard_all_models.csv (272 models, S2/S4/S5/S6/S4-noSpire), bootstrap_S4_summary.csv, bootstrap_S5_summary.csv
  original/   outputs exactly as produced during the sessions (res*.json, boot*.json, loo*.txt, repl8.json, logs)
  rerun/      created by reproduce.sh

captures/     raw page captures and browser extracts that back the numbers (see SOURCES.md); not in the public repo
```

## Reproduce

```bash
pip install -r requirements.txt
./reproduce.sh            # about 2-3 minutes on 4 cores; outputs in results/rerun/
# or just the headline:
cd code && python3 run8.py
```

Re-running `run8.py` and `boot8.py` reproduces `results/original/res8.json`, `loo8.txt`, `repl8.json` and `boot8_*.json` exactly (fixed seeds). The 2026-11-18 scripts (`run4.py` to `run7.py`) still reproduce `res4-7.json`.

## Updating later

1. Download fresh `eci_scores.csv` and `eci_benchmarks.csv` from https://epoch.ai/data into a new `data/epoch_<date>/` (save the second as `eci_bench.csv`) and add a path to `paths.py`.
2. Copy `run8.py` to a new `run<N>.py`, point it at the new folder, and re-read every table in it. Replace a table whole when its benchmark publishes a new version that re-runs models; never mix versions.
3. Run it, then the bootstrap (`boot<N>.py S4 40 <seed>` and `S5` for seeds 1–4), `loo` and `repl`; copy the outputs into `results/original/`, update `export_tables.py` and run it, then `python3 site/build_data.py`.

## Decisions log

- **2026-11-11:** swap outdated benchmark versions (FrontierCode 1.1 → 2.0, TB 2.0 → 4.1, ARC-AGI-1 → ARC-AGI-3) and add newer frontier benchmarks (S4).
- **2026-11-18:**
  - S4 stays the standard.
  - Saturated benchmarks stay in. S5 and S6 do not change the ranking, and keeping them preserves coverage.
  - Vals Index is not added. It is a GDP-weighted composite, overlaps with TB, and its legal and tax parts barely track general capability. Code Migration v1.1 is the only component worth considering.
  - Vals RSI Index is tracked separately.
- **2026-12-17:**
  - Refresh on Epoch's 2026-12-17 data (15 new models, CritPt v2 and MazeBench, Epoch's refit of every official score). S4 stays the standard.
  - AA-3D v1.0 → v2.0 and Chartography v1.0 → v1.1: both boards were re-run, so each table is replaced whole.
  - FrontierCode 2.0 moves to Cognition's rescored board for every model. The 2026-11-18 table mixed the pre-rescore scale with GPT-6.2's new-scale launch numbers.
  - GPT-6.3 Astra's ARC-AGI-1/-2 rows come from the ARC Prize leaderboard until Epoch adds them (as was done for GPT-6.2 on 2026-11-17).
  - The Vals tests are not re-run; they stay a 2026-11-18 result.
