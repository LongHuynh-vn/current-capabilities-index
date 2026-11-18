# Custom ECI (Epoch Capabilities Index re-fit with newer benchmarks)

Snapshot: **2026-11-18**. This is an archive of everything used to recompute an ECI-style capability index:
- the data
- the code
- the formulas
- every source

It runs on Epoch's official dataset, then swaps outdated benchmark versions for current ones and adds newer frontier benchmarks.

## Headline (S4, the agreed standard)

| # | Model | Epoch official | S4 | P(rank) |
|---|---|---|---|---|
| 1 | Claude Fable 5.2 | 173.50 | **172.57** | 0.93 |
| 2 | GPT-6.2 Astra | 174.17 | **171.27** | 0.93 |
| 3 | Gemini 4 Carbon | 169.78 | **169.32** | 0.79 |
| 4 | GPT-6.2 Sol | — | **169.07** | 0.77 |
| 5 | GPT-6 Astra | 169.20 | 168.33 | |
| 6 | Claude Opus 5.5 | 168.70 | 168.15 | |
| 7 | GPT-6.1 Sol | 168.63 | 168.09 | |

On Epoch's own set, GPT-6.2 Astra ties with Fable 5.2 at #1, and this rests mostly on one benchmark (SpireClimb). With current benchmark versions plus the new benchmarks, Fable 5.2 leads by about 1.3 points (P = 0.93). See `RESULTS.md`.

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
  export_tables.py  writes data/external/*.csv and results/final/*.csv

data/
  epoch_2026-11-11/   eci_bench.csv, eci_scores.csv (before Epoch added Fable 5.2 / Carbon)
  epoch_2026-11-17/   eci_bench.csv, eci_scores.csv, bd/ (raw Benchmarking Hub files)
  epoch_2026-11-18/   eci_bench.csv, eci_scores.csv (official, incl. GPT-6.2 Astra 174.17), benchmark_data.zip, scores_raw.txt
  external/           every hand-collected benchmark table as CSV + INDEX.csv (source and date per table)

results/
  final/      leaderboard_all_models.csv (258 models, S2/S4/S5/S4-noSpire), bootstrap_S4_summary.csv, bootstrap_S5_summary.csv
  original/   outputs exactly as produced during the sessions (res*.json, boot*.json, logs)
  rerun/      created by reproduce.sh

captures/     raw page captures and browser extracts that back the numbers (see SOURCES.md)
```

## Reproduce

```bash
pip install -r requirements.txt
./reproduce.sh            # about 5-10 minutes on 4 cores; outputs in results/rerun/
# or just the headline:
cd code && python3 run6.py
```

Re-running `run4.py`, `run5.py`, `run6.py` and `run7.py` reproduces `results/original/res4-7.json` exactly. This was checked before archiving.

## Updating later

1. Download a fresh `eci_scores.csv` and `eci_benchmarks.csv` from Epoch into a new `data/epoch_<date>/` and point `paths.EP3` at it. If Epoch adds rows, rebuild `O` in `run5.py` from the new file.
2. Add new scores to the dicts in `run6.py`, for example GPT-6.2 on TB 4.1, MKA or MathArena once they are published.
3. Run `run6.py`, then `boot6.py S4 40 <seed>` for seeds 1–4, then `export_tables.py`.

## Decisions log

- **2026-11-11:** swap outdated benchmark versions (FrontierCode 1.1 → 2.0, TB 2.0 → 4.1, ARC-AGI-1 → ARC-AGI-3) and add newer frontier benchmarks (S4).
- **2026-11-18:**
  - S4 stays the standard.
  - Saturated benchmarks stay in. S5 and S6 do not change the ranking, and keeping them preserves coverage.
  - Vals Index is not added. It is a GDP-weighted composite, overlaps with TB, and its legal and tax parts barely track general capability. Code Migration v1.1 is the only component worth considering.
  - Vals RSI Index is tracked separately.
