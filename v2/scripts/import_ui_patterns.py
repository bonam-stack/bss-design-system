"""Storyboard 디자인 시스템 › 등록된 UI 패턴(50개)을 포털 데이터로 가져온다.
사용: python3 v2/scripts/import_ui_patterns.py <등록 UI 패턴 페이지를 저장한 HTML> [v2/catalog/ui-patterns.json]
- 패턴마다 놓일 포털 자리(host: 블록 · 컴포넌트 코드)를 아래 HOST로 정한다 (포털 블록 = 묶음, 패턴 = 그 안의 변형)
- 'UX 사용 규칙' 항목은 UIP-<패턴>-NN 번호를 붙여 규칙으로 뽑는다
"""
import sys, re, json, html, datetime

HOST = {
  'layout_content_basic': 'b-content', 'layout_content_columns': 'b-content',
  'layout_form_big': 'b-form', 'layout_form_split': 'b-form', 'layout_form_stack': 'b-form',
  'contextbar_basic': 'b-context-bar', 'contextbar_sub': 'b-context-bar',
  'page_title': 'b-top', 'page_callout': 'b-callout',
  'action_basic': 'b-action', 'action_bottom': 'b-action-bottom',
  'form_input': 'b-form', 'form_input_transfer': 'b-form', 'form_preview': 'b-form',
  'detail_info': 'b-detail-info',
  'search_assist': 'b-search-general', 'search_input': 'b-search-general', 'search_multi_toggle': 'b-search-general',
  'search_multi_wrap': 'b-search-general', 'search_select': 'b-search-general', 'search_select_target': 'b-search-general',
  'search_sub_assist': 'b-search-detail', 'search_sub_general': 'b-search-detail', 'search_sub_instant': 'b-search-detail', 'search_sub_multi': 'b-search-detail',
  'table_basic': 'b-table-basic', 'table_big': 'b-table-big',
  'table_form_drag': 'b-table-edit', 'table_form_expand': 'b-table-edit', 'table_form_inline': 'b-table-edit',
  'table_multi_select': 'b-table-variant', 'table_pivot': 'b-table-variant', 'table_sum': 'b-table-variant', 'table_tree': 'b-table-variant', 'table_vertical': 'b-table-variant',
  'tab_anchor': 'c-tabs', 'tab_content': 'c-tabs', 'tab_page': 'c-tabs',
  'statusbar_paging': 'b-statusbar', 'statusbar_pivot': 'b-statusbar', 'statusbar_scroll': 'b-statusbar', 'statusbar_tree': 'b-statusbar',
  'popup_fixed': 'c-modal', 'popup_full': 'c-modal', 'sidepanel_basic': 'c-side-panel', 'sidepanel_search': 'c-side-panel',
  'alert': 'c-alert', 'dialog': 'c-dialog', 'snackbar': 'c-snackbar', 'toast': 'c-toast',
}
src = open(sys.argv[1], encoding='utf-8').read()
out = []
for m in re.finditer(r'<section class="pattern" id="([a-z_]+)">(.*?)</section>', src, re.S):
    pid, body = m.group(1), m.group(2)
    def g(rx, s=body):
        x = re.search(rx, s, re.S); return html.unescape(re.sub(r'<[^>]+>', '', x.group(1))).strip() if x else ''
    num = g(r'<span class="p-num">(.*?)</span>')
    tag = g(r'<span class="tag tag--area">(.*?)</span>')
    cat = g(r'<span class="p-cat">(.*?)</span>')
    applied = g(r'<p class="p-applied">(.*?)</p>')
    sub = g(r'<span class="subpat-flow">(.*?)</span>')
    comps = [html.unescape(x) for x in re.findall(r'<span class="chip chip--comp">(.*?)</span>', body)]
    kws = [html.unescape(x) for x in re.findall(r'<span class="chip chip--kw">(.*?)</span>', body)]
    spec = re.search(r'<div class="spec-content">(.*?)</div>\s*</details>', body, re.S)
    sections = []
    if spec:
        s = spec.group(1)
        # split by h4 headings; first chunk is intro
        parts = re.split(r'<h4 class="spec-h">(.*?)</h4>', s)
        def table(m):
            rows = []
            for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', m.group(0), re.S):
                cells = [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', c))).strip().replace('|', '/') for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', tr, re.S)]
                rows.append('| ' + ' | '.join(cells) + ' |')
            return '\n' + '\n'.join(rows) + '\n'
        def txt(h):
            # 표는 '| 칸 | 칸 |' 줄로 (첫 줄이 머리)
            h = re.sub(r'<table[^>]*>.*?</table>', table, h, flags=re.S)
            h = re.sub(r'<li>', '\n- ', h); h = re.sub(r'</p>\s*<p>', '\n\n', h)
            h = re.sub(r'<code>(.*?)</code>', r'`\1`', h, flags=re.S)
            h = re.sub(r'<strong class="lead">(.*?)</strong>', r'**\1** ', h)
            h = re.sub(r'<[^>]+>', '', h); return html.unescape(h).strip()
        sections.append({'title': '', 'text': txt(parts[0])})
        for i in range(1, len(parts), 2):
            sections.append({'title': html.unescape(parts[i]).strip(), 'text': txt(parts[i+1])})
    out.append({'id': pid, 'n': num, 'kind': tag, 'category': cat, 'summary': applied, 'subpatterns': [x.strip() for x in sub.split('→') if x.strip()], 'components': comps, 'keywords': kws, 'sections': sections})
# 첫 덩어리의 굵은 머리말(예: **패턴을 사용하는 상황**)을 섹션 제목으로
for p in out:
    if p['sections'] and not p['sections'][0]['title']:
        m0 = re.match(r'\*\*(.+?)\*\*\s*', p['sections'][0]['text'])
        if m0:
            p['sections'][0]['title'] = m0.group(1).strip()
            p['sections'][0]['text'] = p['sections'][0]['text'][m0.end():]
missing = [p['id'] for p in out if p['id'] not in HOST]
assert not missing, f'놓일 자리를 정하지 않은 패턴: {missing}'
for p in out:
    p['host'] = HOST[p['id']]
    rules = []
    for sec in p['sections']:
        if sec['title'].startswith('UX 사용 규칙'):
            for line in sec['text'].split('\n'):
                t = line.strip()
                if t.startswith('- '):
                    rules.append(t[2:].strip())
    pre = 'UIP-' + p['id'].upper().replace('_', '-')
    p['rules'] = [{'id': f'{pre}-{i + 1:02d}', 'text': t} for i, t in enumerate(rules)]
data = {
  '$description': 'Storyboard 디자인 시스템 › 등록된 UI 패턴. scripts/import_ui_patterns.py가 만든다. host = 이 패턴이 놓이는 포털 블록 · 컴포넌트(패턴은 그 안의 변형). rules = UX 사용 규칙(UIP-<패턴>-NN).',
  'source': {'name': 'Storyboard 디자인 시스템 › 등록된 UI 패턴', 'count': len(out), 'imported': datetime.date.today().isoformat()},
  'patterns': out,
}
# 목록(가벼움: 메뉴 · 검색 · 블록 목록용)과 전체(문서를 열 때 불러옴)를 나눈다
dest = sys.argv[2] if len(sys.argv) > 2 else 'v2/catalog/ui-patterns.json'
full = dest.replace('.json', '-full.json')
json.dump(data, open(full, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(full, 'a').write('\n')
light = {**data, '$description': data['$description'] + ' 전체 내용(sections · rules)은 ui-patterns-full.json', 'patterns': [{k: v for k, v in p.items() if k not in ('sections', 'rules')} | {'ruleCount': len(p['rules'])} for p in out]}
json.dump(light, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(dest, 'a').write('\n')
print(len(out), '패턴 ·', sum(len(p['rules']) for p in out), '규칙 →', dest, '·', full)
