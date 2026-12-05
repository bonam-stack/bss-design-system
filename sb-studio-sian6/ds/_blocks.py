import re
def blocks(s):
    sc=[(m.start(),m.end()) for m in re.finditer(r'<script\b[^>]*>.*?</script>', s, re.S)]
    out=[]; pos=0; pat=re.compile(r'<style\b([^>]*)>(.*?)</style>', re.S)
    while True:
        m=pat.search(s,pos)
        if not m: break
        hit=next(((a,b) for a,b in sc if a<=m.start()<b),None)
        if hit: pos=hit[1]; continue
        pos=m.end(); idm=re.search(r'id="([^"]+)"',m.group(1))
        out.append(dict(id=idm.group(1) if idm else '@%d'%(s.count('\n',0,m.start())+1), start=m.start(), end=m.end(), css=m.group(2), attrs=m.group(1)))
    return out
