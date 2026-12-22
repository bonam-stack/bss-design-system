#!/usr/bin/env python3
"""Figma 'BSS Block List' 섹션 → v2/catalog/sb-block-list.json + v2/src/site/sbl/img/*.webp

쓰는 법: python3 v2/scripts/build_sb_block_list.py   (Pillow 필요 · FIGMA_TOKEN 환경변수가 있으면 그 토큰으로 읽는다)
이름 · 레이어 ID · 안에 든 블록 · 쓰는 컴포넌트 · 그림은 Figma에서 읽고, 묶음 · 연결(SB 블록 · DS · 가이드) · 메모는 아래 CARDS에 적는다.
CARDS에 없는 새 카드가 Figma에 있으면 이름을 알려 주고 멈춘다(빠뜨리지 않게).
"""
import io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FILE, NODE = 'AHtYIiVZpu0CIhUkD0labD', '95578:701450'
V2 = Path(__file__).resolve().parents[1]
IMG = V2 / 'src/site/sbl/img'

PC, NODE_G, MO = 'PC Shell', 'PC Shell › 노드 화면', 'Mobile Shell'
STD, EDIT, COMP, BLK, TMP = '패턴 › 표준기능', '패턴 › 편집', '컴포넌트', '블록', '임시 · ID 미정'
GROUPS = [PC, NODE_G, MO, STD, EDIT, COMP, BLK, TMP]
# 노드 id: (묶음, 주소 이름(ID가 없는 카드만), SB 블록, DS 코드, 가이드 문서, 메모)
CARDS = {
    '97860:205659': (PC, None, [], ['b-gnb'], ['layout-gnb'], []),
    '97860:136346': (PC, None, [], ['b-lnb'], ['layout-lnb'], []),
    '97860:136198': (PC, None, ['contextbar_basic', 'contextbar_sub'], ['b-context-bar'], [], []),
    '97860:136124': (PC, None, [], [], [], []),
    '97860:136272': (PC, None, [], [], ['layout-work', 'mod-general-overview'], []),
    '95578:701491': (PC, None, ['page_title'], ['b-top'], ['mod-general-overview'], []),
    '95578:701471': (PC, None, ['page_callout'], ['b-callout'], ['mod-general-overview'], []),
    '96160:81915': (PC, None, ['search_input', 'search_select', 'search_select_target', 'search_assist', 'search_multi_toggle', 'search_multi_wrap'], ['b-search-general'], ['search-conditions'], []),
    '95578:701451': (PC, None, ['detail_info'], ['b-detail-info'], [], []),
    '96261:85176': (PC, None, ['tab_page', 'tab_anchor', 'tab_content'], ['c-tabs'], [], []),
    '98345:163504': (PC, None, ['layout_content_basic', 'layout_content_columns'], ['b-content'], ['layout-content'], []),
    '96160:85054': (PC, None, ['search_sub_general', 'search_sub_instant', 'search_sub_assist', 'search_sub_multi'], [], ['search-detail'], []),
    '98580:190992': (PC, None, ['action_basic'], ['b-action'], [], []),
    '109110:168300': (PC, None, ['action_bottom'], [], ['layout-action'], []),
    '108734:216433': (PC, None, ['table_basic'], ['b-table-basic'], ['grid-basic-behavior'], []),
    '99227:186204': (PC, None, ['statusbar_paging', 'statusbar_scroll', 'statusbar_tree', 'statusbar_pivot'], ['b-statusbar'], [], []),
    '96274:78597': (PC, None, [], [], ['view-transitions'], []),
    '96274:79529': (PC, None, ['sidepanel_basic', 'sidepanel_search'], ['c-side-panel'], ['option-panel'], []),
    '96274:92800': (PC, None, ['popup_fixed'], ['c-modal'], ['popup'], ['가로 사이즈 조절 가능하도록 변경 되었습니다. (11/24)']),
    '96274:93419': (PC, None, [], [], ['utility-popup'], ['유틸리티 팝업은 사용하지 않습니다. 꼭 필요한 경우 PL분들께 문의 주세요']),
    '96274:79440': (PC, None, ['popup_full'], ['c-modal'], ['view-full-popup'], []),
    '96619:131952': (PC, None, ['dialog'], ['c-dialog'], ['resp-dialog'], []),
    '96619:133314': (PC, None, ['alert'], ['c-alert'], ['resp-dialog'], []),
    '96619:133342': (PC, None, ['toast'], ['c-toast'], ['resp-toast'], []),
    '96619:133370': (PC, None, ['snackbar'], ['c-snackbar'], ['resp-toast'], []),
    '96619:133398': (PC, None, [], [], ['resp-error-page', 'resp-permission'], []),
    '107493:166480': (NODE_G, None, [], [], ['layout-node'], []),
    '107493:165756': (NODE_G, None, [], ['b-node'], ['layout-node'], []),
    '107493:166092': (NODE_G, None, [], ['b-hud'], ['layout-node'], []),
    '107493:165840': (NODE_G, None, [], ['b-actionbar'], ['layout-node'], []),
    '107493:165924': (NODE_G, None, [], [], ['layout-node'], []),
    '107493:166008': (NODE_G, None, [], [], ['layout-node'], []),
    '97860:128966': (MO, None, [], [], ['layout-mobile'], []),
    '107450:160720': (MO, None, [], [], ['layout-mobile'], []),
    '107450:161013': (MO, None, [], [], ['layout-mobile'], []),
    '107450:161131': (MO, None, [], [], ['layout-mobile'], []),
    '107450:161205': (MO, None, [], [], ['layout-mobile'], []),
    '107450:161240': (MO, None, [], [], ['layout-mobile'], []),
    '125202:153842': (MO, 'ms-bottom-sheet', [], [], ['ui-comp-bottom-sheet'], []),
    '125202:153856': (MO, 'ms-side-navigation', [], [], ['layout-mobile'], []),
    '125202:153884': (MO, 'ms-file-upload', [], [], ['form-file-upload'], []),
    '125202:153978': (MO, 'ms-input', [], [], [], []),
    '125202:153870': (MO, 'ms-table-common', [], [], [], []),
    '125202:153950': (MO, 'ms-table-fullview', [], [], ['grid-fullview'], []),
    '125202:153964': (MO, 'ms-virtual-keyboard', [], [], ['ui-comp-autocomplete-osk'], []),
    '107591:34874': (STD, 'address-search', [], [], ['std-address'], []),
    '107591:32885': (STD, 'file-upload', [], [], ['form-file-upload'], []),
    '107591:32281': (STD, 'excel-upload', [], [], ['grid-excel-upload'], []),
    '107790:152570': (STD, 'file-download', [], [], ['std-file-download'], []),
    '105362:32915': (STD, 'text-search', [], [], ['std-text-search'], []),
    '125061:197437': (STD, 'value-find', [], [], ['std-value-find'], []),
    '125720:68011': (STD, 'table-fullview', [], [], ['grid-fullview'], []),
    '125202:213388': (STD, 'value-copy', [], [], ['std-value-copy'], []),
    '107591:35425': (STD, 'step-search', ['sidepanel_search', 'search_assist'], [], ['std-target-customer'], []),
    '125720:131903': (EDIT, 'autocomplete-keyboard', [], [], ['ui-comp-autocomplete-osk'], []),
    '105362:31429': (COMP, 'list', [], [], ['ui-comp-list'], []),
    '105362:31647': (COMP, 'container', [], [], ['ui-comp-container'], []),
    '105362:56352': (COMP, 'graph', [], [], ['ui-comp-graph'], []),
    '105667:29919': (COMP, 'special-input', ['form_input_transfer'], [], ['ui-comp-input-extended'], []),
    '125202:212758': (COMP, 'column-setting', [], [], ['ui-comp-table'], []),
    '105362:31918': (COMP, 'feedback', [], ['c-progress-bar'], ['ui-comp-feedback'], []),
    '125182:152792': (COMP, 'pagination-short', [], ['c-pagination'], ['ui-comp-pagination'], []),
    '125720:70117': (COMP, 'divider', [], ['c-divider'], ['ui-comp-divider'], []),
    '105362:32208': (BLK, 'split-block', ['layout_form_split'], [], ['mod-split-content'], []),
    '125202:212184': (TMP, 'table-header', [], ['c-table-header'], ['ui-comp-table'], ['컴포넌트 리스트에 존재. 추가 수록 필요']),
    '125202:213362': (TMP, 'widget-board', [], [], ['widget-board'], []),
    '125202:213290': (TMP, 'home-block', [], [], ['home-comp'], []),
    '125202:213375': (TMP, 'utility-popup-tmp', [], [], ['utility-popup'], []),
}
# 같은 블록의 다른 쓰임을 그린 카드 → 그 블록 문서에 그림으로 더한다
EXTRA = {'110695:81667': '97860:136272'}


def get(url):
    h = {'X-Figma-Token': os.environ['FIGMA_TOKEN']} if os.environ.get('FIGMA_TOKEN') else {}
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=100).read()


def seen(n):
    if n.get('visible') is False:
        return
    yield n
    for c in n.get('children', []):
        yield from seen(c)


def texts(n):
    return [x['characters'].strip() for x in seen(n) if x['type'] == 'TEXT' and x['characters'].strip()]


def main():
    from PIL import Image, ImageChops
    src = os.environ.get('SB_LIST_JSON')  # 이미 받아 둔 응답으로 돌릴 때
    d = json.loads(Path(src).read_text() if src else get(f'https://api.figma.com/v1/files/{FILE}/nodes?ids={NODE}'))
    R = next(iter(d['nodes'].values()))
    comps, sets = R['components'], R['componentSets']
    cat = json.loads((V2 / 'catalog/catalog.json').read_text())['items']
    norm = lambda s: re.sub(r'[^a-z]', '', s.lower())
    ds = {norm(i['name']): i['code'] for i in cat if i['kind'] == 'comp'}
    ds.update({'button': 'c-button', 'popup': 'c-modal'})
    cards = {}
    for n in R['document']['children']:
        ch = n.get('children', [])
        if n['type'] == 'FRAME' and len(ch) > 1 and any('StoryBoard' in t for t in texts(ch[0])[:2]) and ch[0]['name'] != 'Index':
            cards[n['id']] = n
    skip = set(EXTRA)
    lost = [f"{i} {cards[i]['name']}" for i in cards if i not in CARDS and i not in skip]
    gone = [i for i in [*CARDS, *EXTRA] if i not in cards]
    if lost or gone:
        sys.exit(f'CARDS와 Figma가 다름\n  새 카드: {lost}\n  없어진 카드: {gone}')

    def head(n):
        return [t for t in texts(n['children'][0])[1:]]

    # Figma 목차(Block List · Content List): 레이어 ID 목록과 'New (v2.6)' 표시
    index = [t for n in R['document']['children'] if n.get('children') and n['children'][0]['name'] == 'Index' for t in texts(n)]
    flat = lambda t: re.sub(r'\(.*?\)|[^0-9a-zA-Z가-힣]|하기', '', t.split('>')[-1])
    new = {flat(a) for a, b in zip(index, index[1:]) if b.startswith('New')}
    listed = {m for t in index for m in re.findall(r'\[#([\w-]+)\]', t)}

    out = []
    for nid, (group, slug, sb, dsc, docs, notes) in CARDS.items():
        n = cards[nid]
        h = head(n)
        m = re.search(r'\[#([\w-]+)\]', ' '.join(h[1:]))
        lid = m.group(1) if m else None
        rest = [t for c in n['children'][1:] for t in texts(c)]
        status = 'tbd' if 'TBD' in rest else 'todo' if '작업필요' in rest else 'off' if any('사용하지 않습니다' in x for x in notes) else 'ready'
        inner, used = [], []
        for c in n['children'][1:]:
            for x in seen(c):
                mm = re.fullmatch(r'\[?#((?:b|TB)-ps-\w+)\]?', x['name'].strip())
                if mm and mm.group(1) != lid and mm.group(1) not in inner:
                    inner.append(mm.group(1))
                if x['type'] == 'INSTANCE':
                    k = comps.get(x['componentId'], {})
                    nm = sets.get(k.get('componentSetId'), {}).get('name') or k.get('name') or ''
                    code = ds.get(norm(re.sub(r'^TC-', '', nm)))
                    if code and code not in used:
                        used.append(code)
        # Figma 카드 안 안내 글 (그림 속 예시 글과 구분되는 것만)
        for t in rest:
            if re.search(r'필요시 임시 사용|업데이트 예정|v2\.4버전', t):
                notes = [*notes, re.sub(r'\s*\n\s*', ' ', t)]
        slug = lid or slug
        out.append({'id': slug, 'layerId': f'#{lid}' if lid else None, 'name': re.sub(r'_v[\d.]+$', '', h[0]).strip(), 'group': group, 'status': status,
                    'isNew': group in (STD, EDIT, COMP, BLK) and flat(re.sub(r'_v[\d.]+$', '', h[0])) in new, 'nodeId': nid, 'images': [], 'inner': inner,
                    'sb': sb, 'ds': dsc, 'components': [c for c in used if c not in dsc], 'docs': docs, 'notes': notes})
    dup = {o['id'] for o in out if sum(p['id'] == o['id'] for p in out) > 1}
    if dup:
        sys.exit(f'주소 이름이 겹침: {dup}')

    ids = {o['layerId'][1:] for o in out if o['layerId']}
    if ids != listed:
        print('주의: 목차와 카드의 레이어 ID가 다름 — 목차에만', sorted(listed - ids), '· 카드에만', sorted(ids - listed))
    if len(new) != sum(o['isNew'] for o in out):
        print('주의: New 표시를 다 찾지 못함', sorted(new))

    want = [o['nodeId'] for o in out if o['status'] in ('ready', 'off')] + list(EXTRA)
    raw = os.environ.get('SB_LIST_RAW')  # 이미 받아 둔 카드 그림(<노드 id>.png) 폴더로 돌릴 때
    urls = {}

    def render(b):
        u = f"https://api.figma.com/v1/images/{FILE}?format=png&scale=1&ids={','.join(b)}"
        for k in range(3):
            try:
                return json.loads(get(u))['images']
            except (TimeoutError, OSError):
                if k == 2:
                    raise

    if not raw:
        with ThreadPoolExecutor(4) as ex:
            for r in ex.map(render, [want[i:i + 4] for i in range(0, len(want), 4)]):
                urls.update(r)
    IMG.mkdir(parents=True, exist_ok=True)
    by = {o['nodeId']: o for o in out}

    def shot(nid):
        png = (Path(raw) / f"{nid.replace(':', '-')}.png").read_bytes() if raw else urllib.request.urlopen(urls[nid], timeout=100).read()
        im = Image.open(io.BytesIO(png)).convert('RGB')
        n = cards[nid]
        y0 = n['absoluteBoundingBox']['y']
        top = round(max(n['children'][0]['absoluteBoundingBox']['height'], min(c['absoluteBoundingBox']['y'] for c in n['children'][1:] if c.get('visible') is not False and c['absoluteBoundingBox']['y'] - y0 > 100) - y0 - 24))
        # 머리(제목 · ID)를 떼고 바탕 여백을 자른다
        im = im.crop((8, top + 2, im.width - 8, im.height - 40))
        box = ImageChops.difference(im, Image.new('RGB', im.size, im.getpixel((2, 2)))).convert('L').point(lambda v: 255 if v > 6 else 0).getbbox() or (0, 0, *im.size)
        im = im.crop((max(0, box[0] - 24), max(0, box[1] - 24), min(im.width, box[2] + 24), min(im.height, box[3] + 24)))
        o = by[EXTRA.get(nid, nid)]
        f = f"{o['id']}{'-2' if nid in EXTRA else ''}.webp"
        im.save(IMG / f, 'WEBP', quality=88, method=6)
        return o, {'file': f, 'w': im.width, 'h': im.height, 'caption': head(n)[0] if nid in EXTRA else ''}

    with ThreadPoolExecutor(6) as ex:
        for o, i in ex.map(shot, want):
            o['images'].append(i)
    keep = {i['file'] for o in out for i in o['images']}
    for f in IMG.glob('*.webp'):
        if f.name not in keep:
            f.unlink()
    data = {'$description': 'SB라이브러리 › Block List. Figma BSS Block List의 블록 · 패턴과 레이어 ID. 생성: scripts/build_sb_block_list.py (직접 고치지 않는다). status: ready 견본 있음 · tbd 정의 전(TBD) · todo 작업필요 · off 쓰지 않음',
            'source': {'name': 'NEXT BSS StoryBoard Guide · Block List', 'version': '2.6', 'date': '2026-12-22', 'fileKey': FILE, 'nodeId': NODE}, 'groups': GROUPS, 'blocks': out}
    (V2 / 'catalog/sb-block-list.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    print(len(out), '개 ·', len(keep), '장')


main()
