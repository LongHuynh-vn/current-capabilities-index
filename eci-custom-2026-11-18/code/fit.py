import csv, numpy as np, sys
from scipy.optimize import least_squares

def load(path):
    rows=list(csv.DictReader(open(path)))
    return [(r['Model'], r['benchmark'], float(r['performance'])) for r in rows]

def fit(data, lam=0.1, seed=0, init=None):
    models=sorted(set(m for m,_,_ in data)); benches=sorted(set(b for _,b,_ in data))
    mi={m:i for i,m in enumerate(models)}; bi={b:i for i,b in enumerate(benches)}
    M,B=len(models),len(benches)
    im=np.array([mi[m] for m,_,_ in data]); ib=np.array([bi[b] for _,b,_ in data])
    y=np.clip(np.array([p for _,_,p in data]),0,1)
    def unpack(x): return x[:M], x[M:M+B], np.exp(x[M+B:])
    def res(x):
        C,D,A=unpack(x)
        z=A[ib]*(C[im]-D[ib]); p=1/(1+np.exp(-z))
        reg=np.sqrt(lam)*np.concatenate([x[M+B:], 0.01*C])  # mild priors on log-slope and C
        return np.concatenate([p-y, reg])
    x0=np.zeros(M+2*B) if init is None else init
    r=least_squares(res,x0,method='trf',max_nfev=2000)
    C,D,A=unpack(r.x)
    return dict(zip(models,C)), r.x, models, benches

def anchor(Cd, a1=('Claude 3.5 Sonnet',130.0), a2=('GPT-5',150.0)):
    c1,c2=Cd[a1[0]],Cd[a2[0]]
    s=(a2[1]-a1[1])/(c2-c1)
    return {m:a1[1]+(v-c1)*s for m,v in Cd.items()}
