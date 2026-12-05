# 색 글자 → 토큰 이름 찾기(테마 따라 안 바뀌는 원색만 대상)
import re
HEX = re.compile(r'(?<![\w&-])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])')
RGB = re.compile(r'(?<![\w-])rgba?\(\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)', re.I)
def rgba_of(lit):
    m = HEX.fullmatch(lit.strip())
    if m:
        h = m.group(1)
        if len(h) in (3, 4): h = ''.join(c * 2 for c in h)
        if len(h) == 6: h += 'ff'
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (round(int(h[6:8], 16) / 255, 3),)
    m = RGB.fullmatch(lit.strip())
    if m:
        def ch(x): return round(float(x[:-1]) * 2.55) if x.endswith('%') else round(float(x))
        a = m.group(4)
        a = 1.0 if a is None else (float(a[:-1]) / 100 if a.endswith('%') else float(a))
        return (ch(m.group(1)), ch(m.group(2)), ch(m.group(3)), round(a, 3))
    return None
def key(c):  # (r,g,b,a) → 'RRGGBBAA' 비교 열쇠(알파는 255 단위로)
    return '%02X%02X%02X%02X' % (c[0], c[1], c[2], round(c[3] * 255))
def find_literals(v):
    """값 글자 안 색 글자 [(start,end,lit)] — url(...) 안은 뺌"""
    skip = [(m.start(), m.end()) for m in re.finditer(r'url\((?:[^()]|\([^()]*\))*\)', v, re.I)]
    out = []
    for rx in (HEX, RGB):
        for m in rx.finditer(v):
            if any(a <= m.start() < b for a, b in skip): continue
            out.append((m.start(), m.end(), m.group(0)))
    return sorted(out)
class Mapper:
    def __init__(self, prims, extra):
        # prims: {name: literal} 테마 불변 원색 · extra: {name: literal} 시안 추가 원색
        self.exact, self.solid = {}, {}
        for d in (prims, extra):
            for n, lit in d.items():
                c = rgba_of(lit)
                if not c: continue
                self.exact.setdefault(key(c), n)
                if c[3] == 1: self.solid.setdefault(key(c)[:6], n)
        self.miss = {}
    def token(self, lit):
        c = rgba_of(lit)
        if not c: return None
        n = self.exact.get(key(c))
        if n: return 'var(%s)' % n
        if c[3] < 1:
            n = self.solid.get(key(c)[:6])
            if n:
                p = ('%.1f' % (c[3] * 100)).rstrip('0').rstrip('.')
                return 'color-mix(in srgb, var(%s) %s%%, transparent)' % (n, p)
        self.miss[key(c)] = self.miss.get(key(c), 0) + 1
        return None
    def sub(self, v):
        lits = find_literals(v)
        for s, e, lit in reversed(lits):
            t = self.token(lit)
            if t: v = v[:s] + t + v[e:]
        return v
