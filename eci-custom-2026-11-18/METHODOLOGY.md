# Methodology and formulas

This is an independent re-implementation of the Epoch Capabilities Index (ECI) idea, extended with newer benchmarks. It is not Epoch's code. Epoch's official method is described in *A Rosetta Stone for AI Benchmarks* and on https://epoch.ai/data/eci-documentation.

## 1. Measurement model (2-parameter logistic IRT)

Every observation is a triple (model *m*, benchmark *b*, performance *y* in [0, 1]).

```
p(m, b) = sigmoid( a_b * (C_m - D_b) ),   sigmoid(z) = 1 / (1 + e^(-z))
```

- `C_m`: latent capability of model *m*
- `D_b`: difficulty of benchmark *b*, on the same scale as capability
- `a_b > 0`: slope (discrimination) of benchmark *b*, parameterised as `a_b = exp(log_a_b)`

## 2. Estimation (`code/fit.py`)

Non-linear least squares with `scipy.optimize.least_squares` (method `trf`, `max_nfev=2000`, all parameters initialised at 0). Residual vector:

```
r = [ p(m,b) - y(m,b)  for every observation ]
  ++ sqrt(lam) * [ log_a_b for every benchmark ]        # shrinks slopes toward 1
  ++ sqrt(lam) * [ 0.01 * C_m for every model ]          # very weak prior on capability
lam = 0.01
```

Performances are clipped to [0, 1]. Epoch's official fit is Bayesian and uses its own priors, so raw values differ slightly. That is why section 4 is needed.

## 3. Anchoring to the ECI scale

The latent scale is fixed by two anchors, as in Epoch's ECI: Claude 3.5 Sonnet = 130 and GPT-5 = 150.

```
s      = 20 / (C_GPT5 - C_Sonnet35)
ECI_m  = 130 + (C_m - C_Sonnet35) * s
D_b(ECI)          = 130 + (D_b - C_Sonnet35) * s
slope per ECI pt  = a_b / s
```

## 4. Relative-delta adjustment (how scenario scores are reported)

Our least-squares fit does not reproduce Epoch's numbers exactly. On the frontier its mean absolute error is about 0.5. To remove that offset, every scenario is reported relative to a **base fit on Epoch's own official dataset**:

```
base   = ECI from fitting Epoch's official data only (the data/epoch_<date> folder of that snapshot)
X      = ECI from fitting scenario X

adj_X(m) = ECI_official(m) + ( X(m) - base(m) )      if Epoch publishes an official ECI for m
adj_X(m) = X(m) + bias                               otherwise ("provisional": GPT-6.2 Sol on 2026-11-18; Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium on 2026-12-22)
bias     = mean over models with official ECI > 163 of ( ECI_official - base )
         = -0.500  (MAE 0.595, n = 22; 2026-12-25; no provisional models)
         = -0.412  (MAE 0.512, n = 18; 2026-12-22)
         = -0.545  (MAE 0.635, n = 17; 2026-12-17)
         = -0.402  (MAE 0.544, n = 14; 2026-11-18)
```

So a scenario number says: "Epoch's official score, shifted by how much our benchmark changes move this model."

**Level shifts.** Removing benchmarks that link old and new models (for example the saturated ones in S5) changes how the two anchors stretch the scale. The whole table then moves by about 1–2 points. Compare **ranks and gaps** across scenarios, not absolute levels.

## 5. Scenarios

| Name | Definition | Status |
|---|---|---|
| O / E0 | Epoch's official dataset only (reproduces Epoch) | reference |
| S2 | O + rows Epoch lacks (ARC for GPT-6.2 on 2026-11-18 and GPT-6.3 Astra on 2026-12-17; the provisional models' rows on 2026-12-22), with outdated versions removed and replaced (see below) | intermediate |
| **S4** | **S2 + new benchmarks (HLE-Diamond, MKA, AA-3D, Chartography, RoboDojo Sim, Riemann-bench, MathArena, BenchCAD 2.1); since 2026-12-17 AA-3D v2 and Chartography v1.1; since 2026-12-25 also DeepRSI v1.1** | **headline / agreed standard** |
| S5 | S4 minus 7 saturated benchmarks | sensitivity |
| S6 | S5 minus 5 near-saturated benchmarks | sensitivity |
| S4 − SpireClimb | S4 without SpireClimb | sensitivity |
| S4 + Vals … | S4 + Vals Index / its components / Vals RSI Index | tested, **not adopted** |

**Removed in S2 as outdated versions:**
- FrontierCode 1.1
- WeirdML v2
- ARC-AGI-1
- Terminal-Bench 2.0
- OSWorld (1.0)
- FrontierMath-2025-02-28-Private
- FrontierMath-Tier-4-2025-07-01-Private

**Added in S2 as their replacements:**
- FrontierCode 2.0
- ARC-AGI-3 Standard
- Terminal-Bench 4.1

**Saturated benchmarks dropped in S5** (best frontier score 96–100%):
- ARC-AGI-2
- DTBench
- FrontierMath Tier 4 v2
- FrontierMath Tiers 1-3 v2
- GPQA Diamond
- OTIS Mock AIME 2024-2025
- ProofBench

**Near-saturated benchmarks additionally dropped in S6** (best frontier score ≥ ~92%):
- Mystery Game Puzzles
- EBR-bench
- MirrorCode
- SimpleQA Verified
- SimpleBench

**Decision (2026-11-18):** S4 is the standard. Saturated benchmarks stay in, because S5 and S6 leave the top ranking unchanged and dropping benchmarks thins coverage for models with few scores. Vals Index is not added (section 9).

**Decision (2026-12-17):** a benchmark that publishes a new version and re-runs its models is replaced whole; versions are never mixed inside one benchmark (AA-3D v1.0 → v2.0, Chartography v1.0 → v1.1, and FrontierCode 2.0 moved to Cognition's rescored board). Epoch's new benchmarks (CritPt v2, MazeBench) enter every scenario through Epoch's data.

**Decision (2026-12-22):** a major model released since the last snapshot enters as *provisional* before Epoch scores it, if it has at least 8 benchmark scores in S4. Its rows on Epoch's benchmarks come only from Epoch's own published runs or from the public boards Epoch reads. Scores that exist only in a vendor's launch table are used only when that table matches the numbers we already have for the other models: RoboDojo Sim and BenchCAD 2.1 do, Terminal-Bench 4.1 does not (Opus 5.5 is 69.2 there and 65.8 on tbench.ai). Once Epoch publishes a model, Epoch's rows replace the provisional ones.

**Decision (2026-12-22), public models only:** the headline ranking, the rank probabilities and the gap views count public models. A model that Epoch lists as "Limited access" (GPT-Ada) stays in the fit, because its scores still help place the benchmarks: leaving it out moves the other top models by 0.07 or less. It gets no public rank (`rank_S4_public` is empty in `leaderboard_all_models.csv`; `rank_S4` still counts every model), and the site hides it unless "Public only" is turned off.

**Decision (2026-12-25), DeepRSI v1.1 is added to S4.**
- **For:** Artificial Analysis runs it independently of the labs, on private verifiers, with reward hacks scored 0. It covers long machine-learning research work (up to 48 hours per task) that no other S4 benchmark covers. It is a single benchmark, not a composite, and its order agrees with the rest of the fit (section 6 of this file for the transform, `RESULTS.md` for the numbers).
- **Against:** 13 tasks, one run per model, no published error bars, and only 8 of its 11 models are in Epoch's data. BenchCAD 2.1 and RoboDojo Sim are similarly thin (11 models each).
- **Difference from the Vals RSI Index**, which stays out: that one is a composite of four tasks with a floor effect.
- **Effect:** 0.04 points or less on the top models, no change in the ranking. This depends on using the board's own anchor. Against a reference model at Elo 1694, Opus 5.6's lead over GPT-6.3 Astra would grow from 0.05 to 1.1 (`RESULTS.md`, 2026-12-25, section 2).

The same snapshot replaces the provisional rows of Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium with Epoch's own.

**Decision (2026-12-28), Claude Opus 5.6's MathArena score is left out.** The index measures what a model can do, and this score mostly counts refusals.
- **Evidence:** MathArena lists Opus 5.6 at 50.2%. In its published traces, 104 of the 212 runs are marked "Refused" (ArXivMath October 23 of 47 and November 22 of 49, BrokenArXiv October 29 of 54 and November 30 of 62). The refusals scored zero, and the other 108 runs earned about 107 points. Fable 5.2 has no refusals on the same 96 ArXivMath problems.
- **Cause:** Anthropic's system card (section 1.5) says the cryptanalysis classifiers were widened for Opus 5.6 and often block number theory, and sometimes algebraic geometry and combinatorics.
- **Not replaced by the vendor's number:** without safeguards, Anthropic reports 92.9% (no tools) and 96.4% (with tools) on ArXivMath November (section 8.8). That is its own setup, covers one of the four problem sets, and the card says it is not directly comparable with MathArena's board.
- **Rule:** a published score is left out for refusals only when the benchmark's own records show that refusals decided it. Such scores are listed in `EXCLUDED` in `run10.py`.
- **Effect:** Opus 5.6 170.54 → 171.49; every other top model moves by 0.06 or less. It goes from second place to a near tie for first.
- **Limit:** users of the public API do get these refusals, so the index overstates what Opus 5.6 delivers on such problems.

## 6. Score transforms

| Input | Transform used as `y` |
|---|---|
| Percent scores | `score / 100` |
| AA-3D Elo (v1.0, and v2.0 since 2026-12-17) | Win probability against GPT-6 Luna, which both versions fix at Elo 1000: `y = 1 / (1 + 10^((1000 - Elo)/400))` |
| DeepRSI v1.1 Elo (since 2026-12-25) | Same formula. The board fixes the unmodified starter code at Elo 1000, so `y` is the probability of beating the starter code. Most frontier models sit above 0.96, so the benchmark says little about their order. |
| Vals RSI Index (0–1 log-anchored index) | Used as-is (stored ×100, divided by 100). This is not a pass rate, which partly explains its flat fitted slope. |
| ARC Prize scores for provisional models (2026-12-22) | Divided by 0.985, because Epoch now rescales every ARC-AGI-1/-2 score that way |
| Epoch-internal raw scores (the 2026-11-17 *pre-release* GPT-6.2 estimate in `run4.py`; Claude Opus 5.6 and Sonnet 5.6 in `run9.py`) | Per-benchmark linear map `y = k*x + c`, fitted on pairs with raw ≥ 0.5 and ECI performance < 0.999, then clipped to [0, 1]. Example maps: GPQA `(x-0.245)/0.725`, Furniture `(x-0.3)/0.7`, Chess `1.0522x - 0.0522`, Mystery `1.1016x - 0.1016`. Superseded on 2026-11-18 by Epoch's official rows. |

## 7. Bootstrap (`code/boot10.py`; `boot9.py` for 2026-12-22, `boot8.py` for 2026-12-17, `boot6.py` for 2026-11-18)

- For each resample, drop a random 20% of benchmarks, refit, and apply the adjustment from section 4. Seeds are 1–4 with 40 resamples each, for 160 resamples in total.
- Reported per model: median, 5th and 95th percentile, and how often the model holds each rank. Ranks are counted within the tracked models in `KEYS` (28 on 2026-12-25 and 2026-12-22, 24 on 2026-12-17, 18 on 2026-11-18).
- One S4 resample on 2026-12-22 (seed 4, number 8) hit a LAPACK SVD failure and was refit from a slightly shifted starting point.
- Reported per pair of models: the share of resamples in which one scores above the other.

## 8. Diagnostics

**Fisher information at the frontier** (`run6`/`run7` diagnostics, ×1000 in the tables):

```
I_b(172) = a_b^2 * p * (1 - p),   p = sigmoid(a_b * (172 - D_b)),   a_b in per-ECI-point units
```

Saturated benchmarks carry about 0.02–1.9 at ECI 172, whereas ARC-AGI-3 carries about 18–19. This is why dropping them barely changes the ranking.

**Leave-one-benchmark-out** (`boot10.py loo`; `boot9.py loo` for 2026-12-22, `boot8.py loo` for 2026-12-17, `boot5.py loo` for 2026-11-18): refit without each benchmark that either of the two compared models has, and record how their gap changes. On 2026-12-25 the pair is GPT-6.3 Astra − Claude Opus 5.6; Chess Puzzles moves the gap most on Epoch's set (−2.22) and SpireClimb on S4 (−0.64). On 2026-12-22 the pair is GPT-6.3 Astra − Fable 5.2, the top two public models Epoch itself scores; SpireClimb moves the gap most (−3.47 on Epoch's set, −1.59 on S4). On 2026-12-17 (GPT-6.3 Astra − Fable 5.2) this is run on Epoch's set and on S4; SpireClimb moves the gap most in both (−1.88 and −0.83). On 2026-11-18 (GPT-6.2 Astra − Fable 5.2, Epoch's set) SpireClimb moved it by −2.63.

**Correlation with official ECI** (Vals components, models with ECI > 150): HLAB 0.00, Tax 0.20, Legal Research 0.38, Finance Agent 0.58, EMB 0.68, Vibe Code 0.63, Code Migration 0.86, TB 4.0 0.86, Vals Index 0.83, RSI 0.81.

## 9. Why Vals Index was not added

- **Composite, not a single benchmark.** It is a GDP-weighted average of 8 benchmarks, with finance at about 52%. The IRT model assumes each item is one benchmark.
- **Overlap.** It contains Terminal-Bench 4.0, and S4 already has TB 4.1.
- **Weak link to general capability.** The legal and tax components barely track general capability: correlation with ECI ≤ 0.38 and information at the frontier of about 0.2.
- **Unstable definition.** It went through three versions (v2, v2.1, v2.2) between August and October 2026.
- **Effect on the ranking.**

  | Variant | Top-4 order | Fable − Astra gap |
  |---|---|---|
  | + Vals Index | unchanged | 1.38 |
  | + 6 components | unchanged | 1.60 |
  | + Code Migration only | unchanged | 1.35 |
  | + RSI Index | unchanged | 1.45 |

- **Best single candidate:** Code Migration v1.1 (correlation 0.86, no overlap with S4).
- **RSI Index:** kept as a separate tracker. It has only four tasks, scores rounded to two decimals, and a floor effect on the post-training task.

## 10. Known limitations

- **Source mixing.** Vendor-reported and third-party scores are mixed. Effort settings differ: the best published setting is used.
- **FrontierCode 2.0 scale.** Since 2026-12-17 every model comes from Cognition's rescored board. On 2026-11-18 the table used the pre-rescore scale, while the GPT-6.2 values taken from OpenAI's chart were on the new one.
- **RoboDojo Sim.** These are Anthropic-internal runs (11 models since 2026-12-22). Anthropic points to setup differences between models in its system card.
- **Thin coverage of new models.** On 2026-12-25 Claude Opus 5.6 has 18 benchmarks in S4, and Sonnet 5.6 and Gemini Helium 15 each. None has a SpireClimb score. The bootstrap does not cover scores that are still missing, so their real uncertainty is wider than the interval shown. Opus 5.6 fell by 2.1 points when it went from 13 to 18 benchmarks.
- **Refusals elsewhere.** The filters behind Opus 5.6's MathArena refusals may also have lowered its Riemann-bench score (70.7). We found no evidence either way, so that score stays in.
- **DeepRSI v1.1.** 13 tasks, one run per model, no published error bars, 8 usable models.
- **GPT-Ada coverage.** GPT-Ada has 11 benchmarks, all from Epoch's set, and none of the added ones.
- **Models missing from Epoch.** Models on the leaderboards but not in Epoch's data (for example DeepSeek V4.1 Flash 1214, MiniMax-M4, Copilot Fusion) are left out unless they enter as provisional (section 5).
- **HLE-Diamond page subset.** Artificial Analysis now shows only some models on the page. Models no longer shown keep their 2026-11-11/17 values; values for models still shown are unchanged.
- **Bootstrap scope.** The bootstrap resamples benchmarks, not tasks within a benchmark. The intervals therefore show sensitivity to benchmark choice, not sampling noise inside each benchmark.
