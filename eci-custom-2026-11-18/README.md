# Custom ECI (Epoch Capabilities Index re-fit with newer benchmarks)

Current snapshot: **2026-12-25** (first snapshot 2026-11-18; the folder keeps its original name). This is an archive of everything used to recompute an ECI-style capability index, published as the Current Capabilities Index (CCI):
- the data
- the code
- the formulas
- every source

It runs on Epoch's official dataset, then swaps outdated benchmark versions for current ones and adds newer frontier benchmarks.

## Headline (S4, the agreed standard), 2026-12-25

| # | Model | Epoch official | S4 | P(rank) |
|---|---|---|---|---|
| 1 | Claude Opus 5.6 | 174.70 | **171.49** | 0.49 |
| 2 | GPT-6.3 Astra | 174.66 | **171.44** | 0.44 |
| 3 | Claude Fable 5.2 | 172.09 | **170.47** | 0.79 |
| 4 | GPT-6.2 Astra | 171.04 | **169.08** | 0.71 |
| 5 | Claude Sonnet 5.6 | 168.94 | 168.80 | 0.52 |
| 6 | Gemini 4 Neon | 170.89 | 168.53 | 0.42 |
| 14 | Gemini Helium | 166.72 | 165.88 | |
| not ranked | GPT-Ada (invitation only) | 177.25 | 174.55 | |

First and second place are a near tie. Ranks count public models only. Corrected on 2026-12-28 (Opus 5.6's MathArena score left out). See `RESULTS.md`.

Earlier headlines are kept in `RESULTS.md`: 2026-12-22 (Opus 5.6 173.61 provisional, GPT-6.3 Astra 171.49; `run9.py`), 2026-12-17 (GPT-6.3 Astra 171.87, Fable 5.2 170.65; `run8.py`) and 2026-11-18 (Fable 5.2 172.57, GPT-6.2 Astra 171.27; `run6.py`).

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
  run8.py, boot8.py 2026-12-17: Epoch 2026-12-17 data + every added table re-read
  run9.py, boot9.py 2026-12-22: Epoch 2026-12-22 data, tables as changes to run8.py, provisional models
  run10.py          2026-12-25: HEADLINE. Epoch 2026-12-25 data, tables as changes to run9.py, + DeepRSI v1.1 -> O/S2/S4/S5/S6/S4-noSpire/S4-noRSI
  boot10.py         2026-12-25: bootstrap (boot10.py S4 40 <seed>), leave-one-out (boot10.py loo), Epoch-set variants (boot10.py repl)
  export_tables.py  writes data/external/*.csv and results/final/*.csv for the current snapshot

data/
  epoch_2026-11-11/   eci_bench.csv, eci_scores.csv (before Epoch added Fable 5.2 / Carbon)
  epoch_2026-11-17/   eci_bench.csv, eci_scores.csv, bd/ (raw Benchmarking Hub files)
  epoch_2026-11-18/   eci_bench.csv, eci_scores.csv (official, incl. GPT-6.2 Astra 174.17), benchmark_data.zip, scores_raw.txt
  epoch_2026-12-17/   eci_bench.csv (= eci_benchmarks.csv), eci_scores.csv: 272 models, 59 benchmarks (adds CritPt v2, MazeBench)
  epoch_2026-12-22/   same two files: 289 models, 59 benchmarks; raw/ holds five Epoch run files used for Opus 5.6 and Sonnet 5.6
  epoch_2026-12-25/   same two files: 292 models, 59 benchmarks (adds Opus 5.6, Sonnet 5.6, Gemini Helium)
  external/           current hand-collected benchmark tables as CSV + INDEX.csv (source and date per table)
  external/2026-11-18/, external/2026-12-17/, external/2026-12-22/  the tables used on those dates, frozen (2026-11-18 incl. the Vals tests)

results/
  final/      leaderboard_all_models.csv (292 models, S2/S4/S5/S6/S4-noSpire), bootstrap_S4_summary.csv, bootstrap_S5_summary.csv
  original/   outputs exactly as produced during the sessions (res*.json, boot*.json, loo*.txt, repl8.json, logs)
  rerun/      created by reproduce.sh

captures/     raw page captures and browser extracts that back the numbers (see SOURCES.md); not in the public repo
```

## Reproduce

```bash
pip install -r requirements.txt
./reproduce.sh            # about 2-3 minutes on 4 cores; outputs in results/rerun/
# or just the headline:
cd code && python3 run10.py
```

`run10.py` and `boot10.py` use fixed seeds and reproduce `results/original/res10.json`, `loo10.txt`, `repl10.json` and `boot10_*.json` to about 0.01 points; the last digit can depend on the numpy/scipy build and thread count. `run9.py` still reproduces `res9.json` and `run8.py` `res8.json`, and the 2026-11-18 scripts are unchanged.

## Updating later

1. Download fresh `eci_scores.csv` and `eci_benchmarks.csv` from https://epoch.ai/data into a new `data/epoch_<date>/` (save the second as `eci_bench.csv`) and add a path to `paths.py`.
2. Copy `run10.py` to a new `run<N>.py`, point it at the new folder, and re-read every table in it. Replace a table whole when its benchmark publishes a new version that re-runs models; never mix versions. Remove a model from `PROV` (and its `prov_rows`) as soon as Epoch scores it. To add new provisional models, start from the `PROV` block in `run9.py`, whose assert stops the run if Epoch already scores one of them.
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
- **2026-12-22:**
  - Refresh on Epoch's 2026-12-22 data (17 new models incl. GPT-Ada, Epoch's ARC rescaling and refit). S4 stays the standard.
  - Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium enter as provisional, before Epoch scores them (METHODOLOGY.md, section 5).
  - Opus 5.6 and Sonnet 5.6 get no Terminal-Bench 4.1 score: Anthropic's launch table does not match the public board.
  - The ranking covers public models only. Models that Epoch lists as "Limited access" (GPT-Ada) stay in the fit but are unranked, and the site hides them by default (`LIMITED` in `run9.py`).
  - The gap views compare GPT-6.3 Astra and Claude Fable 5.2, the top two public models with an official Epoch score.
- **2026-12-25:**
  - DeepRSI v1.1 is added to S4, measured against the board's own anchor (the starter code). Reasons and limits are in METHODOLOGY.md, section 5.
  - Refresh on Epoch's 2026-12-25 data. Epoch's rows replace the provisional ones for Opus 5.6, Sonnet 5.6 and Gemini Helium.
  - The gap views compare GPT-6.3 Astra and Claude Opus 5.6, now the top two public models.
- **2026-12-28 (correction to the 2026-12-25 snapshot, same data):**
  - Claude Opus 5.6's MathArena score is left out, because about half of its runs there were refusals scored as zero (`EXCLUDED` in `run10.py`; METHODOLOGY.md, section 5). Opus 5.6 moves from 170.54 to 171.49. The first version of the snapshot is commit `62aad34`.
