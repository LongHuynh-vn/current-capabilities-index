# Results

All numbers are on the ECI scale and adjusted relative to Epoch (METHODOLOGY.md, section 4). Full tables for the current snapshot are in `results/final/`.

# Snapshot 2026-12-25 (current)

Code: `run10.py` (headline), `boot10.py` (bootstrap, leave-one-out, Epoch-set variants). Raw outputs: `results/original/res10.json`, `boot10_*.json`, `loo10.txt`, `repl10.json`. Relative-delta bias −0.500 (MAE 0.595, 22 models with official ECI > 163). No model is provisional, so the bias is not used in the table below.

**Correction, 2026-12-28.** Claude Opus 5.6's MathArena score (50.2) is left out, because 104 of its 212 runs there were refusals scored as zero (METHODOLOGY.md, section 5). Everything below was re-run without it. The first version of this snapshot (commit `62aad34`) had GPT-6.3 Astra 171.39, Opus 5.6 170.54 and Fable 5.2 170.44.

## 1. Headline: S4

64 benchmarks, 3,298 scores, 292 models. "Epoch" is the official ECI on 2026-12-25. Ranks and rank probabilities count public models only.

| # | Model | Epoch official | **S4** | Bootstrap median [5–95%] | P(holds this rank) | Benchmarks (Epoch set / S4) |
|---|---|---|---|---|---|---|
| 1 | Claude Opus 5.6 | 174.70 | **171.49** | 171.62 [168.37, 174.77] | 0.49 | 9 / 18 |
| 2 | GPT-6.3 Astra | 174.66 | **171.44** | 171.57 [168.28, 174.51] | 0.44 | 15 / 25 |
| 3 | Claude Fable 5.2 | 172.09 | **170.47** | 170.66 [168.12, 173.27] | 0.79 | 24 / 35 |
| 4 | GPT-6.2 Astra | 171.04 | **169.08** | 169.21 [166.76, 171.92] | 0.71 | 20 / 28 |
| 5 | Claude Sonnet 5.6 | 168.94 | 168.80 | 168.93 [166.36, 171.60] | 0.52 | 9 / 15 |
| 6 | Gemini 4 Neon | 170.89 | 168.53 | 168.71 [166.39, 171.21] | 0.42 | 22 / 31 |
| 7 | Gemini 4 Carbon | 169.61 | 168.32 | 168.51 [166.04, 170.91] | 0.54 | 21 / 30 |
| 8 | GPT-6.2 Sol | 169.33 | 168.21 | 168.48 [165.86, 170.76] | 0.44 | 19 / 29 |
| 9 | GPT-6 Astra | 169.43 | 167.81 | 168.02 [165.76, 170.31] | | 28 / 35 |
| 10 | Claude Opus 5.5 | 168.29 | 167.10 | 167.41 [164.97, 169.48] | | 25 / 34 |
| 11 | GPT-6.1 Sol | 168.00 | 167.06 | 167.24 [164.96, 169.36] | | 23 / 29 |
| 14 | Gemini Helium | 166.72 | 165.88 | 166.12 [163.68, 168.15] | | 9 / 15 |
| – | GPT-Ada (not public) | 177.25 | 174.55 | 175.01 [171.45, 178.31] | | 11 / 11 |

**Pairwise probabilities** (160 bootstrap resamples): Opus 5.6 > GPT-6.3 Astra 0.61; Opus 5.6 > Fable 5.2 0.86; GPT-6.3 Astra > Fable 5.2 0.81. First and second place are a near tie. Opus 5.6 holds #1 in 49% of resamples, GPT-6.3 Astra in 38% and Fable 5.2 in 12%.

**Why Opus 5.6 fell from 173.61 to 171.49.** On 2026-12-22 it was provisional, on 13 benchmarks. Epoch has now scored it (174.70; our estimate of Epoch's set was 175.9), and it gained four results in the added benchmarks (Riemann-bench, AA-3D, Chartography, DeepRSI) and one in Epoch's set (SimpleBench).

## 2. What DeepRSI v1.1 adds

| | with DeepRSI (S4) | without |
|---|---|---|
| Claude Opus 5.6 | 171.49 | 171.45 |
| GPT-6.3 Astra | 171.44 | 171.41 |
| Claude Fable 5.2 | 170.47 | 170.44 |

The ranking does not change. Fitted difficulty 152.9, slope 0.201, information at ECI 172 0.84 (×1000). Its Elo agrees well with the capability estimated from the other benchmarks (Pearson 0.91, Spearman 0.71, 8 models).

**The anchor choice matters.** The board fixes the starter code at 1000, and seven of the eight models beat it more than 96% of the time, so most of the spread between frontier models is squeezed into a few points. Measuring against a stronger reference would give DeepRSI more weight:

| Reference Elo | Information at 172 | GPT-6.3 Astra | Opus 5.6 | Fable 5.2 |
|---|---|---|---|---|
| **1000 (starter code, used)** | 0.8 | 171.44 | 171.49 | 170.47 |
| 1251 | 3.1 | 171.45 | 171.52 | 170.47 |
| 1449 | 7.5 | 171.41 | 171.65 | 170.44 |
| 1570 | 10.8 | 171.38 | 171.95 | 170.40 |
| 1694 | 14.3 | 171.31 | 172.42 | 170.37 |

With the strongest reference Opus 5.6 would lead by 1.1. We keep the board's own anchor: it is the rule already used for AA-3D, and any other reference would be our choice.

## 3. Sensitivity

| Scenario | #bench | GPT-6.3 Astra | Opus 5.6 | Fable 5.2 | Sonnet 5.6 | Helium | GPT-Ada (not public) | Astra − Opus 5.6 |
|---|---|---|---|---|---|---|---|---|
| O (Epoch's set, = official) | 59 | 174.66 | 174.70 | 172.09 | 168.94 | 166.72 | 177.25 | −0.04 |
| S2 (swaps only) | 55 | 171.35 | 171.96 | 170.40 | 168.43 | 165.74 | 174.35 | −0.61 |
| **S4** | 64 | 171.44 | 171.49 | 170.47 | 168.80 | 165.88 | 174.55 | **−0.05** |
| S5 (− 7 saturated) | 57 | 169.33 | 169.35 | 168.44 | 166.87 | 164.16 | 172.22 | −0.02 |
| S6 (− 5 near-saturated) | 52 | 170.44 | 170.33 | 169.62 | 168.46 | 166.36 | 172.71 | 0.11 |
| S4 − SpireClimb | 63 | 170.69 | 171.37 | 171.29 | 168.77 | 165.83 | 176.07 | −0.68 |

Opus 5.6 and GPT-6.3 Astra stay within 0.11 of each other in S4, S5 and S6. Opus 5.6 is first in S2, S4, S5 and without SpireClimb, GPT-6.3 Astra in S6.

## 4. What drives the GPT-6.3 Astra − Opus 5.6 gap

- **Leave-one-benchmark-out on Epoch's set** (raw gap −0.38): Chess Puzzles −2.22, SimpleQA Verified +1.47, SpireClimb −1.30, Mystery Game Puzzles +0.72, EBR-bench −0.70, CritPt v2 −0.60; the rest 0.34 or less.
- **The same check on S4** (raw gap −0.38): SpireClimb −0.64, RoboDojo Sim +0.58, Riemann-bench −0.34, FrontierCode 2.0 +0.34; the rest 0.27 or less. DeepRSI 0.00.

## 5. Information per benchmark at ECI ≈ 172 (S4 fit, ×1000)

Most informative: SpireClimb 23.7, ARC-AGI-3 17.2, RoboDojo Sim 13.5, MazeBench 11.0, BenchCAD 2.1 7.9, Furniture Assembly 7.5.

## 6. Changes to the added tables (2026-12-25)

| Benchmark | Change |
|---|---|
| DeepRSI v1.1 | New. Opus 5.6 1986.6, GPT-6.3 Astra 1793.9, Opus 5.5 1693.6, Fable 5.2 1690.3, Carbon 1648.7, Neon 1642.3, GPT-6.2 Sol 1570.4, Kimi K3.1 Pro 1250.7 (Elo). |
| MathArena | Full refresh, same 54 models. Opus 5.6 (50.2) is listed on the board but left out here. |
| AA-3D v2 | + Sonnet 5.6 1259, Opus 5.6 1246 (Elo). |
| Riemann-bench | + Opus 5.6 70.7. |
| Chartography v1.1 | + Opus 5.6 91.0; Fable 5.2 changed by Surge from 80.8 to 82.6. |
| FrontierCode 2.0, ARC-AGI-3, Terminal-Bench 4.1, HLE-Diamond, MKA | Re-read, no change for models in Epoch's data. |
| RoboDojo Sim, BenchCAD 2.1 | Unchanged. |

# Snapshot 2026-12-22 (previous)

Code: `run9.py` (headline), `boot9.py` (bootstrap, leave-one-out, Epoch-set variants). Raw outputs: `results/original/res9.json`, `boot9_*.json`, `loo9.txt`, `repl9.json`. Relative-delta bias −0.412 (MAE 0.512, 18 models with official ECI > 163).

## 1. Headline: S4

63 benchmarks, 3,273 scores, 292 models. "Epoch" is the official ECI on 2026-12-22. Models marked * are provisional: Epoch has not scored them, so S4 is the raw fit plus the bias (METHODOLOGY.md, section 4). Ranks and rank probabilities count public models only; GPT-Ada is invitation-only and therefore unranked.

| # | Model | Epoch official | **S4** | Bootstrap median [5–95%] | P(holds this rank) | Benchmarks (Epoch set / S4) |
|---|---|---|---|---|---|---|
| 1 | Claude Opus 5.6* | — | **173.61** | 173.68 [170.57, 177.83] | 1.00 | 8 / 13 |
| 2 | GPT-6.3 Astra | 174.75 | **171.49** | 171.79 [168.82, 175.14] | 0.84 | 15 / 24 |
| 3 | Claude Fable 5.2 | 172.11 | **170.41** | 170.71 [168.04, 173.59] | 0.84 | 24 / 34 |
| 4 | Claude Sonnet 5.6* | — | **169.28** | 169.48 [166.90, 172.48] | 0.76 | 8 / 13 |
| 5 | GPT-6.2 Astra | 171.07 | 169.02 | 169.27 [166.67, 172.31] | 0.79 | 20 / 28 |
| 6 | Gemini 4 Neon | 170.90 | 168.46 | 168.73 [166.27, 171.73] | 0.56 | 22 / 30 |
| 7 | Gemini 4 Carbon | 169.62 | 168.24 | 168.51 [166.19, 171.11] | 0.63 | 21 / 29 |
| 8 | GPT-6.2 Sol | 169.37 | 168.15 | 168.32 [165.97, 170.92] | | 19 / 28 |
| 9 | GPT-6 Astra | 169.43 | 167.73 | 168.03 [165.78, 170.37] | | 28 / 35 |
| 10 | Claude Opus 5.5 | 168.29 | 167.01 | 167.30 [165.03, 169.72] | | 25 / 33 |
| 11 | GPT-6.1 Sol | 168.02 | 166.99 | 167.24 [164.95, 169.57] | | 23 / 29 |
| 12 | Gemini Helium* | — | 166.21 | 166.47 [164.27, 168.85] | | 2 / 8 |
| – | GPT-Ada (not public) | 177.39 | 174.63 | 174.90 [171.81, 179.28] | | 11 / 11 |

**How solid is this?**
- Counting GPT-Ada, it would be #1 in 96% of resamples and Opus 5.6 #2.
- GPT-Ada has no score on any added benchmark, so its S4 value moves only because the scale around it moves.
- The bootstrap drops benchmarks a model already has. It does not price in scores that are still missing, so the provisional intervals are too narrow. SpireClimb, the most informative benchmark at the frontier, is missing for all three provisional models.
- On Epoch's own set, the rows available today would give Opus 5.6 about 175.9, Sonnet 5.6 about 169.4 and Gemini Helium about 166.1 (`O_est` in `res9.json`). Helium's estimate rests on two benchmarks.

**New models since 2026-12-17** (rank among 291 public models): Claude Opus 5.6* 1, Claude Sonnet 5.6* 4, Gemini Helium* 12, Mistral 5 Flash Preview 26, Mistral 5 Nano Preview 39, Muse Glimmer 1.5 55, Muse Glimmer 1.5 INT4 66, and 12 older models that Epoch added to its data. GPT-Ada is new too, but unranked.

## 2. Sensitivity

| Scenario | #bench | Opus 5.6* | GPT-6.3 Astra | Fable 5.2 | Sonnet 5.6* | Helium* | GPT-Ada (not public) | Astra − Fable |
|---|---|---|---|---|---|---|---|---|
| O (Epoch's set, = official) | 59 | — | 174.75 | 172.11 | — | — | 177.39 | 2.64 |
| S2 (swaps only) | 55 | 173.23 | 171.34 | 170.33 | 168.91 | 165.74 | 174.39 | 1.01 |
| **S4** | 63 | 173.61 | 171.49 | 170.41 | 169.28 | 166.21 | 174.63 | **1.08** |
| S5 (− 7 saturated) | 56 | 171.43 | 169.36 | 168.37 | 167.33 | 164.45 | 172.30 | 0.99 |
| S6 (− 5 near-saturated) | 51 | 172.28 | 170.44 | 169.52 | 168.90 | 166.25 | 172.77 | 0.92 |
| S4 − SpireClimb | 62 | 173.45 | 170.72 | 171.24 | 169.25 | 166.17 | 176.16 | −0.52 |

Opus 5.6 is the top public model in every scenario. GPT-6.3 Astra and Fable 5.2 swap places without SpireClimb.

## 3. What drives the GPT-6.3 Astra − Fable 5.2 gap

The gap views compare the top two public models that Epoch itself scores.

- **Leave-one-benchmark-out on Epoch's set** (raw gap +3.91): SpireClimb **−3.47**; every other benchmark moves the gap by 0.46 or less.
- **The same check on S4** (raw gap +2.34): SpireClimb −1.59; every other benchmark moves it by 0.31 or less.
- SpireClimb (GPT-6.3 Astra 66.2%, Fable 5.2 17.0%) explains most of Astra's lead. In raw fits no single benchmark flips the order; after the adjustment to Epoch's scale, dropping SpireClimb puts Fable 5.2 ahead by 0.52.

## 4. Information per benchmark at ECI ≈ 172 (S4 fit, ×1000)

Most informative: SpireClimb 23.5, ARC-AGI-3 16.9, RoboDojo Sim 12.8, MazeBench 11.0, BenchCAD 2.1 7.7, Furniture Assembly 7.4.

## 5. Changes to the added tables (2026-12-22)

| Benchmark | Change |
|---|---|
| FrontierCode 2.0 | + Opus 5.6 57.6 (new #1), Sonnet 5.6 52.1, Gemini Helium 37.0. |
| ARC-AGI-3 Standard | + Opus 5.6 86.6 (new #1), Sonnet 5.6 70.7. |
| Terminal-Bench 4.1 | + Gemini Helium 60.6. Opus 5.6 and Sonnet 5.6 are not on the public board and are left out. |
| HLE-Diamond | + Opus 5.6 75.9, Sonnet 5.6 65.7, Gemini Helium 64.7, Mistral 5 Flash 32.7, Muse Glimmer 1.5 24.7. |
| MKA | + Opus 5.6 57.50 (new #1), Gemini Helium 53.81, Sonnet 5.6 53.52. |
| Chartography v1.1 | + Gemini Helium 85.7. |
| Riemann-bench | + Gemini Helium 78.7, Gemini 4 Hydrogen 76.0. |
| RoboDojo Sim | + 6 models from Anthropic's Opus 5.6 launch table (Opus 5.6 82.2, GPT-6.3 Astra 75.5, Sonnet 5.6 59.6, GPT-6.2 Sol 53.2, Neon 44.2, Sonnet 5.5 37.6). |
| BenchCAD 2.1 | + Opus 5.6 91.4, Sonnet 5.6 82.0. |
| MathArena | Full refresh, 52 → 54 models (+ Mistral 5 Flash and Nano Preview). |
| AA-3D v2 | Unchanged. |

# Snapshot 2026-12-17

Code: `run8.py` (headline), `boot8.py` (bootstrap, leave-one-out, Epoch-set variants). Raw outputs: `results/original/res8.json`, `boot8_*.json`, `loo8.txt`, `repl8.json`. Relative-delta bias −0.545 (MAE 0.635, 17 models with official ECI > 163).

## 1. Headline: S4

63 benchmarks, 3,126 scores, 272 models. "Epoch" is the official ECI on 2026-12-17.

| # | Model | Epoch official | **S4** | Bootstrap median [5–95%] | P(holds this rank) |
|---|---|---|---|---|---|
| 1 | GPT-6.3 Astra | 175.08 | **171.87** | 172.08 [169.55, 175.16] | 0.93 |
| 2 | Claude Fable 5.2 | 172.06 | **170.65** | 170.94 [168.21, 173.94] | 0.93 |
| 3 | GPT-6.2 Astra | 170.54 | **168.59** | 168.79 [166.17, 171.86] | 0.51 |
| 4 | Gemini 4 Neon | 170.48 | **168.55** | 168.79 [166.19, 171.81] | 0.48 |
| 5 | Gemini 4 Carbon | 168.64 | 167.40 | 167.61 [165.41, 170.14] | |
| 6 | GPT-6 Astra | 168.71 | 167.23 | 167.49 [165.30, 169.86] | |
| 7 | GPT-6.1 Sol | 167.90 | 167.00 | 167.21 [165.03, 169.44] | |
| 8 | GPT-6.2 Sol | 168.18 | 166.94 | 167.07 [164.82, 169.61] | |
| 9 | Claude Opus 5.5 | 167.79 | 166.72 | 166.94 [164.76, 169.27] | |
| 10 | Gemini 4 Argon | 166.10 | 165.57 | 165.74 [163.69, 167.97] | |
| 11 | GPT-6.1 Terra | 166.77 | 165.19 | 165.37 [163.30, 167.75] | |
| 12 | Claude Fable 5.1 | 166.05 | 164.87 | 165.05 [163.00, 167.11] | |
| 13 | Gemini 4 Hydrogen | 165.58 | 164.74 | 164.91 [163.18, 166.86] | |
| 14 | Claude Sonnet 5.5 | 165.74 | 164.71 | 164.84 [162.83, 167.15] | |

**Pairwise probabilities** (160 bootstrap resamples): GPT-6.3 Astra > Fable 5.2 0.93; Fable 5.2 > GPT-6.2 Astra 1.00; GPT-6.2 Astra > Gemini 4 Neon 0.51; Neon > Carbon 0.98; GPT-6.2 Sol > GPT-6 Astra 0.16.

**Benchmark counts** (Epoch set / S4): GPT-6.3 Astra 11 / 21, Fable 5.2 24 / 34, GPT-6.2 Astra 20 / 28, Gemini 4 Neon 21 / 28, GPT-6.2 Sol 19 / 27, Carbon 21 / 29.

**New models since 2026-11-18** (S4 rank of 272): GPT-6.3 Astra 1, Gemini 4 Neon 4, GPT-6.2 Sol 8 (first official rows), Gemini 4 Hydrogen 13, Muse Ember 1.1 22, Qwen4-Max 24, Tencent Hy4 26, Inkling 2 Small 30, Muse Ember 33, GLM-5.4 42, Amazon Ergo 49, Inkling 2 Mini 75, Qwen4-35B-A3B 76, Gemma 4 31B IT QAT 103, Doubao Seed 1.8 108.

## 2. Sensitivity

| Scenario | #bench | GPT-6.3 Astra | Fable 5.2 | GPT-6.2 Astra | Gemini 4 Neon | Carbon | Astra − Fable |
|---|---|---|---|---|---|---|---|
| O (Epoch's set, = official) | 59 | 175.08 | 172.06 | 170.54 | 170.48 | 168.64 | 3.02 |
| S2 (swaps only) | 55 | 171.71 | 170.51 | 168.49 | 168.68 | 167.49 | 1.19 |
| **S4** | 63 | 171.87 | 170.65 | 168.59 | 168.55 | 167.40 | **1.22** |
| S5 (− 7 saturated) | 56 | 169.79 | 168.58 | 166.57 | 166.52 | 165.49 | 1.21 (P = 0.95) |
| S6 (− 5 near-saturated) | 51 | 170.91 | 169.91 | 168.23 | 168.37 | 167.22 | 1.00 |
| S4 − SpireClimb | 62 | 171.83 | 171.44 | 168.31 | 167.69 | 167.25 | 0.39 |

GPT-6.3 Astra is #1 and Fable 5.2 #2 in every scenario. GPT-6.2 Astra and Neon swap places between scenarios; they are within 0.2 points everywhere except S4 − SpireClimb.

## 3. Why Epoch's lead is bigger

- **Epoch's reading:** GPT-6.3 Astra 175.08 [171.10–179.63] on 11 benchmarks, Fable 5.2 172.06 [168.99–175.57] on 24.
- **Our replication of Epoch's set** (raw fit): gap +2.78.
- **Leave-one-benchmark-out on Epoch's set** (raw gap +2.79):

| Benchmark removed | Gap change |
|---|---|
| SpireClimb | **−1.88** (Fable 5.2 scores 17.0%; GPT-6.3 Astra has no score) |
| EBR-bench | −0.97 (Astra 100%, Fable 90.5%) |
| Mystery Game Puzzles | −0.78 |
| Chess Puzzles | −0.24 |
| SimpleQA Verified | +0.66 |
| Furniture Assembly | +1.05 |
| All others | between −0.2 and +0.6 |

- **The same check on S4** (raw gap +0.99): SpireClimb −0.83, MathArena −0.49, EBR-bench −0.33; FrontierCode 2.0 +0.29 is the largest move the other way. No single benchmark flips the order.

## 4. Information per benchmark at ECI ≈ 172 (S4 fit, ×1000)

Most informative: SpireClimb 17.1, ARC-AGI-3 16.9, RoboDojo Sim 11.8, MazeBench 9.4 (new Epoch benchmark), Furniture Assembly 7.3, BenchCAD 2.1 7.2. Saturated benchmarks stay below 2.

## 5. Changes to the added tables (2026-12-17)

| Benchmark | Change |
|---|---|
| FrontierCode 2.0 | Whole table from Cognition's rescored board (32 models). |
| ARC-AGI-3 Standard | + GPT-6.3 Astra 83.0, Inkling 2 Small 0.3. |
| Terminal-Bench 4.1 | Full refresh, 40 → 52 models (GPT-6.3 Astra 68.2 is #1 among Epoch-tracked models). |
| HLE-Diamond | + 10 models (GPT-6.3 Astra 73.9, Neon 71.3, Hydrogen 58.8, ...). |
| MKA | + GPT-6.3 Astra 55.82, GPT-6.2 Astra 52.67, Neon 56.48. |
| AA-3D v2 | Replaces AA-3D v1.0 (20 models; GPT-6.3 Astra Elo 1360). |
| Chartography v1.1 | Replaces v1.0 (39 models; GPT-6.3 Astra 92.3). |
| Riemann-bench | + 9 models (Neon 87.2, GPT-6.2 Sol 84.0, Fable 5.2 83.2, GPT-6.3 Astra 80.0, ...). |
| MathArena | Full refresh, 45 → 52 models; MathArena re-estimated every score (GPT-6.3 Astra 97.7, Fable 5.2 74.1). |
| RoboDojo Sim, BenchCAD 2.1 | Unchanged. |

# Snapshot 2026-11-18

Code: `run6.py`, `boot6.py`, `s6.py`, `boot5.py loo`, `run7.py`. Tables: `data/external/2026-11-18/`.

## 1. Headline: S4 (agreed standard)

61 benchmarks. "Epoch" is the official ECI on 2026-11-18.

| # | Model | Epoch official | **S4** | Bootstrap median [5–95%] | P(holds this rank) |
|---|---|---|---|---|---|
| 1 | Claude Fable 5.2 | 173.50 | **172.57** | 172.71 [170.30, 177.46] | 0.93 |
| 2 | GPT-6.2 Astra | 174.17 | **171.27** | 171.63 [169.18, 175.83] | 0.93 |
| 3 | Gemini 4 Carbon | 169.78 | **169.32** | 169.52 [167.45, 173.49] | 0.79 |
| 4 | GPT-6.2 Sol | — | **169.07** | 169.42 [167.21, 173.18] | 0.77 |
| 5 | GPT-6 Astra | 169.20 | 168.33 | 168.61 [166.55, 172.53] | 0.64 |
| 6 | Claude Opus 5.5 | 168.70 | 168.15 | 168.48 [166.21, 172.18] | |
| 7 | GPT-6.1 Sol | 168.63 | 168.09 | 168.35 [166.43, 171.80] | |
| 8 | Gemini 4 Argon | 166.57 | 166.61 | | |
| 9 | GPT-6.1 Terra | 167.72 | 166.29 | | |
| 10 | Claude Fable 5.1 | 167.09 | 166.14 | | |
| 11 | Claude Sonnet 5.5 | 166.59 | 165.92 | | |
| 12 | Claude Opus 5 | 164.74 | 163.97 | | |

**Pairwise probabilities** (160 bootstrap resamples):

| Comparison | Probability |
|---|---|
| Fable 5.2 > GPT-6.2 Astra | 0.93 |
| GPT-6.2 Astra > Carbon | 1.00 |
| GPT-6.2 Sol > Carbon | 0.21 |
| GPT-6.2 Sol > GPT-6 Astra | 0.98 |

**Benchmark counts in S4:**

| Model | Benchmarks |
|---|---|
| Fable 5.2 | 30 |
| GPT-6.2 Astra | 17 |
| Carbon | 22 |
| GPT-6.2 Sol | 6 (low coverage) |
| GPT-6 Astra | 34 |
| Opus 5.5 | 31 |

## 2. Sensitivity

| Scenario | #bench | Fable 5.2 | GPT-6.2 Astra | Carbon | GPT-6.2 Sol | Fable − Astra |
|---|---|---|---|---|---|---|
| S2 (swaps only) | — | 171.58 | 170.60 | 168.60 | 168.09 | 0.98 |
| **S4** | 61 | 172.57 | 171.27 | 169.32 | 169.07 | **1.30** |
| S5 (− 7 saturated) | 54 | 170.37 | 169.01 | 167.27 | 167.14 | 1.36 (P = 0.94) |
| S6 (− 5 near-saturated) | 49 | 172.76 | 171.44 | 169.75 | 169.71 | 1.32 |
| S4 − SpireClimb | 60 | 172.92 | 170.66 | 169.27 | 168.99 | 2.26 |

The top-4 order is identical in every scenario. Level shifts between S4, S5 and S6 come from re-anchoring (METHODOLOGY.md, section 4).

## 3. Why Epoch shows GPT-6.2 Astra at #1

- **Epoch's own reading:** Epoch lists Astra 174.17 [170.29–178.58] on 11 benchmarks and Fable 5.2 173.50 [170.09–177.36] on 21. Its model page calls this "tied".
- **Our replication of Epoch's set:** the gap is +1.48 (Epoch: +0.67), and a 20%-drop bootstrap gives P(Astra > Fable) = 0.84.
- **Leave-one-benchmark-out:** the change in the Astra − Fable gap when each benchmark is removed from Epoch's official set.

| Benchmark removed | Gap change |
|---|---|
| SpireClimb | **−2.63** (Fable goes ahead) |
| Mystery Game Puzzles | −0.53 |
| FrontierSWE | −0.27 |
| EBR-bench | −0.16 |
| Furniture Assembly | +0.54 |
| MirrorCode | +1.30 (Fable has no MirrorCode score) |
| All others | between −0.1 and +0.4 |

- **SpireClimb** (Slay the Spire 1 and 2 at max difficulty, played through a computer-use harness) has 10 models scored. GPT-6.2 Astra gets 41.3%, Fable 5.2 15.3% and Opus 5.5 5.8%. Epoch itself notes that the games may be training targets for labs.

## 4. Information per benchmark at ECI ≈ 172 (S4 fit, ×1000)

- **Saturated:**
  - OTIS 0.02
  - GPQA 0.12
  - DTBench 0.28
  - ARC-AGI-2 0.47
  - FrontierMath T1-3 0.66
  - ProofBench 0.68
  - FrontierMath T4 1.86
- **Flat** (low slope, so little information even though not saturated):
  - MKA 0.52
  - PostTrainBench 0.63
- **Most informative:**
  - ARC-AGI-3 18–19.5
  - RoboDojo 9.6
  - Furniture 8.2
  - BenchCAD 7.2
  - WeirdML v3 5.5
  - SpireClimb 4.7
  - EBR 4.8

## 5. Vals AI tests (not adopted)

| Variant | Fable 5.2 | GPT-6.2 Astra | Carbon | GPT-6.2 Sol | Gap |
|---|---|---|---|---|---|
| S4 | 172.57 | 171.27 | 169.32 | 169.07 | 1.30 |
| + Vals Index v2.2 | 172.37 | 170.99 | 169.16 | 168.86 | 1.38 |
| + 6 Vals components | 171.46 | 169.86 | 168.46 | 168.01 | 1.60 |
| + Code Migration only | 172.34 | 170.99 | 169.12 | 168.97 | 1.35 |
| + Vals RSI Index | 172.51 | 171.06 | 169.21 | 168.99 | 1.45 |

## 6. Validation and history

| Date | What | Key numbers |
|---|---|---|
| 2026-11-11 | Fable 5.2 and Carbon added from launch data, before Epoch had them (`run.py`, `run2.py`, `run3.py`, `go3.py`, `boot*.py`) | Our Epoch-style estimate: Fable 5.2 173.4, Carbon 169.9. Epoch's later official values: 173.62 and 169.78. S2: Fable 171.66, Carbon 169.07. S4: Fable 172.58, Carbon 169.86. Fable #1 in all bootstrap draws. |
| 2026-11-17 | GPT-6.2 pre-release estimate from Epoch raw scores (`run4.py`, `boot4.py`) | E0: Astra 173.67 vs Fable 173.59, P(A > F) = 0.58. S4: Fable 172.54, Astra 171.91, Carbon 169.36, Sol 169.23, P(A > F) = 0.07. The OpenAI GPT-6.2 system card mentions Epoch's pre-release ECI of 174. |
| 2026-11-18 | Official GPT-6.2 Astra rows published (`run5`–`run7`, `boot5`, `boot6`, `s6`) | Official: Astra 174.17, Fable 173.50. The 2026-11-17 estimate missed the SpireClimb row, which explains most of the 0.5 gap. Final S4 is in section 1. MathArena (Fable 5.2, Carbon) and TB 4.1 (low end) were refreshed. |
