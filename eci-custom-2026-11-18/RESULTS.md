# Results (snapshot 2026-11-18)

All numbers are on the ECI scale and adjusted relative to Epoch (METHODOLOGY.md, section 4). Full tables are in `results/final/`.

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
