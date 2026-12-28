# Data sources

Every number used in a fit comes from one of the sources below. "Accessed" dates are UTC. Pages were read in a browser or saved as served. Where possible, the raw page or extracted values are saved under `captures/`. The cleaned tables actually fed to the fits are in `data/external/` (see `data/external/INDEX.csv`; earlier tables are in `data/external/2026-12-22/`, `data/external/2026-12-17/` and `data/external/2026-11-18/`). The authoritative copies are the Python dicts in `code/run10.py` (current, written as changes to `run9.py`), `code/run9.py` (2026-12-22, written as changes to `run8.py`), `code/run8.py` (2026-12-17) and `code/run2.py`, `run3.py`, `run4.py`, `run6.py` and `run7.py` (2026-11-18).

## A. Epoch AI (base dataset and official scores)

| What | URL | Accessed | Local copy |
|---|---|---|---|
| Official ECI per model | https://epoch.ai/data/eci_scores.csv | 2026-11-11, 2026-11-17, 2026-11-18, 2026-12-17, 2026-12-22, 2026-12-25 | `data/epoch_<date>/eci_scores.csv`, plus `data/epoch_2026-11-18/scores_raw.txt` (top ~100 rows as read in browser) |
| Benchmark performance rows used by ECI | https://epoch.ai/data/eci_benchmarks.csv | same | `data/epoch_<date>/eci_bench.csv` |
| Raw Benchmarking Hub data (per-run scores, `*_external.csv`, metadata) | `benchmark_data.zip` from https://epoch.ai/data | 2026-11-17, 2026-11-18, 2026-12-22 | `data/epoch_2026-11-17/bd/`, `data/epoch_2026-11-18/benchmark_data.zip`, `data/epoch_2026-12-22/raw/` (the five files used) |
| ECI leaderboard page | https://epoch.ai/eci | 2026-11-11, 2026-11-18 | `captures/2026-11-11_leaderboards/epoch_eci_page.html`, `captures/2026-11-18_browser_extracts/epoch_eci_leaderboard.txt` |
| GPT-6.2 Astra model page | https://epoch.ai/models/gpt-6-2-astra | 2026-11-18 | `captures/2026-11-18_browser_extracts/epoch_eci_leaderboard.txt` |
| SpireClimb benchmark page | https://epoch.ai/benchmarks/spireclimb | 2026-11-18 | `captures/2026-11-18_browser_extracts/epoch_spireclimb.txt` |
| ECI documentation | https://epoch.ai/data/eci-documentation | reference | — |

**Snapshot relationships**
- The 2026-12-25 data adds 31 rows to the 2026-12-22 data, removes none and changes none. It adds 3 models (Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium: 27 rows) and one new score each for Mistral 5 Flash Preview, Mistral 5 Nano Preview, Muse Glimmer 1.5 and Claude Opus 4.5. Epoch refit its official scores; the top models moved by 0.14 or less.
- The 2026-12-22 data adds 111 rows to the 2026-12-17 data and removes none. It adds 17 models and no benchmarks. Epoch divided every ARC-AGI-1/-2 score by 0.985 and changed one other value (Fable 5 on Remote Labor Index), and refit every official score.
- The 2026-12-17 data adds 265 rows to the 2026-11-18 data, removes 1 (Kimi K3 on MirrorCode) and changes 8 values. It adds 15 models and 2 benchmarks (CritPt v2, 57 rows; MazeBench, 25 rows). Epoch refit every official score, so official values moved too (for example Fable 5.2 173.50 → 172.06, GPT-6.2 Astra 174.17 → 170.54). Both CSVs were downloaded directly.
- The 2026-11-18 data equals the 2026-11-17 data plus exactly 11 new GPT-6.2 Astra rows. This was verified row by row; no other value changed.
- The 2026-11-11 snapshot predates Epoch's Fable 5.2 and Carbon rows.

## B000. Refresh of 2026-12-25 (current tables, `code/run10.py`)

Every page was saved as served on 2026-12-25 into `captures/2026-12-25_pages/` and compared with the 2026-12-22 captures by script.

| Benchmark | Source | Notes |
|---|---|---|
| DeepRSI v1.1 | https://artificialanalysis.ai/evaluations/deeprsi (scores), https://artificialanalysis.ai/methodology/intelligence-benchmarking#deeprsi (method), https://www.deeprsi.com/blog/ (Hillclimb's original release) | `aa_deeprsi.html`. Elo at full precision from the page data. Not comparable with Hillclimb's original 15-task results. Left out because Epoch does not have them: Muse Wonder Full, MiniMax-M4, DeepSeek V4.1 Flash 1214. |
| FrontierCode 2.0, ARC-AGI-3, Terminal-Bench 4.1, HLE-Diamond, MKA, AA-3D v2, Chartography v1.1, Riemann-bench, MathArena | same pages as in section B0 | Changes are listed in `RESULTS.md`, section 6. |
| RoboDojo Sim, BenchCAD 2.1 | not re-read | They only appear in launch posts. |
| Not used: MathArena for Opus 5.6 (50.2) | https://matharena.ai/models/anthropic_opus_56_max and the 212 run traces linked from it; https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card (sections 1.5 and 8.8) | Read on 2026-12-25, `captures/2026-12-25_matharena_opus56/`. 104 runs are marked "Refused" and scored zero (METHODOLOGY.md, section 5). |

## B00. Refresh of 2026-12-22 (`code/run9.py`)

Every page was saved as served on 2026-12-22 into `captures/2026-12-22_pages/` and compared with the 2026-12-17 tables by script. Apart from MathArena, no existing score changed; only new models were added.

| Benchmark | Source | Notes |
|---|---|---|
| FrontierCode 2.0, ARC-AGI-3, Terminal-Bench 4.1, HLE-Diamond, MKA, AA-3D v2, Chartography v1.1, Riemann-bench, MathArena | same pages as in section B0 | |
| RoboDojo Sim, BenchCAD 2.1 | Anthropic Opus 5.6 / Sonnet 5.6 launch page https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6 | Models listed before have identical values, so the rows are on the same scale. |
| Not used: Terminal-Bench 4.1 for Opus 5.6 (73.0) and Sonnet 5.6 (67.9) | same launch page | The table disagrees with tbench.ai on models both list (Opus 5.5 69.2 vs 65.8, Fable 5.2 68.0 vs 65.8, Neon 65.2 vs 61.2). |

**Rows on Epoch's benchmarks for provisional models** (`data/external/2026-12-22/provisional_epoch_set_rows.csv`; replaced by Epoch's own rows on 2026-12-25):

| Benchmark | Models | Source |
|---|---|---|
| Chess Puzzles, OTIS Mock AIME, Mystery Game Puzzles, SimpleQA Verified, Furniture Assembly | Opus 5.6, Sonnet 5.6 | Epoch's published runs in `benchmark_data.zip`, mapped to ECI performance (METHODOLOGY.md, section 6) |
| ARC-AGI-1/-2 | Opus 5.6, Sonnet 5.6 | https://arcprize.org/leaderboard |
| CritPt v2 | Opus 5.6, Sonnet 5.6, Gemini Helium | https://artificialanalysis.ai/evaluations/critpt-v2 (same values as Epoch's for shared models, within one point) |
| FrontierSWE | Gemini Helium | https://www.frontierswe.com/ (mean@5) |

Checked on 2026-12-22 without finding the provisional models: DTBench, LMCA, SimpleBench, MazeBench, PostTrainBench, Remote Labor Index, ProofBench. Not checked: APEX-Agents (the page refused the request) and WeirdML (its chart data could not be read).

**Name mapping added on 2026-12-22:** "Mistral 5 Flash" → "Mistral 5 Flash Preview" (its CritPt v2 score on Artificial Analysis equals Epoch's).

## B0. Refresh of 2026-12-17 (`code/run8.py`)

Every page was saved as served on 2026-12-17 into `captures/2026-12-17_pages/` and parsed from the page data. Chartography and AA-3D were also checked in a browser, because both had changed version. Best published setting per model, as before.

| Benchmark | Source | Notes / capture |
|---|---|---|
| FrontierCode 2.0 | https://cognition.com/frontiercode | Rescored board, whole table (best effort per model). `fc.html` |
| ARC-AGI-3 Standard; ARC-AGI-1/-2 for GPT-6.3 Astra | https://arcprize.org/leaderboard | `arc.html`. GPT-6.3 Astra: v1 98.5%, v2 95.8%, v3 83.0%. |
| Terminal-Bench 4.1 | https://www.tbench.ai/ | Full table, best effort per model. `tb.html` |
| HLE-Diamond | https://artificialanalysis.ai/evaluations/hle-diamond | `aa_hle.html` |
| MKA | https://artificialanalysis.ai/evaluations/mka | `aa_mka.html` |
| AA-3D v2.0 | https://artificialanalysis.ai/evaluations/aa-3d | `aa_3d.html`. The page says v2.0 replaces v1.0 and the Elo values are not comparable; GPT-6 Luna stays the anchor at 1000. |
| Chartography v1.1 | https://surgehq.ai/benchmarks/chartography | `chart.html`. The page is labelled v1.1; every model was re-run. |
| Riemann-bench | https://surgehq.ai/benchmarks/riemann-bench | `riem.html` |
| MathArena | https://matharena.ai/models | `ma.html`. Expected performance, best variant per model, models at 17% or above. |
| Context only | OpenAI GPT-6.3 Astra launch post https://openai.com/index/introducing-gpt-6-3-astra/; Google Gemini 4 Neon launch post | `oai63.html`, `neon.html`. Not fed into fits (leaderboard values are used instead). |

**Name mapping added on 2026-12-17:** "Qwen4 Max" → "Qwen4-Max", "Qwen4 35B A3B" → "Qwen4-35B-A3B", "Hy4" → "Tencent Hy4", "Amazon Ergo 1.0" / "Ergo 1.0" → "Amazon Ergo", "Muse Ember 1.0" → "Muse Ember", "Inkling Small 2" → "Inkling 2 Small", "GLM 5.4" → "GLM-5.4", "Nemotron 3 Ultra 550B A55B" → "Nemotron 3 Ultra". Ambiguous names ("DeepSeek V4 Flash", "DeepSeek V4 Pro" on Chartography) are left out.

## B. Benchmarks added in S2/S4 (not in Epoch's ECI set), as collected for 2026-11-18

| Benchmark | Source | Accessed | Notes / capture |
|---|---|---|---|
| FrontierCode 2.0 | Cognition leaderboard https://cognition.com/frontiercode | 2026-11-11 | `captures/2026-11-11_leaderboards/fc.html`. Pre-rescore scale; Cognition later rescored the board (Fable 50.2, Carbon 42.6), and the old scale is kept for consistency. |
| FrontierCode 2.0, GPT-6.2 Astra/Sol | OpenAI launch page chart: https://openai.com/index/introducing-gpt-6-2-astra-sol/ | 2026-11-17 (re-checked 2026-11-18) | `captures/2026-11-18_browser_extracts/openai_gpt62_chart_values.json` (Astra 0.442, Sol 0.438 at max effort) |
| ARC-AGI-3 Standard (and ARC-AGI-1/-2 rows for GPT-6.2) | ARC Prize leaderboard, "Leaderboard Breakdown": https://arcprize.org/leaderboard | 2026-11-11, 2026-11-17 | Values in `code/run2.py` (`arc3`) and `run4.py` (`arc_new`) |
| Terminal-Bench 4.1 | https://www.tbench.ai/ (4.1 table) | 2026-11-11, refreshed 2026-11-18 | `captures/2026-11-18_browser_extracts/tbench_4_1.txt`. No GPT-6.2 entries yet. |
| HLE-Diamond | Artificial Analysis evaluation pages (`hleDiamond` in the page's RSC payload); GPT-6.2 from AA's launch post https://x.com/ArtificialAnlys/status/2122750634210529569 | 2026-11-11, 2026-11-17 | `captures/2026-11-17_artificial_analysis/*.jpg` |
| MKA (Multimodal Knowledge Agent) | https://artificialanalysis.ai/evaluations/mka (`mkaClimbWsr`) | 2026-11-11, re-checked 2026-11-18 | No GPT-6.2 scores yet |
| AA-3D | Artificial Analysis 3D arena Elo (`aa3dElo`), converted to win-probability against GPT-6 Luna | 2026-11-11, 2026-11-17 | Elo and converted values in `data/external/aa_3d__elo.csv` |
| Chartography | Surge AI: https://surgehq.ai/benchmarks/chartography; Fable 5.2 (73.4) and Carbon (72.5) from Anthropic's Fable 5.2 launch table (no tools) | 2026-11-11, re-checked 2026-11-18 | `captures/2026-11-18_browser_extracts/surge_riemann_chartography.txt`, `anthropic_fable52_launch_excerpts.txt` |
| RoboDojo Sim | Anthropic Fable 5.2 launch page: https://www.anthropic.com/claude-fable-and-mythos-5-2 (internal runs, one harness; Argon from the RoboDojo chart) | 2026-11-11 | `captures/2026-11-18_browser_extracts/anthropic_fable52_launch_excerpts.txt` |
| Riemann-bench v1.1 | Surge AI: https://surgehq.ai/leaderboards/riemann-bench | 2026-11-11, re-checked 2026-11-18 | Same capture as Chartography. No Fable 5.2 / GPT-6.2 yet. |
| MathArena | https://matharena.ai/models (expected performance, best variant per model) | 2026-11-11, refreshed 2026-11-18 | `captures/2026-11-18_browser_extracts/matharena_models.txt`. Fable 5.2 and Carbon added 2026-11-13; no GPT-6.2 yet. |
| BenchCAD 2.1 Core | OpenAI launch page chart (GPT-6.2 Astra/Sol, GPT-6 Astra, GPT-6.1 Sol, Opus 5.5, Fable 5.2); Claude Fable 5.2 system card §8.13.2 (Fable 5.1 44.4, Opus 5.5 65.3, Fable 5.2 83.5 with tools; Sonnet 5.5 and Haiku 5.5 from Fig. 8.13.2.A) | 2026-11-17 | `captures/claude_fable_5.2_system_card/card.txt` (+ figure crops), `openai_gpt62_chart_values.json` |

## C. Rows used only in the 2026-11-11 runs (superseded)

Before Epoch published Fable 5.2 and Gemini 4 Carbon rows, `run.py` and `run2.py` added them by hand. The 2026-11-17 and 2026-11-18 Epoch snapshots contain these rows officially, so `run4.py` onward does not use the hand-added ones.

| Benchmark | Source | Capture |
|---|---|---|
| ARC-AGI-1/-2 | https://arcprize.org/leaderboard | — |
| FrontierSWE | https://www.frontierswe.com/ | — |
| ProofBench | https://www.vals.ai/benchmarks/proof_bench | — |
| DTBench | https://conceptualreasoning.ai/dtbench | `captures/2026-11-11_leaderboards/cri.csv`, `dt.html`, `dtbench*.js` |
| LMCA | https://conceptualreasoning.ai/lmca | `captures/2026-11-11_leaderboards/t.html` |
| Remote Labor Index, APEX-Agents | Launch-material values, later matched by Epoch's rows | — |

WeirdML data (`captures/2026-11-11_leaderboards/weird.json`, from https://htihle.github.io/weirdml.html) was captured for cross-checking WeirdML v3, which is already in Epoch's set.

## D. Vals AI (tested on 2026-11-18, not adopted)

| What | URL | Capture |
|---|---|---|
| Vals Index v2.2 (8 components, GDP-weighted) | https://www.vals.ai/benchmarks/vals_index | `captures/2026-11-18_browser_extracts/vals_index_v2_2.txt`, `data/external/vals_index_v2_2_components.csv` |
| Vals RSI Index | https://www.vals.ai/benchmarks/rsi_index | `captures/2026-11-18_browser_extracts/vals_rsi_index.txt` |

## E. Context sources (not fed into fits)

| What | Source | Capture |
|---|---|---|
| OpenAI GPT-6.2 launch page (other charts) | https://openai.com/index/introducing-gpt-6-2-astra-sol/ | `openai_gpt62_chart_values.json` (Agents' Last Exam, TB-Science, AA Index, Vals Science Index, …) |
| AA Intelligence Index v5.0.1 image at Fable 5.2 launch | Artificial Analysis | `captures/2026-11-10_artificial_analysis/` |

**Model name mapping**
- Source names are mapped to Epoch model names. Examples:
  - "Wonder" → "Muse Wonder"
  - "GLM 5.3" → "GLM-5.3"
  - "Qwen 3.8 Max 0902" → "Qwen3.8 Max (0902)"
  - "Inkling Small" → "Inkling-Small"
- Models not tracked by Epoch are left out of the fits: Gemini 4 Hydrogen, Wonder Full, Qwen 4 Max, Muse Ember, Hy4, MiMo, Step 5, Mercury 3, Copilot Fusion and others.
