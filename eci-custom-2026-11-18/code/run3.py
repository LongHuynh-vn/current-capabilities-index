import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
from run2 import *
import math
hle_d={F:80.2,C:69.1,'Claude Opus 5.5':67.9,'GPT-6 Astra':63.8,'GPT-6.1 Sol':58.8,'Claude Sonnet 5.5':53.3,'GPT-6.1 Terra':47.3,
       'Claude Fable 5.1':60.1,'Kimi K3.1 Pro':37.3,'Muse Wonder':39.0,'Claude Haiku 5.5':29.6,'Grok 4.7':23.2,'Qwen3.8 Max (0902)':24.0,
       'DeepSeek V4.1 Flash 1017':25.3,'GLM-5.3':17.9,'Gemini 3.8 Flash':33.1,'GPT-6 Luna':22.2,'Mistral Large 4':17.3,'Qwen 3.8 27B':15.3,'Beam 1.0':12.8}
mka={F:56.56,C:54.34,'Claude Opus 5.5':53.01,'GPT-6 Astra':50.24,'GPT-6.1 Sol':47.72,'Claude Sonnet 5.5':51.99,'GPT-6.1 Terra':43.76,
     'Gemini 4 Argon':51.26,'Kimi K3.1 Pro':43.86,'Muse Wonder':47.49,'Claude Haiku 5.5':40.96,'Grok 4.7':40.14,'Qwen3.8 Max (0902)':37.43,
     'DeepSeek V4.1 Flash 1017':38.54,'Gemini 3.8 Flash':35.27,'GPT-6 Luna':36.75,'GLM-5.3-Flash':36.24,'Mistral Large 4':35.06}
elo3d={F:1271,'Claude Opus 5.5':1202,'GPT-6 Astra':1168,'GPT-6.1 Sol':1121,'Claude Sonnet 5.5':1204,'Gemini 4 Argon':1147,'Claude Fable 5.1':1139,
       'Kimi K3.1 Pro':1112,'GPT-6 Sol':1131,'Muse Spark 1.3':1032,'Claude Haiku 5.5':998,'Grok 4.7':992,'Qwen3.8 Max (0902)':954,'GLM-5.3':794,
       'Gemini 3.8 Flash':974,'GPT-6 Luna':1000,'GLM-5.3-Flash':937,'Mistral Large 4 Preview':882,'MiniMax-M3':746,'Inkling':591,
       'Nemotron 3 Ultra':583,'Kimi K3':984}
aa3d={m:100/(1+10**((1000-e)/400)) for m,e in elo3d.items()}   # win-prob vs GPT-6 Luna (Elo 1000)
chart={'Gemini 4 Argon':71.6,'GPT-6 Astra':71.0,'Claude Opus 5.5':66.3,'GPT-6 Sol':53.6,'Claude Fable 5.1':46.2,'GPT-5.6 Sol':45.0,
       'Gemini 3.8 Flash':40.9,'Gemini 3.7 Flash':40.4,'Claude Fable 5':34.8,'Gemini 3.6 Flash':34.0,'GPT-5.6 Terra':34.0,'Muse Spark 1.2':32.1,
       'GPT-5.6 Luna':31.4,'GPT-5.5':31.0,'GPT-5.4':29.6,'GPT-6 Luna':29.1,'Qwen 3.8 Max':29.1,'Muse Spark 1.3':27.6,'Claude Opus 5':27.3,
       'Kimi K3':26.6,'Gemini 3.1 Pro':26.1,'Muse Spark 1.1':24.4,'Grok 4.6':20.5,'Grok 4.5':17.0,'Claude Sonnet 5':16.6,'Claude Opus 4.7':16.5,
       'GLM-5.3-Flash':16.3,'Claude Opus 4.8':15.9,'Qwen 3.5 Plus (hosted 397B-A17B)':15.9,'Qwen3.7-Plus':15.8,'Grok 4.7':14.7,'Grok 4.3 Beta':12.9,
       'Kimi K2.5':12.6,'Kimi K2.6':12.2,'DeepSeek V4.1 Flash':11.6,'Gemini 3.5 Flash-Lite':10.2,'Inkling':10.0,'Inkling-Small':9.1,
       F:73.4,C:72.5}   # Fable 5.2 & Carbon from Anthropic launch table
robo={F:64.9,'Claude Opus 5.5':39.4,'Gemini 4 Argon':34.2,'GPT-6 Astra':29.8,'Claude Fable 5.1':27.6}  # Anthropic internal, same harness
riemann={'GPT-5.6 Sol':83.2,'GPT-6 Astra':81.6,C:80.0,'Claude Opus 5.5':80.0,'GPT-6.1 Sol':79.2,'Claude Sonnet 5.5':76.8,'Gemini 4 Argon':74.4,
         'Claude Fable 5.1':71.2,'Kimi K3.1 Pro':60.8,'Muse Wonder':59.2,'Grok 4.7':57.6,'Gemini 3.8 Flash':56.8,'Muse Spark 1.3':53.6,
         'Qwen 3.8 Max':48.0,'DeepSeek V4.1 Flash 1017':38.4,'Beam 1.0':37.6,'Kimi K3':36.8,'GLM-5.3':20.8,'Mistral Large 4':20.0}
matharena={'GPT-6.1 Sol':80.6,'GPT-6 Astra':77.8,'GPT-6 Sol':75.6,'Claude Opus 5.5':75.3,'Claude Fable 5.1':73.2,'Claude Opus 5':63.1,
           'Gemini 4 Argon':62.1,'GPT-5.6 Sol':55.5,'Kimi K3.1 Pro':54.3,'GPT-5.5':54.0,'Muse Wonder':51.4,'Qwen 3.8 Max':47.4,'GPT-5.4 Pro':47.1,
           'DeepSeek V4.1 Flash 1017':47.1,'Claude Fable 5':46.1,'Kimi K3':43.4,'DeepSeek V4.1 Flash':40.1,'Muse Spark 1.1':39.6,'Muse Spark 1.3':37.3,
           'Claude Opus 4.8':36.1,'Grok 4.7':35.6,'GPT-5.4':35.1,'GPT-5.2':32.4,'Gemini 3.8 Flash':32.2,'Grok 4.5':32.1,'Gemini 3.1 Pro':29.3,
           'Muse Spark Open':28.4,'DeepSeek-V4-Flash':26.6,'DeepSeek-V4-Pro':26.4,'Gemini 3.5 Flash':25.9,'Gemini 3.7 Flash':25.9,'Kimi K2.6':25.0,
           'Mistral Large 4':24.3,'Claude Opus 4.6':24.3,'Gemini 3.6 Flash':24.2,'GLM-5.2':23.8,'Claude Opus 4.7':21.9,'Gemini 3 Pro':21.9,
           'GLM-5.1':21.7,'GLM-5':21.5,'Kimi K2.5':20.1,'GPT-5.1':19.6,'GPT-5':19.5}
NEW={'HLE-Diamond':hle_d,'MKA':mka,'AA-3D':aa3d,'Chartography':chart,'RoboDojo Sim':robo,'Riemann-bench':riemann,'MathArena':matharena}
for k,d in NEW.items():
    for m in d: assert m in allm,(k,m)
newrows=sum([rows(k,d) for k,d in NEW.items()],[])
S4=S2+newrows
SAT=['ARC-AGI-2','DTBench','FrontierMath-Tier-4-v2-Private','FrontierMath-Tiers-1-3-v2-Private','GPQA diamond','OTIS Mock AIME 2024-2025','ProofBench']
S5=[r for r in S4 if r[1] not in SAT]
S4_noRB=[r for r in S4 if r[1]!='RoboDojo Sim']
S4_noMath=[r for r in S4 if r[1] not in ('Riemann-bench','MathArena')]
