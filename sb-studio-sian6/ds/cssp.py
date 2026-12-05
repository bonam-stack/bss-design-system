# 작은 CSS 파서: 글자 그대로 보존하는 규칙 나무(주석 · 문자열 · 중첩 괄호 처리)
import re

def strip_comments(t):
    out, i, n = [], 0, len(t)
    while i < n:
        c = t[i]
        if c in '"\'':
            j = i + 1
            while j < n and t[j] != c:
                j += 2 if t[j] == '\\' else 1
            out.append(t[i:j + 1]); i = j + 1
        elif t.startswith('/*', i):
            j = t.find('*/', i + 2)
            i = n if j < 0 else j + 2
        else:
            out.append(c); i += 1
    return ''.join(out)

def _match(t, i):
    # t[i] == '{' → 짝 '}' 위치
    d, n = 0, len(t)
    while i < n:
        c = t[i]
        if c in '"\'':
            j = i + 1
            while j < n and t[j] != c:
                j += 2 if t[j] == '\\' else 1
            i = j + 1; continue
        if c == '{': d += 1
        elif c == '}':
            d -= 1
            if d == 0: return i
        i += 1
    return n - 1

def parse(t):
    """주석 없는 CSS → [ ('rule', sel, body) | ('at', prelude, children|None, raw) ]"""
    res, i, n = [], 0, len(t)
    while i < n:
        while i < n and t[i] in ' \t\r\n;': i += 1
        if i >= n: break
        # 머리(선택자 · @규칙 앞부분) 끝 찾기: '{' 또는 ';'(@import 등)
        j, q = i, None
        while j < n:
            c = t[j]
            if c in '"\'':
                k = j + 1
                while k < n and t[k] != c:
                    k += 2 if t[k] == '\\' else 1
                j = k + 1; continue
            if c == '(':
                d = 1; j += 1
                while j < n and d:
                    if t[j] == '(': d += 1
                    elif t[j] == ')': d -= 1
                    j += 1
                continue
            if c in '{;': break
            j += 1
        head = t[i:j].strip()
        if j >= n or t[j] == ';':
            res.append(('at', head, None, t[i:j + 1])); i = j + 1; continue
        e = _match(t, j)
        body = t[j + 1:e]
        if head.startswith('@'):
            name = head.split()[0].lower() if head.split() else head
            if name in ('@media', '@supports', '@layer', '@container', '@document', '@scope'):
                res.append(('at', head, parse(body), None))
            else:  # @font-face, @keyframes, @page ...
                res.append(('at', head, None, head + '{' + body + '}'))
        else:
            res.append(('rule', head, body))
        i = e + 1
    return res

def decls(body):
    """선언 본문 → [(prop, value, important)] (값 안 ; 는 괄호 · 문자열 안이면 보존)"""
    out, i, n, start, d = [], 0, len(body), 0, 0
    parts = []
    while i < n:
        c = body[i]
        if c in '"\'':
            j = i + 1
            while j < n and body[j] != c:
                j += 2 if body[j] == '\\' else 1
            i = j + 1; continue
        if c in '([': d += 1
        elif c in ')]': d -= 1
        elif c == ';' and d == 0:
            parts.append(body[start:i]); start = i + 1
        i += 1
    parts.append(body[start:])
    for p in parts:
        if ':' not in p: continue
        k, v = p.split(':', 1)
        k = k.strip(); v = v.strip()
        imp = False
        m = re.search(r'!\s*important\s*$', v, re.I)
        if m: imp = True; v = v[:m.start()].strip()
        if k: out.append((k, v, imp))
    return out

def split_sel(sel):
    out, d, start = [], 0, 0
    for i, c in enumerate(sel):
        if c in '([': d += 1
        elif c in ')]': d -= 1
        elif c == ',' and d == 0:
            out.append(sel[start:i].strip()); start = i + 1
    out.append(sel[start:].strip())
    return [x for x in out if x]

def walk(nodes, ctx=()):
    for nd in nodes:
        if nd[0] == 'rule':
            yield ctx, nd
        elif nd[2] is not None:
            yield from walk(nd[2], ctx + (nd[1],))
        else:
            yield ctx, nd
