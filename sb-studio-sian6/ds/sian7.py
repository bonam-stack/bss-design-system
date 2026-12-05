# 시안 7 = 시안 6 결과물 + 포인트 색 검정. build.py가 split.py 다음에 부른다(SIAN=7 python3 ds/build.py).
#   1) css/tokens.css 끝에 9번 구역(ds/sian7-tokens.css)을 붙이고 머리 차례에 한 줄 더함
#   2) studio.css · layout.css: '포인트(진한 보라) 바탕' 위 흰 글자 · 아이콘 토큰 → var(--sb-fg-on-brand)
#      라이트는 흰색 그대로(시안 6과 같은 색), 다크는 포인트가 밝은 색이 되므로 어두운 바탕색.
#      (a) 같은 규칙이 포인트 바탕을 칠하는 곳: 자동으로 찾음
#      (b) 바탕은 다른 규칙(부모)이 칠하는 곳: ON_BRAND 목록 — 화면 점검(ds/_s7scan.js)으로 찾은 것
#   3) SB 화면(.screen) 위 편집 표시(옮길 자리 선 · 영역 보기 점선 · 교체 테두리 등): .screen은 1번 구역 보라를 다시 받으므로
#      이 규칙들의 브랜드 토큰만 --sb-mark(검정) · --sb-mark-faint로 바꿈. SB 화면 내용(DS 부품)의 보라는 그대로
#   4) SB 시안을 그리는 곳은 시안 6 색 그대로(12-05 '미리보기 안에 SB 시안으로 되어 있는 건 바뀌는 게 아니야'):
#      SB 화면 카드(.screen)는 1번 구역 값을 다시 받아 원래 그대로다. 카드 밖 SB 미리보기(SB_PV)는 쉘(:root) 값을 물려받으므로,
#      9번 구역이 바꾼 토큰과 그 토큰을 쓰는 토큰(컴포넌트 토큰 등)을 시안 6 tokens.css 글 그대로 그 자리에 다시 적는다(9-4, 라이트 · 다크).
#      9-3처럼 요소에 바로 토큰을 적는 규칙도 SB 미리보기 안에서는 시안 6 값으로 되돌리는 규칙을 짝으로 만든다.
#      내보내기(SB 산출물 HTML)는 원색 · 문서 색 토큰만 풀어 넣으므로 9번 구역과 겹치지 않는다(시안 6과 같음)
#   시안 6 파일 · 원본(s5 · s6-layer · patch6)은 건드리지 않는다. 바뀌는 것은 빌드 폴더(sian7/)의 css뿐.
import os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from cssspan import scan, dscan, walk, apply
from cssp import split_sel, strip_comments

# SB 화면 카드 밖에서 SB 시안을 그리는 자리(ds/_s7same.js도 이 줄을 읽음)
#   .swp-pv              UI 교체 후보 · 변경 전 · 후 미리보기
#   .bpg-pv · .bp68-pv   버튼 속성 고르기 타일 · 큰 미리보기와 variants 비교
#   .nd-zw               노드형 SB 화면(노드형은 .screen 카드 대신 이 틀에 그림, 축소 화면도 같음)
#   .mk-sx-info          화면 정보 표(일반형은 .screen 안이라 그대로, 노드형은 카드 밖)
SB_PV = ['.swp-pv', '.bpg-pv', '.bp68-pv', '.nd-zw', '.mk-sx-info']
SBSEL = ':is(%s):not(.screen *)' % ', '.join(SB_PV)
VAR = re.compile(r'var\(\s*(--[\w-]+)')


def tokmaps(css):
    """tokens.css → (라이트에서 :root가 받는 글, 다크에서 :root가 받는 글, 다크 구역에만 적힌 글) — 이름: 값 글"""
    L, Dk = {}, {}
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule' or ctx:
            continue
        sels = [x.strip() for x in split_sel(nd['head'])]
        tgt = L if ':root' in sels else (Dk if sels == [':root[data-theme="dark"]'] else None)
        if tgt is None:
            continue
        for d in dscan(css, nd['o'] + 1, nd['c']):
            if d[3].startswith('--'):
                tgt[d[3]] = strip_comments(css[d[4]:d[5]]).strip()
    Dm = dict(L); Dm.update(Dk)
    return L, Dm, Dk


def closure(seed, M):
    """seed 토큰과, 그것을 (줄줄이) var()로 쓰는 토큰 전부"""
    rev = {}
    for t, v in M.items():
        for r in VAR.findall(v):
            rev.setdefault(r, set()).add(t)
    out, st = set(seed), list(seed)
    while st:
        for y in rev.get(st.pop(), ()):
            if y not in out:
                out.add(y); st.append(y)
    return out


def scoped(css):
    """9-3처럼 :root 밖 요소에 토큰을 바로 적는 규칙 → [(다크 머리 또는 '', 나머지 선택자, 토큰 이름들)]"""
    out = []
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule' or ctx:
            continue
        sels = [x.strip() for x in split_sel(nd['head'])]
        if ':root' in sels or sels == [':root[data-theme="dark"]']:
            continue
        props = [d[3] for d in dscan(css, nd['o'] + 1, nd['c']) if d[3].startswith('--')]
        for x in sels:
            m = re.match(r'(:root\[data-theme="dark"\]\s+)(.+)$', x)
            assert m or not x.startswith(':root'), ('알 수 없는 범위 선택자', x)
            out.append((m.group(1) if m else '', m.group(2) if m else x, props))
    return out


def restore(tok6, add):
    """9-4 구역 글: 카드 밖 SB 미리보기에 9번 구역이 바꾼 값(과 그 값을 쓰는 토큰)을 시안 6 글 그대로 다시 적음"""
    L, Dm, _ = tokmaps(tok6)
    A1, _, A2 = tokmaps(add)
    O1, O2 = set(A1), set(A2)
    C1 = closure(O1 & set(L), L)                 # 라이트: 9-1이 바꾼 것 + 그걸 쓰는 것
    CD = closure((O1 | O2) & set(Dm), Dm) | C1   # 다크: 9-1 · 9-2가 바꾼 것 + 그걸 쓰는 것(라이트 칸 글을 다크 값으로 덮게 C1도)
    o = ['',
         '/* 9-4. SB 시안 미리보기(SB 화면 카드 밖) — 시안 6 색 그대로. ds/sian7.py가 시안 6 tokens.css에서 만든다(손으로 고치지 않음)',
         '   자리: ' + ' · '.join(SB_PV) + ' (SB 화면 카드 .screen 안은 1번 구역 값을 다시 받아 원래 그대로)',
         '   포인트 바탕 위 글자(--sb-fg-on-brand)는 시안 6처럼 흰색. 9-3 부분 범위 규칙은 이 안에서 시안 6 값으로 되돌림 */',
         '.screen, %s {' % SBSEL,
         '  --sb-fg-on-brand: var(--color-fg-on-strongest);',
         '}',
         '%s {' % SBSEL]
    o += ['  %s: %s;' % (t, L[t]) for t in sorted(C1)]
    o += ['}', ':root[data-theme="dark"] %s {' % SBSEL]
    o += ['  %s: %s;' % (t, Dm[t]) for t in sorted(CD)]
    o += ['}']
    for pre, rest, props in scoped(add):
        M = Dm if pre else L
        miss = [t for t in props if t not in M]
        assert not miss, ('9-3 규칙의 토큰이 시안 6 tokens.css에 없음', rest, miss)
        o += ['%s%s %s {' % (pre, SBSEL, rest)] + ['  %s: %s;' % (t, M[t]) for t in props] + ['}']
    o += ['']
    return '\n'.join(o), len(C1), len(CD)

# 포인트 바탕(진한 보라 · 옛 이름 포함). color-mix(…%)로 옅게 섞은 바탕은 포인트가 아님
SOLID = re.compile(r'var\(--(brand|brand-contrast|color-bg-brand-strongest-(?:default|hover|pressed))\)')
MIX = re.compile(r'color-mix\((?:[^()]|\([^()]*\))*\)')
# 흰 글자 · 아이콘으로 쓰는 토큰
INV = re.compile(r'var\(--(content-inverse|color-fg-on-strongest|color-bg-on-strongest|color-white|color-fg-on-inverse)\)')
FG_PROPS = ('color', 'fill', 'stroke', '-webkit-text-fill-color', 'caret-color')
TO = 'var(--sb-fg-on-brand)'

# (b) 부모가 포인트 바탕을 칠하는 규칙: (파일, 선택자 앞부분, 속성들). 선택자 앞부분은 규칙 머리가 이것으로 시작하는지로 찾음
ON_BRAND = [
    ('studio', '.gs-h .gs-no', FG_PROPS),  # 단계 번호 동그라미(.gs-no 바탕 = 포인트) 안 숫자 · '단계' 글자
    ('studio', '[data-theme="dark"] .pt-sn:not(.screen *)', FG_PROPS),  # 진행 번호(.pt-sn 바탕 = 포인트)의 다크 전용 흰 글자
]


# SB 화면 위 편집 표시: 선택자가 모두 .screen 안을 고르는 규칙의 브랜드 토큰 → 도구 표시 색
MARK = [(re.compile(r'var\(--(brand|brand-contrast|color-border-brand-strong-default|color-bg-brand-strongest-default)\)'), 'var(--sb-mark)'),
        (re.compile(r'var\(--(brand-weak|color-bg-brand-faint-default)\)'), 'var(--sb-mark-faint)')]
NOT = re.compile(r':not\((?:[^()]|\([^()]*\))*\)')


def _in_screen(sel):
    return bool(re.search(r'\.screen(?![\w-])', NOT.sub('', sel)))


def marks(css):
    from cssp import split_sel
    edits, hits = [], []
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule':
            continue
        sels = split_sel(nd['head'])
        inside = [_in_screen(x) for x in sels]
        ds = dscan(css, nd['o'] + 1, nd['c'])
        uses = [d for d in ds if any(rx.search(css[d[4]:d[5]]) for rx, _ in MARK)]
        if not uses or not any(inside):
            continue
        assert all(inside), ('.screen 안 · 밖 선택자가 섞인 규칙 — 따로 처리 필요', nd['head'][:120])
        for d in uses:
            v = css[d[4]:d[5]]
            for rx, to in MARK:
                v = rx.sub(to, v)
            edits.append((d[4], d[5], v)); hits.append((nd['head'][:70], d[3]))
    return apply(css, edits), hits


def _solid(v):
    return bool(SOLID.search(MIX.sub('', v)))


def rewrite(css, where, extra):
    edits, hits = [], []
    used = set()
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule':
            continue
        ds = dscan(css, nd['o'] + 1, nd['c'])
        props = None
        if any(d[3].lower().startswith('background') and _solid(css[d[4]:d[5]]) for d in ds):
            props = FG_PROPS
        else:
            for i, (f, head, ps) in enumerate(extra):
                if f == where and nd['head'].startswith(head):
                    props = ps; used.add(i)
                    break
        if not props:
            continue
        for d in ds:
            if d[3].lower() not in props:
                continue
            v = css[d[4]:d[5]]
            nv = INV.sub(TO, v)
            if nv != v:
                edits.append((d[4], d[5], nv)); hits.append((nd['head'][:70], d[3]))
    return apply(css, edits), hits, used


def run(outd):
    cssd = os.path.join(outd, 'css')
    # 1) 토큰
    tp = os.path.join(cssd, 'tokens.css')
    tok = open(tp).read()
    assert '/* ── 9. 시안 7' not in tok, '이미 시안 7 구역이 있음(두 번 덧붙임)'
    toc = '   8. 부분 범위 토큰(.hx-pop · .shell)\n'
    assert tok.count(toc) == 1, '차례 줄이 바뀜'
    add = open(os.path.join(D, 'sian7-tokens.css')).read()
    rs, n1, nd = restore(tok, add)  # 시안 6 tokens.css(9번 구역 붙이기 전)에서 만듦
    tok = tok.replace(toc, toc + '   9. 시안 7 — 포인트 색 검정(라이트 · 다크 · 부분 범위 · SB 시안 미리보기는 시안 6 그대로)\n')
    tok = tok.rstrip('\n') + '\n' + add + rs
    open(tp, 'w').write(tok)
    print('[sian7] SB 시안 미리보기 되돌림 토큰: 라이트 %d · 다크 %d' % (n1, nd))
    # 2) 포인트 바탕 위 글자
    used_all, n = set(), {}
    for nm in ('studio', 'layout'):
        p = os.path.join(cssd, nm + '.css')
        css, hits, used = rewrite(open(p).read(), nm, ON_BRAND)
        css, mh = marks(css)
        open(p, 'w').write(css)
        used_all |= used; n[nm] = len(hits); n[nm + ' 편집 표시'] = len(mh)
        if os.environ.get('V'):
            for h in hits: print('  [sian7]', nm, h)
            for h in mh: print('  [sian7 표시]', nm, h)
    miss = [ON_BRAND[i] for i in range(len(ON_BRAND)) if i not in used_all]
    assert not miss, ('ON_BRAND 선택자를 못 찾음', miss)
    print('[sian7] 토큰 9번 구역 붙임 · 포인트 바탕 위 글자 토큰 교체', n, '· 목록(부모 바탕)', len(ON_BRAND))
