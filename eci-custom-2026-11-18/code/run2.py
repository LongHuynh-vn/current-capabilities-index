import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
import csv, numpy as np, time, json
from fit import load, fit, anchor
data=load(EP1+'eci_bench.csv')
sc={r['Model']:float(r['eci']) for r in csv.DictReader(open(EP1+'eci_scores.csv')) if r['eci']}
F='Claude Fable 5.2'; C='Gemini 4 Carbon'
fable=[(F,'ARC-AGI',0.985),(F,'ARC-AGI-2',0.938),(F,'FrontierSWE',0.699),(F,'ProofBench',1.0),(F,'DTBench',0.98667),
       (F,'LMCA',70.08/85),(F,'Remote Labor Index',0.413),(F,'APEX-Agents',0.801)]
carbon=[(C,'APEX-Agents',0.842),(C,'ARC-AGI',0.985),(C,'ARC-AGI-2',0.942),(C,'FrontierSWE',0.612)]
fc2={F:49.1,'Claude Opus 5.5':45.5,'GPT-6 Astra':42.8,'Claude Sonnet 5.5':41.0,C:40.0,'GPT-6.1 Sol':39.0,'GPT-6 Sol':34.3,
     'Claude Fable 5.1':32.4,'Grok 4.7':28.6,'Claude Haiku 5.5':27.7,'GPT-5.6 Sol':27.6,'Claude Opus 5':26.7,'Gemini 4 Argon':26.3,
     'Muse Wonder':24.3,'GPT-5.5':22.6,'GPT-6 Luna':21.9,'Mistral Large 4':19.7,'Kimi K3.1 Pro':19.6,'DeepSeek V4.1 Flash 1017':19.3,
     'GLM-5.3':17.8,'Kimi K3':17.7,'Claude Opus 4.8':14.7,'GLM-5.3-Flash':14.2,'Muse Spark Open':6.2,'Inkling-Small':3.2,'Beam 1.0':2.9}
arc3={C:65.1,F:81.2,'DeepSeek V4.1 Flash 1017':0.2,'Muse Spark Open':0.1,'Gemini 4 Argon':49.8,'Claude Haiku 5.5':0.5,'GPT-6.1 Sol':52.7,
      'Claude Sonnet 5.5':24.3,'GPT-6 Sol':4.6,'GPT-6 Luna':0.2,'Grok 4.7':1.8,'DeepSeek V4.1 Flash':0.9,'GPT-6 Astra':62.7,
      'Gemini 3.8 Flash':10.4,'Grok 4.6':2.1,'Claude Opus 5':30.2,'Grok 4.5':0.3,'GPT-5.6 Sol':7.8,'GPT-5.6 Terra':0.8,'GPT-5.6 Luna':0.2,
      'Claude Opus 4.8':1.5,'GPT-5.5':0.4,'Claude Opus 4.7':0.2,'Grok 4.20':0.1,'GPT-5.4':0.2,'Gemini 3.1 Pro':0.4,'Claude Opus 4.6':0.5}
tb41={'Claude Opus 5.5':65.8,'Claude Sonnet 5.5':63.9,'GPT-6.1 Sol':60.9,'GPT-6 Astra':60.3,'Claude Fable 5.1':57.6,'Claude Opus 5':53.3,
      'GPT-6 Sol':50.3,'Claude Fable 5':44.8,'GLM-5.3':41.2,'Grok 4.7':38.8,'GPT-5.6 Sol':38.5,'GLM-5.3-Flash':35.5,'Qwen3.8 Max (0902)':27.0,
      'Claude Opus 4.8':23.6,'GPT-5.6 Terra':21.5,'Grok 4.6':19.7,'Gemini 3.8 Flash':18.2,'GPT-5.6 Luna':17.6,'GPT-6 Luna':15.2,
      'Muse Spark 1.3':14.8,'Gemini 3.7 Flash':12.4,'Grok 4.5':12.4,'Claude Sonnet 5':12.1}
allm=set(m for m,_,_ in data)|{C}
for d in (fc2,arc3,tb41):
    for m in d: assert m in allm, m
rows=lambda name,d:[(m,name,v/100) for m,v in d.items()]
S0=data+fable+carbon
S1=[r for r in S0 if r[1]!='FrontierCode']+rows('FrontierCode 2.0',fc2)
OLD={'FrontierCode','WeirdML','ARC-AGI','Terminal Bench','OSWorld','FrontierMath-2025-02-28-Private','FrontierMath-Tier-4-2025-07-01-Private'}
S2=[r for r in S0 if r[1] not in OLD]+rows('FrontierCode 2.0',fc2)+rows('ARC-AGI-3 Standard',arc3)+rows('Terminal-Bench 4.1',tb41)
if __name__=='__main__':
    show=[F,C,'GPT-6 Astra','GPT-6.1 Sol','Claude Opus 5.5','GPT-6.1 Terra','Claude Fable 5.1','Gemini 4 Argon','Claude Sonnet 5.5','Claude Opus 5','GPT-6 Sol']
    t=time.time()
    base=anchor(fit(data,lam=0.01)[0])
    R={k:anchor(fit(S,lam=0.01)[0]) for k,S in [('S0',S0),('S1',S1),('S2',S2)]}
    print('time',round(time.time()-t,1), 'nbench', len(set(b for _,b,_ in S2)))
    top=[m for m in sc if sc[m]>163 and m in base]
    bias=np.mean([sc[m]-base[m] for m in top])
    adj=lambda S,m:(sc[m]+S[m]-base[m]) if m in sc else S[m]+bias
    out={}
    for k,S in R.items():
        print('\n'+k)
        for m in sorted(show,key=lambda m:-adj(S,m)): print(f"  {m:22s} {adj(S,m):7.2f}  raw {S[m]:.2f}")
        out[k]={m:adj(S,m) for m in show}
    json.dump({'res':out,'bias':bias},open(OUT+'res2.json','w'))
