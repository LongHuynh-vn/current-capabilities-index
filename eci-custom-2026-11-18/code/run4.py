import sys; sys.path.insert(0,'.'); from paths import EP1, EP2, EP3, OUT
import csv, numpy as np, json
from fit import load, fit, anchor
import run3 as R   # reuse benchmark dicts (fc2, arc3, tb41, NEW...)

D=EP2
data=load(D+'eci_bench.csv')
sc={r['Model']:float(r['eci']) for r in csv.DictReader(open(D+'eci_scores.csv')) if r['eci']}
A='GPT-6.2 Astra'; S='GPT-6.2 Sol'; F='Claude Fable 5.2'; C='Gemini 4 Carbon'

# ---- Epoch internal benchmarks: map raw scores -> ECI performance with per-bench linear map fitted on existing pairs
raw_files={'GPQA diamond':'gpqa_diamond','Chess Puzzles':'chess_puzzles','EBR-bench':'ebr_bench','Mystery Game Puzzles':'mystery_game_puzzles',
 'FrontierMath-Tiers-1-3-v2-Private':'frontiermath_tiers_1_3_v2','FrontierMath-Tier-4-v2-Private':'frontiermath_tier_4_v2',
 'Furniture Assembly':'furniture_assembly','MirrorCode':'mirrorcode','OTIS Mock AIME 2024-2025':'otis_mock_aime_2024_2025','SimpleQA Verified':'simpleqa_verified'}
eci_rows=list(csv.DictReader(open(D+'eci_bench.csv')))
astra_epoch=[]; maps={}
for b,f in raw_files.items():
    raw={r['Model version']:float(r['mean_score']) for r in csv.DictReader(open(D+'bd/'+f+'.csv')) if r['mean_score']}
    xs,ys=[],[]
    for r in eci_rows:
        if r['benchmark']==b and r['model_version'] in raw and raw[r['model_version']]>=0.5 and float(r['performance'])<0.999:
            xs.append(raw[r['model_version']]); ys.append(float(r['performance']))
    k,c=np.polyfit(xs,ys,1)
    resid=np.max(np.abs(np.array(ys)-(k*np.array(xs)+c)))
    x=raw['gpt-6.2-astra_max']; y=float(np.clip(k*x+c,0,1))
    maps[b]=(round(k,4),round(c,4),round(resid,4),x,round(y,4))
    astra_epoch.append((A,b,y))
arc_new=[(A,'ARC-AGI',0.985),(A,'ARC-AGI-2',0.958),(S,'ARC-AGI',0.975),(S,'ARC-AGI-2',0.858)]

# ---- Scenario sets (new benches)
fc2=dict(R.fc2); fc2.update({A:44.2,S:43.8})
arc3=dict(R.arc3); arc3.update({A:70.3,S:54.9})
tb41=dict(R.tb41); tb41.update({F:65.8,C:64.5,'Kimi K3.1 Pro':59.7,'Gemini 4 Argon':55.5,'GPT-6.1 Terra':53.3,'Muse Wonder':47.0,
      'Claude Haiku 5.5':40.0,'DeepSeek V4.1 Flash 1017':38.5,'Mistral Large 4':27.6,'Kimi K3':23.0})
hle=dict(R.hle_d); hle.update({A:72.2,S:64.0})
elo=dict(R.elo3d); elo.update({A:1318,S:1259})
aa3d={m:100/(1+10**((1000-e)/400)) for m,e in elo.items()}
benchcad={F:83.5,'Claude Opus 5.5':65.3,'Claude Sonnet 5.5':60.9,'Claude Fable 5.1':44.4,'Claude Haiku 5.5':22.9,
          'GPT-6 Astra':62.6,'GPT-6.1 Sol':52.6,A:82.5,S:73.1}
NEW=dict(R.NEW); NEW.update({'HLE-Diamond':hle,'AA-3D':aa3d,'BenchCAD 2.1':benchcad})
rows=lambda name,d:[(m,name,v/100) for m,v in d.items()]

OLD={'FrontierCode','WeirdML','ARC-AGI','Terminal Bench','OSWorld','FrontierMath-2025-02-28-Private','FrontierMath-Tier-4-2025-07-01-Private'}
E0=data+astra_epoch+arc_new                                   # Epoch-style (official benchmark set)
S2=[r for r in E0 if r[1] not in OLD]+rows('FrontierCode 2.0',fc2)+rows('ARC-AGI-3 Standard',arc3)+rows('Terminal-Bench 4.1',tb41)
S4=S2+sum([rows(k,d) for k,d in NEW.items()],[])
SAT=['ARC-AGI-2','DTBench','FrontierMath-Tier-4-v2-Private','FrontierMath-Tiers-1-3-v2-Private','GPQA diamond','OTIS Mock AIME 2024-2025','ProofBench']
S5=[r for r in S4 if r[1] not in SAT]

base=anchor(fit(data,lam=0.01)[0])
top=[m for m in sc if sc[m]>163 and m in base]
bias=float(np.mean([sc[m]-base[m] for m in top]))
mae=float(np.mean([abs(sc[m]-base[m]) for m in top]))
adj=lambda E,m:(sc[m]+E[m]-base[m]) if m in sc else E[m]+bias
KEYS=[F,A,C,S,'GPT-6 Astra','Claude Opus 5.5','GPT-6.1 Sol','GPT-6.1 Terra','Claude Fable 5.1','Claude Sonnet 5.5','Gemini 4 Argon']

if __name__=='__main__':
    print('maps',json.dumps(maps,indent=0))
    print('bias',round(bias,3),'MAE(top>163)',round(mae,3),'n',len(top))
    out={}
    for name,SS in [('E0 Epoch-style',E0),('S2 swap',S2),('S4 swap+new',S4),('S5 +drop sat',S5)]:
        E=anchor(fit(SS,lam=0.01)[0]); v={k:adj(E,k) for k in KEYS if k in E}; out[name]=v
        print('\n'+name)
        for k in sorted(v,key=lambda k:-v[k]): print(f"  {k:20s} {v[k]:7.2f}")
    json.dump(out,open(OUT+'res4.json','w'),indent=1)
