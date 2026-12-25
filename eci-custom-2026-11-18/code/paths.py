"""Central path configuration. Run every script from inside the code/ directory."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP1 = os.path.join(ROOT, 'data', 'epoch_2026-11-11') + os.sep   # Epoch snapshot used on 2026-11-11 (pre GPT-6.2)
EP2 = os.path.join(ROOT, 'data', 'epoch_2026-11-17') + os.sep   # Epoch snapshot 2026-11-17 (Fable 5.2 + Carbon included)
EP3 = os.path.join(ROOT, 'data', 'epoch_2026-11-18') + os.sep   # Epoch snapshot 2026-11-18 (adds official GPT-6.2 Astra rows)
EP4 = os.path.join(ROOT, 'data', 'epoch_2026-12-17') + os.sep   # Epoch snapshot 2026-12-17 (GPT-6.3 Astra, Gemini 4 Neon, CritPt v2, MazeBench)
EP5 = os.path.join(ROOT, 'data', 'epoch_2026-12-22') + os.sep   # Epoch snapshot 2026-12-22 (GPT-Ada, Mistral 5; raw/ has Epoch's first Opus 5.6 / Sonnet 5.6 runs)
EP6 = os.path.join(ROOT, 'data', 'epoch_2026-12-25') + os.sep   # Epoch snapshot 2026-12-25 (Opus 5.6, Sonnet 5.6 and Gemini Helium now scored by Epoch)
OUT = os.path.join(ROOT, 'results', 'rerun') + os.sep          # where re-runs write their outputs
os.makedirs(OUT, exist_ok=True)
