import sys,re,collections
sys.path.insert(0,'ds')
from cssp import *
from _blocks import blocks
def load(path):
    s=open(path).read()
    B=blocks(s); R=[]  # (order, block, ctx, sel, prop, val, imp)
    o=0
    for b in B:
        t=strip_comments(b['css']); t=re.sub(r'url\(\s*data:[^)]*\)','url()',t)
        for ctx,nd in walk(parse(t)):
            if nd[0]!='rule': continue
            for k,v,imp in decls(nd[2]):
                if k.startswith('--'):
                    for sel in split_sel(nd[1]):
                        R.append((o,b['id'],ctx,sel,k,v,imp)); o+=1
    return s,B,R
def scope(sel):
    x=re.sub(r':where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)','',sel).strip()
    return x
SPEC={':root':(0,1,0),':root:not([data-theme="dark"])':(0,2,0),'html:root':(0,1,1),':root[data-theme="dark"]':(0,2,0)}
def effective(R, mode):
    eff={}
    for o,bid,ctx,sel,k,v,imp in R:
        if ctx: continue
        sc=scope(sel)
        if sc not in SPEC: continue
        if mode=='light' and sc==':root[data-theme="dark"]': continue
        if mode=='dark' and sc==':root:not([data-theme="dark"])': continue
        key=(imp,SPEC[sc],o)
        if k not in eff or key>=eff[k][0]: eff[k]=(key,v,bid,sc)
    return eff
def resolve(v, env, depth=0):
    if depth>30: return v
    def rep(m):
        inner=m.group(1)
        name,_,fb=inner.partition(',')
        name=name.strip()
        if name in env: return resolve(env[name],env,depth+1)
        return resolve(fb.strip(),env,depth+1) if fb else 'UNDEF('+name+')'
    prev=None
    while prev!=v:
        prev=v
        v=re.sub(r'var\(\s*(--[\w-]+\s*(?:,(?:[^()]|\([^()]*\))*)?)\)',rep,v)
    return v
def norm(v):
    v=v.strip().lower()
    v=re.sub(r'#([0-9a-f])([0-9a-f])([0-9a-f])\b',lambda m:'#'+m.group(1)*2+m.group(2)*2+m.group(3)*2,v)
    v=re.sub(r'#([0-9a-f]{6})ff\b',r'#\1',v)
    v=re.sub(r'\s+',' ',v)
    v=re.sub(r'\s*,\s*',',',v)
    return v
