# python3 ds/split.py  (env SIAN · OUTD, 기본 6 · sian6 — ds/sian.py)
# 빌드된 한 파일 시안(<OUTD>/sbstudio-sian<번호>.html)의 CSS를 공통 파일로 나눈다.
#   css/fonts.css      Pretendard 글꼴(@font-face)
#   css/tokens.css     색 · 크기 · 글꼴 값을 적는 유일한 파일(라이트 · 다크 · SB 화면 · 옛 이름 · 내보내기 문서 색)
#   css/components.css DS 컴포넌트(포털 v2 React에서 뽑은 CSS, layer ds)
#   css/studio.css     시안 화면 CSS(값은 var(--토큰)만)
#   css/layout.css     DS 부품을 시안 화면에 놓는 배치 규칙
# 화면 모양은 그대로 두고(토큰 유효값 · 순서 보존), 글자 색값은 테마 따라 안 바뀌는 원색 토큰으로 바꾼다.
import os, re, sys, json, collections
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
B = os.path.dirname(D) + '/'
from cssp import strip_comments, split_sel
from cssspan import scan, dscan, walk, apply
from colors import Mapper, HEX, RGB, rgba_of, key, find_literals
from _tokinv import resolve, norm

from sian import OUTD, PAGE  # ds/sian.py
from paths import V2  # 디자인 포털 v2 폴더(읽기만) — ds/paths.py
P = B + OUTD + '/' + PAGE
CSSD = B + OUTD + '/css/'
VERBOSE = os.environ.get('V')

def log(*a):
    print('[split]', *a)

s = open(P).read()

# ── 1. 스크립트 밖 <style> 덩어리
scripts = [(m.start(), m.end()) for m in re.finditer(r'<script\b[^>]*>.*?</script>', s, re.S)]
blocks, pos = [], 0
pat = re.compile(r'<style\b([^>]*)>(.*?)</style>', re.S)
while True:
    m = pat.search(s, pos)
    if not m: break
    hit = next(((a, b) for a, b in scripts if a <= m.start() < b), None)
    if hit: pos = hit[1]; continue
    pos = m.end()
    idm = re.search(r'id="([^"]+)"', m.group(1))
    blocks.append(dict(id=idm.group(1) if idm else None, start=m.start(), end=m.end(), css=m.group(2)))
n_un = 0
for b in blocks:
    if not b['id']:
        n_un += 1; b['label'] = '시안 기본 CSS %d(이름 없던 덩어리)' % n_un
    else:
        b['label'] = b['id']
log('style 덩어리', len(blocks))

# ── 2. 원색 · 색 바꾸기 표
dstxt = open(V2 + 'tokens/ds/tokens.css').read()
DSV = collections.OrderedDict((k, v.strip()) for k, v in re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', dstxt))
PRIM_RX = re.compile(r'^--(color-(gray|t-gray|t-blue|red|orange|yellow|green|blue|gray-alpha|black-alpha|white-alpha)-[0-9]+|color-(white|black|transparent))$')

# 시안 전용 원색: DS 팔레트 밖이지만 시안 화면에 쓰인 색(값 그대로 · 정리 후보)
EXTRA = collections.OrderedDict([
    ('--color-black', ('#000000', '검정(그림자 · 가림막 바탕). DS는 검정 알파만 있음')),
    ('--sb-color-lavender-25', ('#FCFBFF', '쉘 바탕(연보라) 옅음')),
    ('--sb-color-lavender-50', ('#F9F8FF', '쉘 바탕(연보라)')),
    ('--sb-color-lavender-100', ('#F2F1FF', '쉘 바탕(연보라) 짙음')),
    ('--sb-color-neutral-900', ('#141414', '미리보기 가림막')),
    ('--sb-color-neutral-850', ('#262626', '미리보기 위 막대')),
    ('--sb-color-neutral-800', ('#2F2F2F', '노드형 예시 머리 글자')),
    ('--sb-color-neutral-300', ('#D4D4D4', '미리보기 막대 보조 글자')),
    ('--sb-color-cool-gray-50', ('#F6F7F9', '노드형 예시 표 머리 · 안내 바탕')),
    ('--sb-color-cool-gray-100', ('#F3F4F6', '노드형 예시 비활성 단추')),
    ('--sb-color-cool-gray-200', ('#E5E7EB', '노드형 예시 구분선')),
    ('--sb-color-cool-gray-300', ('#D1D5DB', '노드형 예시 비활성 테두리')),
    ('--sb-color-cool-gray-400', ('#9CA3AF', '노드형 예시 비활성 글자')),
    ('--sb-color-cool-gray-600', ('#4B5563', '노드형 예시 안내 글자')),
    ('--sb-color-slate-100', ('#E9EAEC', '노드형 예시 겹침 영역 바탕')),
    ('--sb-color-slate-300', ('#C7CCD3', '노드형 예시 겹침 영역 선')),
    ('--sb-color-slate-400', ('#9AA3AD', '보기 창 크기 손잡이')),
    ('--sb-color-warm-gray-50', ('#F2F1EE', '노드형 예시 캔버스 바탕')),
    ('--sb-color-indigo-50', ('#EEF0FF', '디스크립션 반짝임 시작')),
    ('--sb-color-indigo-800', ('#2B1FA6', '노드형 예시 AI 안내 글자')),
    ('--sb-color-amber-50', ('#FFF4E5', '노드형 예시 메모 바탕')),
    ('--sb-color-amber-500', ('#F59E0B', '바뀐 글자 · 요소 테두리 표시')),
    ('--sb-color-amber-900', ('#7A4100', '노드형 예시 메모 글자')),
])
# 내보내기 문서(다운로드 HTML · 문서) 전용 색: 예전 시안 팔레트 그대로
DOC = collections.OrderedDict([
    ('--sb-doc-page', ('#F1F3F5', None)),
    ('--sb-doc-ink', ('#1B1F2A', '글자 · 머리 막대')),
    ('--sb-doc-ink-sub', ('#4F5972', '설명 글자')),
    ('--sb-doc-ink-muted', ('#5B6475', '문서 부제 · 주석')),
    ('--sb-doc-ink-faint', ('#8A93A6', '없음 · 점')),
    ('--sb-doc-line', ('#D8DDE6', '카드 · 표 선')),
    ('--sb-doc-line-input', ('#C9CFDA', '입력 · 단추 선')),
    ('--sb-doc-line-faint', ('#E3E7EE', '표 줄 선')),
    ('--sb-doc-brand', ('#3A38EC', '번호 · 주 단추')),
    ('--sb-doc-brand-weak', ('#ECECFD', '선택 바탕')),
    ('--sb-doc-fill', ('#EEF0F4', '보조 단추 바탕')),
    ('--sb-doc-stripe', ('#F6F7F9', '표 줄무늬')),
    ('--sb-doc-accent', ('#0F7B6C', '강조 단추')),
    ('--sb-doc-ok', ('#1C7A43', '성공 글자')),
    ('--sb-doc-ok-weak', ('#E3F5EA', '성공 바탕')),
    ('--sb-doc-bad', ('#C62828', '오류 글자')),
    ('--sb-doc-bad-weak', ('#FDEAEA', '오류 바탕')),
    ('--sb-doc-note', ('#FFF4E5', '메모 바탕')),
    ('--sb-doc-moved', ('#8E6A00', '옮긴 항목 표시')),
])

def scope(sel):
    x = re.sub(r':where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)', '', sel).strip()
    return re.sub(r'\s+', ' ', x)

ROOTS = {':root': (0, 1, 0), 'html:root': (0, 1, 1), ':root:not([data-theme="dark"])': (0, 2, 0), ':root[data-theme="dark"]': (0, 2, 0)}
DARK = ':root[data-theme="dark"]'
SKIP_PROPS = ('mask-image', '-webkit-mask-image', 'mask', '-webkit-mask')  # 마스크의 #000은 색이 아니라 '불투명' 표시

# ── 3. 덩어리마다: 토큰 선언 걷어 내기 · @font-face 떼기 · 글자 색 → 토큰
TOK = []          # (순서, 덩어리, 범위, 이름, 값)
FONTS = []
pending = []      # (block, nodes) 색 바꾸기는 다크 덮어쓰기 원색을 안 뒤에
for b in blocks:
    t = b['css']
    nodes = scan(t)
    for ctx, nd in walk(nodes):
        if nd['k'] != 'rule': continue
        ds_ = dscan(t, nd['o'] + 1, nd['c'])
        nd['decls'] = ds_
        cps = [d for d in ds_ if d[3].startswith('--')]
        if cps:
            assert not ctx, (b['label'], ctx, nd['head'][:60])
            for d in cps:
                v = strip_comments(t[d[4]:d[5]]).strip()
                assert not re.search(r'!\s*important\s*$', v, re.I), (b['label'], d[3])
                for sc in [scope(x) for x in split_sel(nd['head'])]:
                    TOK.append((len(TOK), b['label'], sc, d[3], v))
    pending.append((b, nodes))

def eff(mode):
    e = {}
    for o, bid, sc, k, v in TOK:
        if sc not in ROOTS: continue
        if mode == 'light' and sc == DARK: continue
        if mode == 'dark' and sc == ':root:not([data-theme="dark"])': continue
        kk = (ROOTS[sc], o)
        if k not in e or kk >= e[k][0]: e[k] = (kk, v, bid, sc)
    return e
L, DK = eff('light'), eff('dark')
dark_names = [k for k, v in DK.items() if v[3] == DARK]
assert all(k in DK for k in L)
dark_only = [k for k in DK if k not in L]
log('다크에만 있는 이름', dark_only)
for k in DK:
    if DK[k][3] != DARK: assert DK[k][1] == L[k][1], k
# 테마 따라 안 바뀌는 원색 = DS 원색 중 다크가 덮어쓰지 않는 것
PRIMS = collections.OrderedDict((k, v) for k, v in DSV.items() if PRIM_RX.match(k) and HEX.fullmatch(v) and k not in dark_names)
M = Mapper(PRIMS, {k: v[0] for k, v in EXTRA.items()})
# 내보내기 색 가운데 DS 원색 · 시안 원색과 값이 같은 것은 그 이름을 바로 쓴다(이름을 두 번 만들지 않음)
for k in [k for k, v in DOC.items() if M.token(v[0])]:
    del DOC[k]
M.miss = {}
MD = Mapper(PRIMS, dict([(k, v[0]) for k, v in EXTRA.items()] + [(k, v[0]) for k, v in DOC.items()]))

scopes = collections.Counter(sc for o, bid, sc, k, v in TOK)
OTHER = [x for x in scopes if x not in ROOTS and x != '.screen']
log('토큰 선언', len(TOK), '범위', dict(scopes))

studio, used_lit = [], collections.Counter()
last_css = {}
for b in blocks: last_css[b['css']] = b['start']
for b, nodes in pending:
    t = b['css']; edits = []
    if b['id'] == 'sb-ds-layer':
        continue                         # @import layer(ds) → css/components.css가 대신함
    if last_css[t] != b['start']:
        log('같은 덩어리 뒤에 또 있어 앞의 것 생략:', b['label'], len(t)); continue
    for ctx, nd in walk(nodes):
        if nd['k'] == 'at' and nd['head'].lower().startswith('@font-face'):
            FONTS.append(t[nd['hs']:nd['c'] + 1]); edits.append((nd['hs'], nd['c'] + 1, '')); continue
        if nd['k'] != 'rule': continue
        ds_ = nd['decls']; cps = [d for d in ds_ if d[3].startswith('--')]
        if cps and len(cps) == len(ds_):
            edits.append((nd['hs'], nd['c'] + 1, '')); continue
        for d in cps: edits.append((d[0], d[2], ''))
        for d in ds_:
            if d[3].startswith('--') or d[3].lower() in SKIP_PROPS: continue
            v = t[d[4]:d[5]]; nv = M.sub(v)
            if nv != v:
                edits.append((d[4], d[5], nv)); used_lit[b['label']] += 1
    nt = apply(t, edits)
    nt = re.sub(r'\n[ \t]*\n(?:[ \t]*\n)+', '\n\n', nt)
    if strip_comments(nt).strip():
        studio.append((b['label'], nt.strip('\n')))
    else:
        log('토큰만 있던 덩어리 → tokens.css로:', b['label'])
assert not M.miss, ('시안 CSS에 이름 없는 색', M.miss)
log('시안 CSS 글자 색 → 토큰', sum(used_lit.values()), dict(used_lit))

# ── 4. 토큰 사용처(안 쓰는 옛 이름 걸러 내기)
def tok_out(v):
    return M.sub(v)

html_rest = []; p0 = 0
for b in blocks: html_rest.append(s[p0:b['start']]); p0 = b['end']
html_rest.append(s[p0:]); html_rest = ''.join(html_rest)
comp = open(B + 'harvest/out/gen2.css').read()
place = open(B + 'ds/sb-placement.css').read()
usage_base = '\n'.join(x[1] for x in studio) + comp + place + html_rest
def refs(text):
    return set(re.findall(r'(?<![\w-])(--[\w-]+)', text))
base_refs = refs(strip_comments('\n'.join(x[1] for x in studio) + comp + place)) | refs(html_rest)
scr_decl = collections.OrderedDict()
for o, bid, sc, k, v in TOK:
    if sc == '.screen': scr_decl[k] = (v, bid)
scoped = [(o, bid, sc, k, v) for o, bid, sc, k, v in TOK if sc in OTHER]
# .hx-pop(0,1,0) 글자 값은 body .hx-pop(0,1,1)에 모두 덮여 죽은 값
hx = {k for o, bid, sc, k, v in scoped if sc == 'body .hx-pop'}
dead_hx = [k for o, bid, sc, k, v in scoped if sc == '.hx-pop']
assert all(k in hx for k in dead_hx)
scoped = [x for x in scoped if x[2] != '.hx-pop']
used = set(DSV) | base_refs
alldefs = {}
for k in L: alldefs.setdefault(k, []).append(L[k][1])
for k in dark_names: alldefs.setdefault(k, []).append(DK[k][1])
for k, (v, bid) in scr_decl.items(): alldefs.setdefault(k, []).append(v)
for o, bid, sc, k, v in scoped: alldefs.setdefault(k, []).append(v)
changed = True
while changed:
    changed = False
    for k, vs in alldefs.items():
        if k in used:
            for v in vs:
                for r in refs(v):
                    if r not in used: used.add(r); changed = True
pruned = sorted(k for k in alldefs if k not in used)
log('안 쓰는 옛 토큰 이름(뺌)', len(pruned))

# ── 5. .screen: 라이트 정의를 :root와 함께 받고, 다른 값만 예외로
light_env = {k: L[k][1] for k in L}
old_scr_env = dict(light_env); [old_scr_env.__setitem__(k, v) for k, (v, bid) in scr_decl.items()]
SCR_EXC = collections.OrderedDict()
for o, bid, sc, k, v in TOK:            # lt-bg의 .screen 예외(라벤더 → 무채색)는 그대로
    if sc == '.screen' and bid == 'lt-bg': SCR_EXC[k] = v
for k, (v, bid) in scr_decl.items():
    if k not in L: SCR_EXC[k] = v
def new_scr_env():
    e = dict(light_env); e.update(SCR_EXC); return e
unified = []
for k in scr_decl:
    if k in SCR_EXC or k in pruned: continue
    a = norm(resolve(old_scr_env[k], old_scr_env)); b_ = norm(resolve(new_scr_env()[k], new_scr_env()))
    if a != b_:
        # 글꼴 목록만 다름(.screen 쪽이 대체 글꼴을 더 적음): Pretendard가 늘 실려 있어 같은 글꼴 → 하나로
        fo = norm(resolve(old_scr_env['--font-family-pretendard'], old_scr_env)); fn = norm(resolve(light_env['--font-family-pretendard'], light_env))
        if a.replace(fo, fn) == b_:
            unified.append(k); continue
        SCR_EXC[k] = scr_decl[k][0]
log('.screen 예외', list(SCR_EXC), '글꼴 목록만 달라 하나로 합친 것', len(unified))
scr_only_new = [k for k in L if k not in scr_decl and k not in pruned]
log('.screen에 새로 라이트 고정되는 이름(예전엔 다크 값을 물려받음)', scr_only_new)

# ── 6. tokens.css 쓰기
def fmt(decls, ind='  '):
    return '\n'.join('%s%s: %s;' % (ind, k, v) for k, v in decls)
ORIGIN = [
    ('3. 시안 쉘 토큰 — 쉘 배경 · 둥근 모서리 · 머리 높이 · 움직임 등 시안 화면 전용 이름',
     ('s4-round', 'fix-1130', 's6-flow', 'lt-bg', 's5-gnb-h')),
    ('4-1. 옛 시안 이름(별칭) — 예전 시안 CSS가 쓰는 이름. 새로 쓰지 말고 DS 의미 토큰을 쓴다',
     ('시안 기본 CSS 3(이름 없던 덩어리)',)),
    ('4-2. 옛 DS 이름(--ds-*) — 예전 DS 전달본 이름. 새로 쓰지 말 것', ('ds-foundation',)),
    ('4-3. 옛 DS 이름 보정', ('ds-skin',)),
]
seen = set(DSV)
sec = []
for title, bids in ORIGIN:
    items = [(k, tok_out(L[k][1])) for k in L if k not in seen and k not in pruned and L[k][2] in bids
             and not (PRIM_RX.match(k) and False)]
    # 원색 이름 꼴(옛 알파 원색)은 글자 값 그대로
    items = [(k, L[k][1] if PRIM_RX.match(k) else v) for k, v in items]
    seen |= {k for k, v in items}
    if items: sec.append((title, items))
left = [k for k in L if k not in seen and k not in pruned]
assert not left, ('구역 없는 토큰', left, [L[k][2] for k in left])

dark_items = [(k, DK[k][1] if PRIM_RX.match(k) else tok_out(DK[k][1])) for k in dark_names if k not in pruned]
exc_items = [(k, tok_out(v)) for k, v in SCR_EXC.items() if k not in pruned]

W = []
W.append('''/* =====================================================================
   BSS SB Studio POC · tokens.css — 색 · 크기 · 글꼴 값을 적는 유일한 파일
   (ds/split.py가 시안 빌드에서 만든다)

   규칙
   - 색값(#… · rgb())은 이 파일에만 적는다. studio.css · layout.css · components.css와
     화면 스크립트(노드형 예시 · 내보내기 문서 CSS)는 var(--…)만 쓴다. 빌드가 검사한다.
   - 값 하나를 바꾸면 쉘 · DS 컴포넌트 · SB 화면(.screen) · 다크 · 내보내기 문서가 함께 바뀐다.
   - 라이트 정의는 :root와 .screen이 같이 받는다. 그래서 SB 화면은 다크 테마에서도 라이트 값이고,
     라이트 값을 고치면 SB 화면도 따라간다(값을 두 번 적지 않는다).
   - 다크는 6번 구역에서 :root[data-theme="dark"]로 바뀌는 값만 다시 적는다.

   차례
   1. DS 토큰(DS 전달본 v2.0.4 · primitive → semantic → component)
   2. 시안 전용 원색(DS 팔레트 밖 · 값 그대로 · 정리 후보)
   3. 시안 쉘 토큰
   4. 옛 이름(별칭)
   5. 내보내기 문서 색(다운로드 HTML · 문서)
   6. 다크 테마
   7. SB 화면(.screen) 예외
   8. 부분 범위 토큰(.hx-pop · .shell)

   색 바꾸는 법
   - 브랜드 · 회색 같은 팔레트: 1번의 primitive 값(--color-t-blue-500 등)을 고친다.
   - 어떤 역할의 색만: 1번 semantic(--color-bg-…, --color-fg-…)이 가리키는 원색을 바꾼다.
   - 다크만: 6번에서 같은 이름을 고친다. 다크 값은 DS에 없어 시안이 정한 값이라, 라이트 원색을
     바꿔도 6번 글자 값은 따라가지 않는다(원색과 값이 같아 var()로 이은 곳만 따라감).
   - 1번은 DS 전달본 사본이다. 시안에서는 여기서 바꿔 보고, 정식 반영은 DS 전달본을 새로 받아 1번을 통째로 갈아 끼운다.
   ===================================================================== */
''')
ds_body = dstxt
ds_body = ds_body.replace('운영용.\n', '운영용. (시안에서는 :root와 .screen이 함께 받음)\n', 1)
assert ds_body.count(':root {') == 1
ds_body = ds_body.replace(':root {', ':root,\n.screen {', 1)
W.append('/* ── 1. DS 토큰 ─────────────────────────────────────────── */\n' + ds_body.strip() + '\n')
W.append('/* ── 2. 시안 전용 원색 — DS 팔레트에 없는 색. 시안 화면이 값 그대로 쓴다(정리 후보: DS 색으로 바꿀 수 있음) */\n:root,\n.screen {\n' +
         '\n'.join('  %s: %s;  /* %s */' % (k, v[0], v[1]) for k, v in EXTRA.items()) + '\n}\n')
for title, items in sec:
    W.append('/* ── %s */\n:root,\n.screen {\n%s\n}\n' % (title, fmt(items)))
W.append('/* ── 5. 내보내기 문서 색 — 다운로드하는 화면 결과물 · 문서 HTML 전용(예전 시안 팔레트). 내보낼 때 값으로 풀어 넣는다 */\n:root {\n' +
         '\n'.join('  %s: %s;%s' % (k, v[0], ('  /* %s */' % v[1]) if v[1] else '') for k, v in DOC.items()) + '\n}\n')
W.append('/* ── 6. 다크 테마 — 라이트와 다른 값만. 원색 이름은 다크 원색으로 덮어씀 */\n:root[data-theme="dark"] {\n%s\n}\n' % fmt(dark_items))
W.append('/* ── 7. SB 화면(.screen) 예외 — 쉘 배경은 연보라, SB 화면은 무채색 */\n.screen {\n%s\n}\n' % fmt(exc_items))
sc_rules = collections.OrderedDict()
for o, bid, sc, k, v in scoped:
    if k in pruned: continue
    sc_rules.setdefault(sc, []).append((k, tok_out(v)))
W.append('/* ── 8. 부분 범위 토큰 */\n' + '\n'.join('%s {\n%s\n}' % (sc, fmt(it)) for sc, it in sc_rules.items()) + '\n')
tokens_css = '\n'.join(W)
# 원색 칸(1 · 2 · 5 · 6 다크 원색 · 옛 원색 이름) 밖 글자 색 세기
os.makedirs(CSSD, exist_ok=True)

# ── 7. 스크립트 안 CSS(노드형 예시 · 내보내기 문서)
def css_sub(css, mp):
    nodes = scan(css); edits = []
    for ctx, nd in walk(nodes):
        if nd['k'] != 'rule': continue
        for d in dscan(css, nd['o'] + 1, nd['c']):
            if d[3].startswith('--') or d[3].lower() in SKIP_PROPS: continue
            v = css[d[4]:d[5]]; nv = mp.sub(v)
            if nv != v: edits.append((d[4], d[5], nv))
    return apply(css, edits)

page = s
M.miss = {}; MD.miss = {}   # 토큰 값(다크 팔레트 등)은 tokens.css에 글자 그대로 남아도 됨
# 7-1. 노드형 예시 CSS(화면 · 내보내기 함께)
i0 = page.index('const NODE_CSS=`') + len('const NODE_CSS=`'); i1 = page.index('`', i0)
node_old = page[i0:i1]; node_new = css_sub(node_old, M)
assert '${' not in node_old and not M.miss, M.miss
page = page[:i0] + node_new + page[i1:]
def rep1(old, new):
    global page
    assert page.count(old) == 1, (page.count(old), old[:80])
    page = page.replace(old, new)
rep1("{const s=document.createElement('style');s.textContent=NODE_CSS;document.head.appendChild(s);}",
     # 게시본은 서비스가 앞에 기본 틀(<head>…</head><body>)을 붙여 링크가 <body> 안에 놓임 → 링크의 부모에 넣는다(머리에 있다고 가정하지 않음)
     "{const s=document.createElement('style');s.id='sb-node-css';s.textContent=NODE_CSS;const l=document.querySelector('link[rel=stylesheet]');if(l&&l.parentNode)l.parentNode.insertBefore(s,l);else document.head.appendChild(s);}")
rep1("return h.replace('</style>',NODE_CSS+'</style>');", "return h.replace('</style>',()=>sbTok(NODE_CSS)+'</style>');")
# 7-2. 노드형 예시 범례 점 색
LG = "[['#B3B9C0','대기'],['#502DFB','진행 중'],['#FF9D3B','편집 중'],['#00A058','완료'],['#ED3B3E','불가']]"
LGM = '.map(c=>`<span><i style="background:${c[0]}"></i>${c[1]}</span>`)'
rep1(LG + LGM, re.sub(r"'(#[0-9A-Fa-f]{6})'", lambda m: "'" + M.token(m.group(1)) + "'", LG) +
     LGM.replace('${c[0]}', '${exp?sbTok(c[0]):c[0]}'))   # 내보낸 HTML에서는 값으로
# 7-3. 화면 결과물 HTML(다운로드 · 캔버스 보기)
a = page.index('function screenHTML(){return `'); a = page.index('<style>', a) + 7; z = page.index('</style>', a)
scss = page[a:z]; assert '${' not in scss and '`' not in scss
page = page[:a] + '${sbTok(`' + css_sub(scss, MD) + '`)}' + page[z:]
# 7-4. 문서 HTML
a = page.index("const DOC_CSS='") + len("const DOC_CSS='"); z = page.index("';", a)
page = page[:a] + css_sub(page[a:z], MD) + page[z:]
rep1('<style>${DOC_CSS}</style>', '<style>${sbTok(DOC_CSS)}</style>')
# 7-5. 옮긴 항목 표시
MV = "st.textContent='.mvn{display:block;margin-top:2px;font-size:12px;color:#8e6a00}'"
rep1(MV, "st.textContent=sbTok('.mvn{display:block;margin-top:2px;font-size:12px;color:" + MD.token('#8e6a00') + "}')")
assert not MD.miss, ('내보내기 CSS에 이름 없는 색', MD.miss)

# 7-6. 이전 버전 미리보기(iframe)에 글꼴 넣기: 글꼴이 css/fonts.css로 빠져 규칙을 못 읽는 경우(다른 출처 · file://) 파일을 바로 불러옴
FO = "const fonts=()=>[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).filter(r=>r instanceof CSSFontFaceRule).map(r=>r.cssText).join('');"
rep1(FO, "const fonts=()=>[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).filter(r=>r instanceof CSSFontFaceRule).map(r=>r.cssText).join('')||'@import url(\"'+new URL('css/fonts.css',document.baseURI).href+'\");';")

# ── 8. 페이지: <style> 덩어리 · 옛 링크 빼고 머리에 공통 CSS 링크
cut = [(b['start'], b['end']) for b in blocks]
# 위치는 원본 s 기준 → 덩어리는 스크립트 밖이라 7번 바꾸기(스크립트 안)와 겹치지 않음. 다시 찾아서 뺀다
out, p0 = [], 0
blocks2, pos = [], 0
scripts2 = [(m.start(), m.end()) for m in re.finditer(r'<script\b[^>]*>.*?</script>', page, re.S)]
while True:
    m = pat.search(page, pos)
    if not m: break
    hit = next(((x, y) for x, y in scripts2 if x <= m.start() < y), None)
    if hit: pos = hit[1]; continue
    pos = m.end(); blocks2.append((m.start(), m.end()))
assert len(blocks2) == len(blocks)
for x, y in blocks2:
    out.append(page[p0:x]); p0 = y
    if page[p0:p0 + 1] == '\n' and (not out[-1] or out[-1].endswith('\n')): p0 += 1
out.append(page[p0:]); page = ''.join(out)
rep1('\n<!-- BSS DS v2 컴포넌트 CSS (개발 전달용 파일): ds/tokens.css(DS 전달본 · 페이지에는 이미 들어 있음) → ds/ds-components.css(포털 v2 React에서 생성) → ds/sb-placement.css(시안 전용) -->\n', '\n')
rep1('<link rel="stylesheet" href="ds/sb-placement.css">', '')
LINKS = ('<!-- 공통 CSS(개발 전달용): fonts(글꼴) → tokens(색 · 크기 값의 유일한 출처 · 라이트 · 다크 · SB 화면) → components(DS 컴포넌트 · layer ds) → studio(시안 화면) → layout(DS 부품 배치) -->'
         '<link rel="stylesheet" href="css/fonts.css">'
         '<link rel="stylesheet" href="css/tokens.css">'
         '<link rel="stylesheet" href="css/components.css">'
         '<link rel="stylesheet" href="css/studio.css">'
         '<link rel="stylesheet" href="css/layout.css">'
         '<script>/* 내보내기 문서(다운로드 HTML)용: CSS 글자 안 var(--토큰)을 지금 tokens.css 값으로 풀어 넣어 파일 하나로 열리게 한다. 내보내기 CSS는 테마 따라 안 바뀌는 원색 토큰만 써서 라이트 · 다크 어디서 내보내도 같다 */'
         'window.sbTok=function(css){var cs=getComputedStyle(document.documentElement);return String(css).replace(/var\\((--[\\w-]+)\\)/g,function(m,n){var v=cs.getPropertyValue(n).trim();return v||m;});};</script>')
vp = re.search(r'<meta name=viewport[^>]*>', page)
page = page[:vp.end()] + LINKS + page[vp.end():]

# ── 9. 파일 쓰기
fonts_css = ('/* Pretendard 글꼴 — 시안 파일 하나로 열리게 글꼴을 data URL로 품음(굵기 400 · 500 · 600 · 700) */\n' +
             '\n'.join(FONTS) + '\n')
comp_css = ('/* DS 컴포넌트 CSS — 포털 v2 React 컴포넌트(v2/src/ds)를 그려서 뽑은 CSS. 값은 tokens.css의 var(--…)만 쓴다.\n'
            '   계층(layer ds)에 넣어 시안 배치 규칙(layout.css · studio.css의 숨김 · 위치 · 바깥 여백)이 DS 기본값보다 앞서게 한다.\n'
            '   손으로 고치지 않는다: 포털 컴포넌트를 고치고 ds/harvest로 다시 뽑는다. */\n@layer ds {\n' + comp.strip() + '\n}\n')
studio_css = ('/* 시안 화면 CSS — 쉘 · 창 · 시안 전용 부품. 색 · 크기 값은 tokens.css의 var(--…)만 쓴다.\n'
              '   덩어리 차례가 곧 적용 차례(뒤가 이김)라 순서를 바꾸지 않는다.\n'
              '   :where(:not(.ds-… · DS 부품 안))는 시안 규칙이 DS 부품 모양에 닿지 않게 하는 울타리(빌드가 붙임). */\n\n' +
              '\n\n'.join('/* ━━ %s ━━ */\n%s' % (lb, c) for lb, c in studio) + '\n')
layout_css = place
for nm, txt in (('fonts', fonts_css), ('tokens', tokens_css), ('components', comp_css), ('studio', studio_css), ('layout', layout_css)):
    open(CSSD + nm + '.css', 'w').write(txt)
open(P, 'w').write(page)

# ── 10. 검사: tokens.css 밖 글자 색 0
def lits(css, where):
    bad = []
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule': continue
        for d in dscan(css, nd['o'] + 1, nd['c']):
            if d[3].lower() in SKIP_PROPS: continue
            for x in find_literals(css[d[4]:d[5]]): bad.append((where, nd['head'][:60], d[3], x[2]))
    return bad
bad = lits(studio_css, 'studio') + lits(comp_css, 'components') + lits(layout_css, 'layout') + lits(node_new, 'NODE_CSS')
for nm, rx in (('screenHTML', r'function screenHTML\(\)\{return `.*?<style>\$\{sbTok\(`(.*?)`\)\}</style>'), ('DOC_CSS', r"const DOC_CSS='(.*?)';")):
    bad += lits(re.search(rx, page, re.S).group(1), nm)
js = ''.join(page[x:y] for x, y in [(m.start(), m.end()) for m in re.finditer(r'<script\b(?![^>]*mk-dev-data)[^>]*>.*?</script>', page, re.S)])
js_hex = [m.group(0) for m in HEX.finditer(js)]
for b_ in bad: print('  글자 색 남음', b_)
log('검사: tokens.css 밖 글자 색', len(bad), '· 스크립트 안 #색 글자(데이터 제외)', len(js_hex), js_hex[:8])
# 내보내기 CSS가 쓰는 토큰은 테마 불변 원색만
exp_names = set(re.findall(r'var\((--[\w-]+)\)', re.search(r"const DOC_CSS='(.*?)';", page, re.S).group(1) + node_new +
                           re.search(r'<style>\$\{sbTok\(`(.*?)`\)\}</style>', page, re.S).group(1)))
inv = set(PRIMS) | set(EXTRA) | set(DOC)
assert exp_names <= inv, exp_names - inv
# 토큰 글자 색 위치 요약
tk_lits = collections.Counter()
cur = None
for line in tokens_css.split('\n'):
    mm = re.match(r'/\* ── (\d)', line)
    if mm: cur = mm.group(1)
    if re.search(r'#[0-9A-Fa-f]{3,8}\b|rgba?\(', line.split('/*')[0]): tk_lits[cur] += 1
log('tokens.css 구역별 글자 색 줄', dict(tk_lits))
sizes = {nm: os.path.getsize(CSSD + nm + '.css') for nm in ('fonts', 'tokens', 'components', 'studio', 'layout')}
log('파일 크기', sizes, '페이지', os.path.getsize(P))
json.dump(dict(pruned=pruned, unified=unified, scr_only_new=scr_only_new, extra=list(EXTRA), doc=list(DOC),
               dark=len(dark_items), light=sum(len(i) for t_, i in sec), lit_studio=dict(used_lit), bad=len(bad)),
          open(B + OUTD + '/css-split.json', 'w'), ensure_ascii=False, indent=1)
