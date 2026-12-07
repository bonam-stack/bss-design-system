/* 시안 컨트롤 → DS 컴포넌트 마크업 변환(window.DSM.up). 시안 5 화면은 JS 글 틀(템플릿)이 그리므로, 요소가 생길 때마다 아래 대응표대로
   포털 v2 React 컴포넌트와 같은 구조 · 클래스로 바꾼다. 원래 클래스(.pill · .mk-btn …)는 동작 연결(JS · 배치)용으로 남는다.
   모양은 ds/ds-components.css만 정한다(시안 모양 CSS는 빌드 때 DS 부품에서 빠짐 · ds/css_iso.py).
   대응표 = 개발 전달 기준: 시안 클래스 → DS 컴포넌트 · 속성. 대응표에 없는 요소는 시안 요소(DS에 해당 컴포넌트 없음 · 보고서 참고). */
(function () {
  var D = window.DSM;
  var FOCUS = '<span aria-hidden="true" data-part="focusRing" class="ds-button__focusring"></span>';
  var SKIP = '.screen, .mk-cv-node, #s4-nods-lg, #mk-dv, #mk-dv-btn, iframe, .ds-date-field__root, .ds-calendar__root'; /* 날짜 칸 · 달력은 DSM이 DS 구조로 만든 것(안의 단추 · 칸을 다시 바꾸지 않음) */
  /* v42: 화면 정보 표(.mk-sx-info)를 화면 카드(.screen) 안 맨 위로 옮김 → 표 안 '케이스 지정' · 제공 채널 배지는 SB 화면 내용이 아니라 스튜디오 UI라 그대로 DS로 바꿈 */
  function skipped(e) { var s = e.closest(SKIP); return !!s && !(s.classList.contains('screen') && e.closest('.screen > .mk-sx-info')); }
  /* ── Button 대응표: [선택자, type, appearance, size, 옵션]. 위에서부터 처음 맞는 것. 글자 없이 아이콘만 있으면 square · round → icon(같은 appearance · 크기)
     옵션 close: 닫기(아이콘을 DS line/close로) */
  var BTN = [
    /* 주 동작 */
    ['.pill.dark.sm', 'square', 'primary', 'small'],
    ['.pill.dark', 'square', 'primary', 'large'],
    /* 새 SB 생성: 시안의 '＋'(CSS ::before 글자)를 DS 앞 아이콘(line/plus)으로 — 기획 내용 그대로 */
    ['.dr-new', 'square', 'primary', 'large', { lead: 'line/plus' }],
    /* 12/07 컨펌 페이지 댓글 f950ed90: 표 위 버튼은 작게 — 화면 목록 확인 '+ 화면 추가' large 40 → small 28 */
    ['#mk-sl21 .mk-sl21-ad > .pill', 'square', 'base', 'small'],
    ['.pill.sm, #acc64-p .s4-as-b', 'square', 'base', 'small'],
    ['.pill', 'square', 'base', 'large'],
    ['#mk-vw-empty .mk-sx-out.primary, .mk-gt-go:not(.is-sub)', 'square', 'primary', 'medium'],
    ['.mk-gt-go.is-sub', 'square', 'secondary', 'medium'],
    ['#mk-new .mk-btn.gh, .lnk7', 'text', 'accent'],
    /* 12/06(A안): 모달 아래 버튼 = 포털 Modal 아래 버튼(xlarge 48 · 주 동작 primary, 나머지 secondary) — 새 SB 만들기(생성 · 취소) · 업무 미리보기(닫기) */
    ['#mk-new .mk-nw-sub > .mk-btn.pri', 'square', 'primary', 'xlarge'],
    ['#mk-new .mk-nw-sub > .mk-btn, .mk-pv-f > .mk-btn', 'square', 'secondary', 'xlarge'],
    /* 같은 날: 입력 자료 창 아래 'SB 갱신' 버튼 셋(시안 테두리 단추 28) = DS Button square base small(28 · 크기 · 자리 그대로) */
    ['.mk-sx-ub', 'square', 'base', 'small'],
    ['.mk-btn.pri', 'square', 'primary', 'medium'],
    ['.mk-btn.sm', 'square', 'base', 'small'],
    ['.mk-btn:not(.mk-ws-r)', 'square', 'base', 'medium'],
    /* SB 화면 도구 줄 배율(축소 · 확대 · 화면 맞춤): v38 small 28(댓글 110937e5 · 탭 글자 줄과 가운데 맞춤 · 아래 구분선과 6 띄움) */
    ['.mk-sx-zm > button, .mk-cv-zm > button', 'square', 'base', 'small'],
    ['.mk-sx-outs .mk-sx-out', 'square', 'base', 'medium'],
    /* 머리줄 · 도구 아이콘 */
    /* 머리줄 아이콘(ID 검색 · 새 SB · 테마): 테두리 없는 iconPlain large(시안 머리줄 모양 유지). 알림(.td-b)은 개수 배지를 품어 시안 */
    ['header.top .top-r > .gbtn:not(.td-b)', 'iconPlain', null, 'large'],
    /* 12/06(시안 7 댓글 20eb3efa): 'ID 검색' 창(모달) 닫기 = 포털 Modal 닫기와 같은 iconPlain large + line/close(전에는 테두리 있는 icon base medium 36) */
    ['#sk-ov .sk-x', 'iconPlain', null, 'large', { close: 1 }],
    /* 12/06(채팅 '모달버튼 다 통일' · A안 = DS 종류별): 떠 있는 창(UI 교체 · 디스크립션 · 입력 자료 · 상세 업무) 닫기 = 포털 SidePanel 닫기(iconPlain medium 16 + line/close) */
    /*   전체 화면 캔버스 보기의 오른쪽 디스크립션 패널(.vw-r.mk-cvr) 닫기도 화면별 보기 디스크립션 닫기와 같은 medium(전에는 창 닫기 묶음 large에 섞여 있었음) */
    ['#swp .swp-h .gbtn[data-act="swap-close"], .vw-r .dsc-head > button[aria-label$="닫기"], .mk-sx-x, .vw-r .mk-cv-x', 'iconPlain', null, 'medium', { close: 1 }],
    /* 같은 날: 팝오버(확인 필요 · 편집 방법) 닫기 = 포털 Popover 닫기(iconPlain small 14 + line/close · 20 칸 가운데는 s6-layer) */
    ['.s5-pop-x', 'iconPlain', null, 'small', { close: 1 }],
    ['#swp .swp-h .gbtn', 'icon', 'base', 'medium'],
    ['.sb-top', 'icon', 'base', 'large'],
    ['.vw-r .dsc-head .dsc-mode', 'text', 'base'],
    ['#mk-ch-x, #mk-lcol, #mk-lexp, .mk-sl21-ib, .vw-act .gbtn, .vw-r .dsc-head > button[aria-label]', 'iconPlain', null, 'large'],
    /* 창 닫기(시안 창): DS 닫기와 같은 iconPlain large + line/close */
    ['.nsb-x, .mk-atl21-x, .mk-pv-x, .mk-ia-x[aria-label$="닫기"]', 'iconPlain', null, 'large', { close: 1 }],
    /* 둥근 글자 버튼 */
    ['header.top .acc64', 'round', 'base', 'medium', { drop: '.av' }],  /* 계정: 시안대로 이름만(사람 아이콘 없음) */
    ['.proj, .wk-mp button, .stx-b', 'round', 'base', 'small'],
    /* 창 닫기(포털 틀 · 단계 상세 · 화면 창): 위 창 닫기와 같은 iconPlain large + line/close */
    ['.pt-top .gbtn[aria-label$="닫기"], .gbtn[data-act="step-close"], .gbtn[data-pg="x"]', 'iconPlain', null, 'large', { close: 1 }],
    /* 12/06(시안 7 댓글 b0e28dad '엑스버튼 다 통일'): SB 캔버스(전체 화면) 닫기도 같은 iconPlain large + line/close(전에는 테두리 상자 32 안 글자 '×').
       옆 '단축키' · '댓글'은 켜고 끄는 단추(aria-pressed)라 위 원칙대로 시안 그대로 */
    ['#cv .cv-x', 'iconPlain', null, 'large', { close: 1 }],
    /* 머리줄 '관리'(옆 계정 단추와 같은 줄): round base medium */
    ['#adm60-b', 'round', 'base', 'medium'],
    /* 글자 링크형 단추: 케이스 지정 · 속성 › */
    ['.s5-csb, .bp68-dr', 'text', 'accent'],
    /* SB 화면 도구 줄 아이콘 단추 */
    ['.s5-outb', 'icon', 'base', 'small'], /* v38 small(댓글 110937e5) */
    /* 아틀라스 결과 변경 카드의 고르기(반영 · 무시 · 보류): 한 번 누르면 상태 배지로 바뀌는 동작 단추 */
    ['.mk-atl21-seg > button[data-act="atl21-pick"]', 'square', 'base', 'small'],
    /* 고르기 단추(켜짐 · 꺼짐이 appearance로 갈림) — React <Button appearance={on ? A : B} aria-pressed={on}>. 옵션 pressed: aria-pressed="true"일 때 appearance,
       on: .on일 때 appearance, ul: 'off'면 꺼진 쪽만 밑줄(React showUnderline) */
    ['.mk-sx-bar .mk-sx-tg:not(.dsc-tg)', 'icon', 'base', 'small', { pressed: 'accent' }] /* v38 small(댓글 110937e5) */
  ];
  var BTN_SEL = BTN.map(function (r) { return r[0]; }).join(', ');
  function kind(type) { return type === 'iconPlain' ? 'icon-plain' : type; }
  function iconSize(sz) { return sz === 'xlarge' ? 'large' : (sz || 'medium'); }
  function isSvg(n) { return n.nodeType === 1 && n.tagName.toLowerCase() === 'svg'; }
  function meaningful(n) { return n.nodeType === 1 ? !n.hasAttribute('hidden') || true : (n.nodeType === 3 && n.nodeValue.trim() !== ''); }
  function fitSvg(s) { s.setAttribute('width', '100%'); s.setAttribute('height', '100%'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); return s; }
  function wrapIcon(s) { var sp = document.createElement('span'); sp.setAttribute('aria-hidden', 'true'); sp.appendChild(fitSvg(s)); return sp; }
  /* 이미 변환된 단추에서 원래 내용 꺼내기(글자를 textContent로 바꾼 경우 등 다시 변환할 때) */
  function contents(b) {
    var out = [];
    [].slice.call(b.childNodes).forEach(function (n) {
      if (n.nodeType === 1 && n.getAttribute('data-part') === 'focusRing') return;
      if (n.nodeType === 1 && n.hasAttribute('data-dsup')) { /* 변환기가 만든 감싸개: 라벨이면 안의 내용, 아이콘 칸이면 그 아이콘 */
        var c = n.matches('[data-dsup-c]') ? n : n.querySelector('[data-dsup-c]');
        if (c) [].slice.call(c.childNodes).forEach(function (x) { out.push(x); });
        else [].slice.call(n.querySelectorAll('svg')).forEach(function (x) { out.push(x); });
        return;
      }
      out.push(n);
    });
    return out;
  }
  function intact(b) {
    var l = b.lastElementChild;
    if (!l || l.getAttribute('data-part') !== 'focusRing') return false;
    for (var n = b.firstChild; n; n = n.nextSibling) { if (n === l) continue; if (n.nodeType === 3 && n.nodeValue.trim()) return false; if (n.nodeType === 1 && !n.hasAttribute('data-dsup')) return false; }
    return true;
  }
  function isOn(b, opt) { return opt.pressed ? b.getAttribute('aria-pressed') === 'true' : opt.on ? b.classList.contains('on') : false; }
  function appOf(b, r) { var opt = r[4] || {}; return isOn(b, opt) ? (opt.pressed || opt.on) : r[2]; }
  /* 밑줄(React showUnderline): text 단추 글 칸 안, 라벨 뒤 span.ds-button__underline */
  function syncUl(b, r) {
    var opt = r[4] || {}; if (!opt.ul) return;
    var w = b.querySelector(':scope > span[data-dsup]:not([class])'); if (!w) return;
    var want = opt.ul === 'off' ? !isOn(b, opt) : true, u = w.querySelector(':scope > .ds-button__underline');
    if (want && !u) { u = document.createElement('span'); u.className = 'ds-button__underline'; w.appendChild(u); } else if (!want && u) u.remove();
  }
  function syncApp(b, r) {
    var app = appOf(b, r); if (!app || r[1] === 'iconPlain' || b.classList.contains('ds-button--' + app)) return syncUl(b, r);
    ['primary', 'secondary', 'base', 'accent', 'danger'].forEach(function (a) { b.classList.remove('ds-button--' + a); });
    b.classList.add('ds-button--' + app); syncUl(b, r);
  }
  function upButton(b, r) {
    if (b.__dsup && intact(b)) return syncApp(b, r);
    var type = r[1], app = appOf(b, r), size = r[3], opt = r[4] || {};
    var ns = contents(b), svgs = ns.filter(isSvg), txt = ns.filter(function (n) { return !isSvg(n) && (n.nodeType === 1 ? (n.textContent.trim() !== '' && !n.hasAttribute('hidden')) : n.nodeType === 3 && n.nodeValue.trim() !== ''); });
    if (opt.close) { svgs = []; ns = []; txt = []; }
    if (opt.drop) ns.forEach(function (n) { if (n.nodeType === 1 && n.matches(opt.drop)) n.hidden = true; }); /* DS에 없는 부품(글자 아바타 등)은 숨김 */
    if (opt.drop) txt = txt.filter(function (n) { return !(n.nodeType === 1 && n.hidden); });
    if (opt.lead && !(ns.length && isSvg(ns[0]))) { var tl = document.createElement('div'); tl.innerHTML = D.svg(opt.lead); if (tl.firstChild) { ns.unshift(tl.firstChild); svgs.unshift(ns[0]); } }
    if (!txt.length && (type === 'square' || type === 'round')) { type = 'icon'; size = iconSize(size); }
    /* 클래스: 지난 ds-button-- 꾸밈 지우고 새로 */
    [].slice.call(b.classList).forEach(function (c) { if (/^ds-button--/.test(c)) b.classList.remove(c); });
    b.classList.add('ds-button__root', 'ds-button--' + kind(type));
    if (type !== 'iconPlain') b.classList.add('ds-button--' + app);
    if (type !== 'text') b.classList.add('ds-button--' + size);
    if (!b.hasAttribute('type') && !b.closest('form')) b.setAttribute('type', 'button');
    var frag = document.createDocumentFragment();
    if (type === 'icon' || type === 'iconPlain') {
      var s = svgs[0];
      if (opt.close || !s) { var t = document.createElement('div'); t.innerHTML = D.svg('line/close'); s = t.firstChild; }
      if (!s) return;
      /* 아이콘 단추: 아이콘 하나 + 포커스 링(React와 같음). 나머지(숨은 글자 등)는 버림 */
      var ic = wrapIcon(s); ic.setAttribute('data-dsup', ''); frag.appendChild(ic);
      if (b.classList.contains('dm-b')) { /* 다크 모드 단추: 해 · 달 아이콘 중 지금 모드에 맞는 하나만 칸에(바뀌면 dmIcon이 갈아 끼움) */
        if (!b.__dm) b.__dm = svgs.slice(); dmIcon(b, ic);
      }
    } else {
      var lead = ns.length && isSvg(ns[0]) && txt.length ? ns[0] : null;
      var trail = ns.length > 1 && isSvg(ns[ns.length - 1]) && txt.length ? ns[ns.length - 1] : null;
      if (lead) { var ls = document.createElement('span'); ls.className = 'ds-button__iconslot'; ls.setAttribute('data-dsup', ''); ls.appendChild(wrapIcon(lead)); frag.appendChild(ls); }
      var lab = document.createElement('span'); lab.className = 'ds-button__label'; lab.setAttribute('data-dsup-c', '');
      ns.forEach(function (n) { if (n !== lead && n !== trail) lab.appendChild(n); });
      if (type === 'text') { var w = document.createElement('span'); w.setAttribute('data-dsup', ''); w.appendChild(lab); frag.appendChild(w); }
      else { lab.setAttribute('data-dsup', ''); frag.appendChild(lab); }
      if (trail) { var ts = document.createElement('span'); ts.className = 'ds-button__trailing'; ts.setAttribute('data-dsup', ''); ts.appendChild(wrapIcon(trail)); frag.appendChild(ts); }
    }
    var t2 = document.createElement('div'); t2.innerHTML = FOCUS; var fr = t2.firstChild; frag.appendChild(fr);
    b.textContent = '';
    b.appendChild(frag);
    b.__dsup = 1;
    syncUl(b, r);
  }
  function dmIcon(b, ic) {
    ic = ic || b.querySelector('[data-dsup]'); if (!ic || !b.__dm) return;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var want = b.__dm.filter(function (x) { return x.classList.contains(dark ? 'dm-sun' : 'dm-moon'); })[0] || b.__dm[0];
    if (ic.firstChild !== want || ic.childNodes.length !== 1) { ic.textContent = ''; ic.appendChild(fitSvg(want)); }
  }
  function find(el) { for (var i = 0; i < BTN.length; i++) if (el.matches(BTN[i][0])) return BTN[i]; return null; }
  /* 변환이 초점 받은 요소를 옮기면(라벨로 감싸기 · 부품 순서 맞추기) 브라우저가 초점을 풀어 버림(body로).
     React는 요소를 옮기지 않아 초점이 그대로이므로, 같은 요소로 되돌림(글자 칸은 커서 자리까지) */
  function up(root) {
    root = root || document;
    var ae = document.activeElement, ss = null;
    if (!ae || ae === document.body || !(root === document || (root.contains && root.contains(ae)))) ae = null;
    else if (ae.setSelectionRange) { try { ss = [ae.selectionStart, ae.selectionEnd, ae.selectionDirection]; } catch (e) { ss = null; } }
    up0(root);
    if (ae && ae.isConnected && document.activeElement !== ae && (!document.activeElement || document.activeElement === document.body)) {
      ae.focus({ preventScroll: true });
      if (ss && ss[0] != null) { try { ae.setSelectionRange(ss[0], ss[1], ss[2] || 'none'); } catch (e) { /* 커서 없는 칸 */ } }
    }
  }
  function up0(root) {
    var list = [];
    if (root.nodeType === 1 && root.matches && root.matches('button') && root.matches(BTN_SEL)) list.push(root);
    if (root.querySelectorAll) list = list.concat([].slice.call(root.querySelectorAll('button')));
    list.forEach(function (b) {
      if (skipped(b)) return;
      var r = find(b); if (!r) return;
      /* 켜고 끄는 단추(aria-pressed) · 탭 · 메뉴 항목 · 라디오는 Button이 아님(DS에 단독 토글 단추 없음). 상태를 아이콘으로 보이는 다크 모드 · 공개 단추만 Button */
      if (b.matches('[role="tab"], [role="menuitem"], [role="radio"], [data-part="selectBox"]') || (b.hasAttribute('aria-pressed') && !b.matches('.dm-b, .mk-lock') && !(r[4] && r[4].pressed))) return;
      upButton(b, r);
    });
    var cl = [];
    if (root.nodeType === 1 && root.matches && root.matches(CHIP_SEL)) cl.push(root);
    if (root.querySelectorAll) cl = cl.concat([].slice.call(root.querySelectorAll(CHIP_SEL)));
    cl.forEach(function (e) { if (!e.isConnected || skipped(e)) return; var r = findChip(e); if (r) upChip(e, r); });
    var ins = [];
    if (root.nodeType === 1 && root.matches && root.matches('input[type="checkbox"], input[type="radio"]')) ins.push(root);
    if (root.querySelectorAll) ins = ins.concat([].slice.call(root.querySelectorAll('input[type="checkbox"], input[type="radio"]')));
    ins.forEach(function (i) { if (!i.isConnected || skipped(i) || i.closest(CK_SKIP)) return; upCheck(i); });
    var gs = [];
    if (root.nodeType === 1 && root.matches && root.matches('[role="radiogroup"]')) gs.push(root);
    if (root.querySelectorAll) gs = gs.concat([].slice.call(root.querySelectorAll('[role="radiogroup"]')));
    gs.forEach(function (g) { if (!skipped(g)) upGroup(g); });
    var fc = [];
    if (root.nodeType === 1 && root.closest) { var fc0 = root.closest(FCHIP); if (fc0) fc.push(fc0); }
    if (root.querySelectorAll) fc = fc.concat([].slice.call(root.querySelectorAll(FCHIP)));
    fc.forEach(function (b) { if (b.isConnected && b.tagName === 'BUTTON' && !skipped(b)) upFChip(b); });
    var tls = [];
    if (root.nodeType === 1 && root.closest) { var tl0 = root.closest('[role="tablist"]'); if (tl0) tls.push(tl0); }
    if (root.querySelectorAll) tls = tls.concat([].slice.call(root.querySelectorAll('[role="tablist"]')));
    tls.forEach(function (tl) { if (tl.isConnected && !skipped(tl)) upTabs(tl); });
    var fs = [];
    if (root.nodeType === 1 && root.matches && root.matches(FIELD_SEL)) fs.push(root);
    if (root.querySelectorAll) fs = fs.concat([].slice.call(root.querySelectorAll(FIELD_SEL)));
    fs.forEach(function (i) { if (!i.isConnected || skipped(i) || !/^(INPUT|TEXTAREA)$/.test(i.tagName)) return; var r = findField(i); if (r) upField(i, r); });
    var ss = [];
    if (root.nodeType === 1 && root.closest) { var s0 = root.closest('select'); if (s0) ss.push(s0); }
    if (root.querySelectorAll) ss = ss.concat([].slice.call(root.querySelectorAll('select')));
    ss.forEach(function (x) { if (x.isConnected && !x.multiple && !(x.size > 1) && !skipped(x)) upSel(x); });
  }

  /* ── Badge · Tag 대응표: [선택자, 종류, 톤(글자 또는 요소 → 톤 함수)]. 위에서부터 처음 맞는 것.
     종류 badge = Badge basic · count = Badge count small strong · noti = Badge notification(N) · tag = Tag basic filled
     DS에 없는 톤 · 크기는 가까운 DS 값으로(보고서 참고). <i> · <b> · <em> 칩은 기본 글꼴 모양(기울임 등)이 섞이지 않게 <span>으로 바꾼다(React와 같은 요소). */
  var ST_TONE = { ok: 'success', hold: 'warning', ng: 'danger', run: 'info', ai: 'info', review: 'info', route: 'highlight', me: 'highlight', wait: 'neutral' };
  var TONES = ['highlight', 'info', 'success', 'danger', 'warning', 'attention', 'neutral'];
  function byClass(map, dflt) { return function (e) { for (var k in map) if (e.classList.contains(k)) return map[k]; return dflt; }; }
  function byData(dflt) { return function (e) { var k = e.getAttribute('data-k'); return TONES.indexOf(k) >= 0 ? k : dflt; }; }
  var CHIP = [
    /* 상태(판정 · 진행) = Badge basic */
    ['.st.mk-vq', 'badge', 'highlight'],
    ['.st', 'badge', byClass(ST_TONE, 'neutral')],
    ['.s5-vst, .s5-qt', 'badge', byData('warning')],
    ['.s5-chb', 'badge', 'success'],
    ['.sep-in .in', 'badge', 'highlight'],
    ['.sep-in .no', 'badge', 'neutral'],
    ['.pg-chip', 'badge', byClass({ ok: 'highlight', warn: 'warning' }, 'neutral')],
    ['.mk-qb', 'badge', 'warning'],
    ['.mk-ia-bd', 'badge', byClass({ 'mk-task': 'highlight', 'mk-warn': 'warning', 'mk-cancel': 'danger' }, 'neutral')],
    /* 개수 · 새 소식 */
    ['.td-n', 'count', 'highlight'],
    ['.mk-ws-n, .mk-wt-n', 'noti'],
    /* 속성 · 분류 = Tag basic */
    /* 업무 영역 줄 SB 수(.mk-sbn)는 태그가 아니라 짧은 글자(댓글 71d30a85 · 12/04) → 대응표에서 뺌 */
    ['.mk-gt-tag, .mk-ul-k.p', 'tag', 'highlight'],
    ['.as7', 'tag', byClass({ d: 'highlight', u: 'info' }, 'neutral')],
    ['.file > i, .af > i, .tags > i, .by.tags > span, .aw-s, .mk-rl-chip, .mk-wt-v, .mk-wt-tag, .mk-fk, .mk-ul-k, .mk-pv-b', 'tag', 'neutral']
  ];
  var CHIP_SEL = CHIP.map(function (r) { return r[0]; }).join(', ');
  function findChip(el) { for (var i = 0; i < CHIP.length; i++) if (el.matches(CHIP[i][0])) return CHIP[i]; return null; }
  function chipClasses(kind, tone) {
    if (kind === 'tag') return ['ds-tag__root', 'ds-tag--basic', 'ds-tag--filled', 'ds-tag--' + tone];
    if (kind === 'count') return ['ds-badge__root', 'ds-badge--count', 'ds-badge--small', 'ds-badge--strong', 'ds-badge--' + (tone === 'highlight' ? 'highlight' : 'neutral'), 'ds-badge--default'];
    if (kind === 'noti') return ['ds-badge__root', 'ds-badge--notification'];
    return ['ds-badge__root', 'ds-badge--basic', 'ds-badge--' + tone];
  }
  function chipIntact(el, part, txt) {
    var c = el.firstChild;
    if (!c || c !== el.lastChild || c.nodeType !== 1 || c.getAttribute('data-part') !== part || !c.hasAttribute('data-dsup-c')) return false;
    return txt == null || c.textContent === txt;
  }
  /* 시안 말풍선(role=tooltip · 상세 카드)을 품은 상태 칩: 바깥은 시안 감싸개(초점 · 말풍선 위치), 안쪽만 DS Badge.
     DS Badge에는 말풍선 칸이 없으므로 React에서도 Badge 옆(감싸개 안)에 둘 자리 */
  function splitTip(el) {
    var tip = el.querySelector('[role="tooltip"]'); if (!tip) return el;
    var inner = document.createElement('span');
    ['st'].concat(Object.keys(ST_TONE)).forEach(function (c) { if (el.classList.contains(c)) { inner.classList.add(c); el.classList.remove(c); } });
    [].slice.call(el.classList).forEach(function (c) { if (/^ds-(badge|tag)(__root|--)/.test(c)) el.classList.remove(c); });
    el.removeAttribute('data-part');
    var lab = el.querySelector(':scope > [data-dsup-c]');
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n === tip || n.contains && n.contains(tip) && n !== lab) return;
      if (n === lab) { [].slice.call(lab.childNodes).forEach(function (x) { if (x !== tip) inner.appendChild(x); }); return; }
      inner.appendChild(n);
    });
    if (lab && lab.parentNode) lab.remove();
    el.insertBefore(inner, el.firstChild); el.appendChild(tip);
    return inner;
  }
  function upChip(el, r) {
    if (el.querySelector('[role="tooltip"]')) { el = splitTip(el); r = findChip(el); if (!r) return; }
    if (/^(I|B|EM|STRONG|SMALL)$/.test(el.tagName)) { /* 요소 바꾸기: 속성 · 내용 그대로 span으로 */
      var sp = document.createElement('span');
      [].slice.call(el.attributes).forEach(function (at) { sp.setAttribute(at.name, at.value); });
      while (el.firstChild) sp.appendChild(el.firstChild);
      el.replaceWith(sp); el = sp;
    }
    var kind = r[1], tone = typeof r[2] === 'function' ? r[2](el) : (r[2] || 'neutral');
    var want = chipClasses(kind, tone);
    [].slice.call(el.classList).forEach(function (c) { if (/^ds-(badge|tag)(__root|--)/.test(c) && want.indexOf(c) < 0) el.classList.remove(c); });
    want.forEach(function (c) { if (!el.classList.contains(c)) el.classList.add(c); });
    if (el.getAttribute('data-part') !== 'root') el.setAttribute('data-part', 'root');
    var part = kind === 'count' ? 'count' : 'label';
    if (kind === 'noti') { if (chipIntact(el, part, 'N')) return; el.textContent = ''; var n = document.createElement('span'); n.setAttribute('data-part', 'label'); n.setAttribute('data-dsup-c', ''); n.textContent = 'N'; el.appendChild(n); return; }
    if (chipIntact(el, part)) return;
    var lab = el.querySelector(':scope > [data-dsup-c]');
    var ns = [].slice.call(el.childNodes);
    var box = document.createElement('span'); box.setAttribute('data-part', part); box.setAttribute('data-dsup-c', '');
    ns.forEach(function (x) { if (x === lab) { while (lab.firstChild) box.appendChild(lab.firstChild); } else box.appendChild(x); });
    el.textContent = ''; el.appendChild(box);
  }

  /* ── Checkbox · Radio(medium): 실제 input은 그대로 두고(동작 · 이벤트 연결 유지) 둘레를 React 구조로.
     input이 글자와 함께 label 안에 있으면 그 label이 뿌리, 글자 없는 input이면 새 label로 감싸고 이름은 aria-label로(React showLabel=false와 같음).
     role="radiogroup" 묶음(안이 라디오 label뿐)은 RadioGroup 뿌리로 */
  var CK_SKIP = '.mk-cv-node, .sb-context-menu, .ds-switch__root'; /* v45: DS Switch 안 숨은 input(role=switch)은 Checkbox로 바꾸지 않음 */
  var FR2 = '<span aria-hidden="true" data-part="focusRing"></span>';
  function ckIntact(root, comp, inp) {
    var k = root.children; if (k[0] !== inp) return false;
    var box = k[1]; if (!box || !box.classList.contains('ds-' + comp + '__' + comp)) return false;
    var last = root.lastElementChild; if (!last || last.getAttribute('data-part') !== 'focusRing') return false;
    for (var n = root.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return false;
    if (k.length === 4) return k[2].classList.contains('ds-' + comp + '__label');
    return k.length === 3;
  }
  function nameOf(inp, root) {
    if (inp.getAttribute('aria-label') || inp.getAttribute('aria-labelledby')) return null;
    var g = inp.closest('[aria-label]'); if (g && g !== inp) return g.getAttribute('aria-label');
    return root.getAttribute('title') || inp.getAttribute('title') || inp.value || '';
  }
  function upCheck(inp) {
    var radio = inp.type === 'radio', comp = radio ? 'radio' : 'checkbox';
    var root = inp.parentElement; if (!root) return;
    var ours = root.tagName === 'LABEL' && root.classList.contains('ds-' + comp + '__root');
    if (ours && ckIntact(root, comp, inp)) return;
    if (!ours) {
      var ok = root.tagName === 'LABEL' && !root.querySelector('input:not([type="hidden"]) ~ input, button, select, textarea, a') && root.querySelectorAll('input').length === 1;
      if (!ok) { var nl = document.createElement('label'); inp.before(nl); nl.appendChild(inp); root = nl; }
      root.classList.add('ds-' + comp + '__root', 'ds-' + comp + '--medium');
      if (radio) root.setAttribute('data-part', 'radio');
    }
    /* 글자: input · 우리 부품 밖의 노드 전부(앞뒤 빈칸 정리) */
    var lab = null, rest = [];
    [].slice.call(root.childNodes).forEach(function (n) {
      if (n === inp) return;
      if (n.nodeType === 1 && (n.classList.contains('ds-' + comp + '__' + comp) || n.getAttribute('data-part') === 'focusRing')) { n.remove(); return; }
      if (n.nodeType === 1 && n.classList.contains('ds-' + comp + '__label')) { lab = n; return; }
      if (n.nodeType === 3 && !n.nodeValue.trim()) { n.remove(); return; }
      rest.push(n);
    });
    if (!lab && rest.length === 1 && rest[0].nodeType === 1 && rest[0].tagName === 'SPAN' && !rest[0].children.length) { lab = rest[0]; rest = []; }
    if (rest.length) { lab = lab || document.createElement('span'); rest.forEach(function (n) { lab.appendChild(n); }); }
    if (lab) {
      lab.classList.add('ds-' + comp + '__label'); lab.setAttribute('data-dsup-c', '');
      [].slice.call(lab.childNodes).forEach(function (n, i, a) { if (n.nodeType === 3) { if (i === 0) n.nodeValue = n.nodeValue.replace(/^\s+/, ''); if (i === a.length - 1) n.nodeValue = n.nodeValue.replace(/\s+$/, ''); } });
    } else { var nm = nameOf(inp, root); if (nm) inp.setAttribute('aria-label', nm); }
    var t = document.createElement('div');
    t.innerHTML = radio ? '<span class="ds-radio__radio"><span></span></span>' : '<span class="ds-checkbox__checkbox">' + D.icon('line/check-box') + '</span>';
    var box = t.firstChild; box.setAttribute('data-dsup', '');
    root.insertBefore(inp, root.firstChild);
    inp.after(box);
    if (lab) box.after(lab);
    t.innerHTML = FR2; root.appendChild(t.firstChild);
  }
  function upGroup(g) {
    var kids = [].slice.call(g.children);
    if (!kids.length || !kids.every(function (k) { return k.tagName === 'LABEL' && k.querySelector('input[type="radio"]'); })) return;
    if (!g.classList.contains('ds-radio-group__root')) g.classList.add('ds-radio-group__root', 'ds-radio-group--medium');
    if (g.getAttribute('data-part') !== 'content') g.setAttribute('data-part', 'content');
  }

  /* ── FilterChip: 켜고 끄는 칩(aria-pressed · 없으면 .on으로 판정) → DS FilterChip(React <FilterChip selection size>).
     button[data-part=root].ds-filter-chip__root > span[data-part=label] + 포커스 링. 크기는 바꾸기 전 시안 높이(30 이하 small · 38 이하 medium · 그 위 large) */
  /* 버튼 속성 갤러리 타일(.bpg-t) · variants 비교(.bp68-case)는 미리보기 · 이름 · 설명을 품은 선택 타일이라 FilterChip이 아님(DS FilterChip label은 글자만) → 시안 */
  var FCHIP = '.mk-ws-r, .ch7, button[data-cv][aria-pressed], .pg-sch .mk-btn[data-pg="q-recent"], button[data-act="spd"], .rv-b, .bp68-o';
  function fchipIntact(b) {
    var k = b.children; if (k.length !== 2 || k[0].getAttribute('data-part') !== 'label' || k[1].getAttribute('data-part') !== 'focusRing') return false;
    for (var n = b.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) return false;
    return true;
  }
  function upFChip(b) {
    if (!b.classList.contains('ds-filter-chip__root')) {
      var h = b.offsetHeight, sz = !h ? 'medium' : h <= 30 ? 'small' : h <= 38 ? 'medium' : 'large';
      b.classList.add('ds-filter-chip__root', 'ds-filter-chip--' + sz);
      if (!b.hasAttribute('aria-pressed')) b.setAttribute('data-dsup-on', '');
    }
    if (b.getAttribute('data-part') !== 'root') b.setAttribute('data-part', 'root');
    if (b.getAttribute('type') !== 'button') b.setAttribute('type', 'button');
    if (b.hasAttribute('data-dsup-on')) { var on = String(b.classList.contains('on')); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
    if (fchipIntact(b)) return;
    var lab = b.querySelector(':scope > [data-part="label"]') || document.createElement('span');
    lab.setAttribute('data-part', 'label');
    [].slice.call(b.childNodes).forEach(function (n) { if (n === lab) return; if (n.nodeType === 1 && n.getAttribute('data-part') === 'focusRing') { n.remove(); return; } lab.appendChild(n); });
    [].slice.call(lab.childNodes).forEach(function (n, i, a) { if (n.nodeType === 3) { if (i === 0) n.nodeValue = n.nodeValue.replace(/^\s+/, ''); if (i === a.length - 1) n.nodeValue = n.nodeValue.replace(/\s+$/, ''); } });
    b.appendChild(lab); b.appendChild(el(FR2));
  }

  /* ── 탭: role="tablist" → DS Tabs underline medium(React <Tabs type="underline" size="medium">). 탭 단추는 그대로 두고(클릭 · data-* 연결 유지)
     안을 span[data-part=label] + 개수 배지(span[data-part=countBadge] > span[data-part=count], React showCount) + 포커스 링으로.
     선택은 시안 코드가 바꾸는 aria-selected(없으면 .on)를 따라 data-part="indicator" · tabindex를 맞춤(React Tabs와 같음) */
  var TAB_SKIP = '.seg, .stabs'; /* .seg 머리 '대화 · 산출물' 전환(둥근 세그먼트) · .stabs SB 화면 탭(번호 · 특수형 표시가 탭 안에 들어감 — DS 탭 항목은 글자 + 개수만) — DS에 같은 컴포넌트 없음 */
  var TAB_CNT = '.mk-bd-n'; /* 시안 개수 표시 → DS 개수 배지 */
  function tabIntact(t) {
    var k = t.children, i = 0;
    if (!k[i] || k[i].getAttribute('data-part') !== 'label' || k[i].children.length) return false; i++;
    if (k[i] && k[i].getAttribute('data-part') === 'countBadge') { var c = k[i].children; if (c.length !== 1 || c[0].getAttribute('data-part') !== 'count' || c[0].children.length || k[i].childNodes.length !== 1) return false; i++; }
    if (!k[i] || k[i].getAttribute('data-part') !== 'focusRing' || k.length !== i + 1) return false;
    for (var n = t.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) return false;
    return true;
  }
  function upTab(t) {
    if (t.getAttribute('type') !== 'button') t.setAttribute('type', 'button');
    if (tabIntact(t)) return;
    var cnt = null, txt = '';
    [].slice.call(t.childNodes).forEach(function (n) {
      if (n.nodeType === 1 && (n.getAttribute('data-part') === 'countBadge' || n.matches(TAB_CNT))) { cnt = n; return; }
      if (n.nodeType === 1 && n.getAttribute('data-part') === 'focusRing') return;
      txt += n.textContent;
    });
    txt = txt.replace(/\s+/g, ' ').trim();
    var m = !cnt && (/^(.*\S)\s+(\d+)$/.exec(txt) || /^(.*\S)\s*\((\d+)\)$/.exec(txt)); /* '활성 3'처럼 끝에 개수가 붙은 탭 글 → 라벨 + 개수 배지 */
    if (m) { txt = m[1]; cnt = document.createElement('span'); cnt.textContent = m[2]; }
    var lab = document.createElement('span'); lab.setAttribute('data-part', 'label'); lab.textContent = txt;
    t.textContent = ''; t.appendChild(lab);
    if (cnt) { var cv = cnt.textContent.trim(); cnt.removeAttribute('class'); cnt.setAttribute('data-part', 'countBadge'); cnt.textContent = ''; var cs = document.createElement('span'); cs.setAttribute('data-part', 'count'); cs.textContent = cv; cnt.appendChild(cs); t.appendChild(cnt); }
    t.appendChild(el(FR2));
  }
  function syncTabs(tl, tabs) {
    var sel = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; });
    if (!sel.length) sel = tabs.filter(function (t) { return t.classList.contains('on'); });
    tabs.forEach(function (t, i) {
      var on = sel[0] === t;
      if (t.getAttribute('aria-selected') !== String(on)) t.setAttribute('aria-selected', String(on));
      if (t.tabIndex !== (on ? 0 : -1)) t.tabIndex = on ? 0 : -1;
      if (on) { if (t.getAttribute('data-part') !== 'indicator') t.setAttribute('data-part', 'indicator'); } else if (t.hasAttribute('data-part')) t.removeAttribute('data-part');
      var last = i === tabs.length - 1 && tabs.length > 1;
      if (last) { if (t.getAttribute('data-last') !== 'true') t.setAttribute('data-last', 'true'); } else if (t.hasAttribute('data-last')) t.removeAttribute('data-last');
    });
  }
  function upTabs(tl) {
    if (tl.matches(TAB_SKIP)) return;
    var tabs = [].slice.call(tl.children).filter(function (c) { return c.matches('[role="tab"]'); });
    if (!tabs.length || tabs.length !== tl.children.length) return;
    if (!tl.classList.contains('ds-tabs__root')) tl.classList.add('ds-tabs__root', 'ds-tabs--underline', 'ds-tabs--medium');
    if (tl.getAttribute('aria-orientation') !== 'horizontal') tl.setAttribute('aria-orientation', 'horizontal');
    tabs.forEach(upTab); syncTabs(tl, tabs);
  }
  /* 방향키(React Tabs onKey): ← → Home End로 옆 탭을 고르고 초점 이동. 시안 코드가 이미 옮겼으면(선택이 바뀜 · preventDefault) 그대로 둠 */
  var tkPre = null;
  window.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('.ds-tabs__root > [role="tab"]');
    tkPre = t ? { t: t, tl: t.parentElement, sel: t.parentElement.querySelector('[aria-selected="true"]'), at: [].indexOf.call(document.querySelectorAll('[role="tablist"]'), t.parentElement) } : null;
  }, true);
  window.addEventListener('keydown', function (e) {
    var p = tkPre; tkPre = null; if (!p || e.defaultPrevented || !/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) return;
    if (!p.tl.isConnected || p.tl.querySelector('[aria-selected="true"]') !== p.sel) return;
    var tabs = [].slice.call(p.tl.children), on = tabs.filter(function (x) { return x.getAttribute('aria-disabled') !== 'true' && !x.disabled; });
    var at = on.indexOf(p.t), to = e.key === 'ArrowRight' ? on[(at + 1) % on.length] : e.key === 'ArrowLeft' ? on[(at - 1 + on.length) % on.length] : e.key === 'Home' ? on[0] : on[on.length - 1];
    if (!to) return; e.preventDefault();
    var idx = tabs.indexOf(to); to.click();
    setTimeout(function () { var tl = p.tl.isConnected ? p.tl : document.querySelectorAll('[role="tablist"]')[p.at]; var x = tl && tl.children[idx]; if (x) x.focus(); }, 0);
  });

  /* ── 입력 칸 대응표: [선택자, 종류(text · search · area), 크기]. 실제 input · textarea는 그대로 옮겨 넣고(값 · 이벤트 · id 유지) 둘레를 React 구조로.
     자리표시 글은 span[data-part=placeholder]로(input에는 placeholder=" " → 값 있음 판정), 지우기 · 검색 · 크기 조절 단추는 DS Button.
     칸과 짝인 라벨(label[for] · 칸을 감싼 label)은 DS Label(필수면 별표), aria-describedby 도움말(.mk-hint)은 DS HelperText로 뿌리 안에 */
  var FIELD = [
    ['#msg', 'skip'], /* 대화 입력(첨부 · 보내기 단추가 칸 안에 있는 작성 상자) — DS에 같은 컴포넌트 없음, 시안 유지 */
    ['#mk-sb-q, #mk-nw-wq, #mk-ia-q, #mk-ia-sq, #pt-q, .sk-in > input', 'search', 'medium'],
    ['#swp-q', 'search', 'small'],
    ['#mk-nw-name, #mk-imp-n, #mk-gs-b input.mk-in, .mk-sl21-in', 'text', 'medium'],
    ['input[data-rule57w], input[data-bnd57], .bp68-in', 'text', 'small'],
    ['#mk-nw-desc, #mk-gs-b textarea, textarea[id^="stg-why-"], textarea[id^="apr-why-"], textarea[id^="ex-why-"], #mk-sl21-why, #edit-text', 'area'],
    ['#rv-due', 'date', 'medium'] /* 현업 확인 공유 '확인 기한' → DS DatePicker(위 '확인 요청 대상' 칸과 같은 medium) */
  ];
  /* 대응표에 없는 입력 칸: 종류는 type으로(search → SearchField, password → PasswordField, date → DatePicker, textarea → TextArea, 그 밖 → TextField),
     크기는 바꾸기 전 시안 높이로(30 이하 small · 42 이상 large · 그 사이 medium, 안 보이면 표 칸 안 small · 밖 medium) */
  var GEN = 'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="password"], input[type="number"], input[type="date"], input[type="tel"], input[type="url"], textarea';
  var FIELD_SEL = FIELD.map(function (r) { return r[0]; }).concat([GEN]).join(', ');
  var FCOMP = { text: 'text-field', search: 'search-field', area: 'text-area', password: 'password-field' };
  var fid = 0;
  function sizeOf(el) { var h = el.offsetHeight; if (h) return h <= 30 ? 'small' : h >= 42 ? 'large' : 'medium'; return el.closest('td, th') ? 'small' : 'medium'; }
  function findField(el) {
    if (el.getAttribute('data-part') === 'inputText' && el.closest('[data-part="inputBox"]')) return ['', 'done']; /* 이미 바꾼 칸(검색 칸은 type이 text로 바뀌어 대응표가 달라지므로 먼저 거름) */
    for (var i = 0; i < FIELD.length; i++) if (el.matches(FIELD[i][0])) return FIELD[i][1] === 'skip' ? null : FIELD[i];
    if (!el.matches(GEN)) return null;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    return [null, el.tagName === 'TEXTAREA' ? 'area' : t === 'search' ? 'search' : t === 'password' ? 'password' : t === 'date' ? 'date' : 'text', sizeOf(el)];
  }
  function nbtn(part, aria, size, icon, extra) {
    return '<button data-part="' + part + '" type="button"' + (extra || '') + ' aria-label="' + aria + '" class="ds-button__root ds-button--icon-plain ds-button--' + size + '">' + D.icon(icon) + FOCUS + '</button>';
  }
  function el(html) { var t = document.createElement('div'); t.innerHTML = html; return t.firstChild; }
  /* 자리표시 글: input의 placeholder를 span으로 옮기고 input은 " " */
  function syncPh(inp) {
    var ph = inp.getAttribute('placeholder');
    if (ph == null || ph === ' ') return;
    var sp = inp.parentElement && inp.parentElement.querySelector(':scope > [data-part="placeholder"]');
    if (sp && sp.textContent !== ph) sp.textContent = ph;
    inp.setAttribute('placeholder', ' ');
  }
  function syncState(inp) { /* 크기 조절 단추: 읽기 전용 · 비활성이면 disabled(React state=disabled) */
    var box = inp.closest('[data-part="inputBox"]'); var h = box && box.querySelector(':scope > [data-part="resizeHandle"]');
    if (h) { var off = inp.disabled || inp.readOnly; if (h.disabled !== off) h.disabled = off; }
    var v = box && box.querySelector(':scope > [data-part="visibilityToggle"]'); /* 보기 단추: 잠긴 칸이면 disabled */
    if (v) { var lk = inp.disabled || inp.readOnly; if (v.disabled !== lk) v.disabled = lk; }
  }
  function countSync(inp) {
    var root = inp.closest('.ds-text-area__root'); var c = root && root.querySelector('[data-part="helperText"] > [data-part="count"]');
    if (c && c.firstChild && c.firstChild.textContent !== String(inp.value.length)) c.firstChild.textContent = String(inp.value.length);
  }
  /* 칸을 감싼 label 안에서 라벨 글이 아닌 것: id가 있거나 알림(aria-live) · 오류 글 → 뿌리 뒤로 그대로 옮김 */
  var KEEP = '[id], [aria-live], [role="alert"]';
  /* 날짜 칸(input type=date) → DS DatePicker(DateField + 달력, 포털 v2 React와 같은 구조). 실제 input은 DateField 날짜 입력 자리로 옮김(id · 값 · 이벤트 유지):
     type=text · YYYY.MM.DD(값 2026-12-10 → 2026.12.10), min · max는 달력에서 고를 수 없는 날로. 라벨(감싼 label · label[for])은 DS Label, 감싼 label의 배치 클래스는 DatePicker 뿌리로 */
  function upDate(inp, size) {
    if (inp.closest('.ds-date-field__root')) return;
    if (!inp.id) inp.id = 'dsf-' + (++fid);
    var wrap = inp.parentElement && inp.parentElement.tagName === 'LABEL' ? inp.parentElement : null;
    var lab = wrap || (inp.parentElement && inp.parentElement.querySelector(':scope > label[for="' + inp.id + '"]'));
    var req = inp.required || inp.getAttribute('aria-required') === 'true', txt = '';
    if (lab) [].slice.call(lab.childNodes).forEach(function (n) { if (n === inp) return; if (n.nodeType === 3) txt += n.nodeValue; else if (n.nodeType === 1 && !n.matches(KEEP + ', .mk-req, .mk-sr, input, textarea, select, button, a, svg')) txt += n.textContent; if (n.nodeType === 1 && n.matches('.mk-req')) req = true; });
    txt = txt.replace(/\s+/g, ' ').trim();
    var dot = function (x) { return (x || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1.$2.$3'); };
    var root = el(D.datePicker({ mode: 'date', size: size, id: inp.id, label: txt || inp.getAttribute('aria-label') || '날짜', showLabel: !!(lab && txt), required: req, min: dot(inp.getAttribute('min')), max: dot(inp.getAttribute('max')) }));
    if (wrap) [].slice.call(wrap.classList).forEach(function (c) { root.classList.add(c); });
    if (lab && lab.id) { var L = root.querySelector('label[data-part="label"]'); if (L) L.id = lab.id; }
    (wrap || inp).before(root);
    var gi = root.querySelector('input[data-key="date"]'), v0 = dot(inp.value);
    ['min', 'max', 'step', 'pattern'].forEach(function (k) { inp.removeAttribute(k); }); inp.classList.remove('sb-tf', 'sb-tf-xhot');
    inp.setAttribute('type', 'text');
    [].slice.call(gi.attributes).forEach(function (x) { if (x.name !== 'id' && x.name !== 'value') inp.setAttribute(x.name, x.value); });
    if (inp.getAttribute('aria-label') !== gi.getAttribute('aria-label')) inp.setAttribute('aria-label', gi.getAttribute('aria-label'));
    gi.replaceWith(inp);
    inp.value = v0;
    if (wrap) { var at = root; [].slice.call(wrap.children).forEach(function (c) { if (c.matches(KEEP + ', button, select, a, input, textarea')) { at.after(c); at = c; } }); wrap.remove(); }
    else if (lab) lab.remove();
  }
  function upField(inp, r) {
    if (r[1] === 'date') return upDate(inp, r[2]);
    if (r[1] === 'done') { syncPh(inp); syncState(inp); return; }
    var kind = r[1], size = r[2], comp = FCOMP[kind];
    var cur = inp.closest('.ds-' + comp + '__root');
    if (cur) { syncPh(inp); syncState(inp); return; }
    var area = kind === 'area';
    var h0 = area ? inp.offsetHeight : 0; /* 시안 여러 줄 칸 높이(rows · 내용 줄 수로 정한 것) */
    if (!inp.id) inp.id = 'dsf-' + (++fid);
    /* 짝 라벨 · 도움말 찾기 */
    var wrap = inp.parentElement && inp.parentElement.tagName === 'LABEL' ? inp.parentElement : null;
    var lab = wrap || (inp.parentElement && inp.parentElement.querySelector(':scope > label[for="' + inp.id + '"]'));
    var help = null, dby = inp.getAttribute('aria-describedby');
    if (dby) { var hh = document.getElementById(dby.split(/\s+/)[0]); if (hh && hh.parentElement === (wrap || inp.parentElement) && hh.classList.contains('mk-hint')) help = hh; }
    if (!help && wrap) { var h2 = wrap.querySelector(':scope > .mk-hint'); if (h2) help = h2; }
    var req = inp.required || inp.getAttribute('aria-required') === 'true';
    var imp = 'none'; /* 필수는 라벨 별표(React showRequired)로만. importance=required(칸 바탕 강조)는 시안 디자인에 없던 것이라 쓰지 않음 */
    /* 뿌리 */
    var root = document.createElement('div');
    root.className = 'ds-' + comp + '__root' + (area ? '' : ' ds-' + comp + '--' + size) + ' ds-' + comp + '--' + imp;
    if (wrap) { [].slice.call(wrap.classList).forEach(function (c) { root.classList.add(c); }); } /* 감싼 label의 시안 배치 클래스는 뿌리로 */
    (wrap || inp).before(root);
    /* 라벨 */
    if (lab) {
      var L = document.createElement('label'); L.setAttribute('data-part', 'label'); L.setAttribute('for', inp.id); L.setAttribute('data-emphasis', 'subtle');
      var txt = '';
      [].slice.call(lab.childNodes).forEach(function (n) { if (n === inp || n === help) return; if (n.nodeType === 3) txt += n.nodeValue; else if (n.nodeType === 1 && !n.matches(KEEP + ', .mk-req, .mk-sr, input, textarea, select, button, a, svg')) txt += n.textContent; if (n.nodeType === 1 && n.matches('.mk-req')) req = true; });
      var ts = document.createElement('span'); ts.textContent = txt.replace(/\s+/g, ' ').trim(); L.appendChild(ts);
      if (req) L.appendChild(el('<span data-part="requiredMark" class="ds-field-label__required">' + D.icon('line/asterisk') + '<span>필수</span></span>'));
      if (lab.id) L.id = lab.id;
      root.appendChild(L);
      if (!wrap) lab.remove();
      if (inp.getAttribute('aria-label') && inp.getAttribute('aria-label') === ts.textContent) inp.removeAttribute('aria-label');
    }
    /* 칸 */
    var g = document.createElement('div'), g2 = document.createElement('div'), box = document.createElement('div');
    box.setAttribute('data-part', 'inputBox'); if (kind === 'search') box.setAttribute('role', 'search');
    if (kind === 'search') box.appendChild(el(nbtn('searchButton', '검색', size, 'line/search')));
    var sp = document.createElement('span');
    var ph = inp.getAttribute('placeholder'); ph = ph == null || ph === ' ' ? '' : ph;
    if (kind === 'search') { inp.setAttribute('type', 'text'); inp.setAttribute('role', 'searchbox'); inp.setAttribute('enterkeyhint', 'search'); }
    inp.setAttribute('data-part', 'inputText'); inp.setAttribute('placeholder', ' ');
    inp.classList.remove('sb-tf', 'sb-tf-xhot'); inp.removeAttribute('data-tf'); inp.removeAttribute('data-tfx');
    sp.appendChild(inp);
    var phs = document.createElement('span'); phs.setAttribute('aria-hidden', 'true'); phs.setAttribute('data-part', 'placeholder'); phs.textContent = ph; sp.appendChild(phs);
    box.appendChild(sp);
    if (area) box.appendChild(el(nbtn('resizeHandle', '크기 조절', 'medium', 'line/drag-handle', ' tabindex="-1" aria-hidden="true"')));
    else if (kind === 'password') box.appendChild(el('<button type="button" data-part="visibilityToggle" aria-label="비밀번호 보기" aria-pressed="false">' + D.icon('line/visibility') + '</button>'));
    else box.appendChild(el(nbtn('clearButton', '지우기', size, 'filled/close-circle'))); /* 날짜 칸(type=date)은 위 upDate가 DatePicker로 */
    g2.appendChild(box); g.appendChild(g2);
    /* 도움말 */
    if (help) {
      var H = document.createElement('div'); H.setAttribute('data-part', 'helperText'); H.id = help.id || inp.id + '-help';
      var hi = document.createElement('div');
      /* 도움말 앞 아이콘 · 글자 수(0 / -)는 시안 기획에 없던 것이라 넣지 않음 */
      var ht = document.createElement('span'); ht.setAttribute('data-part', 'text'); ht.textContent = help.textContent.trim(); hi.appendChild(ht);
      H.appendChild(hi);
      g.appendChild(H); help.remove();
      inp.setAttribute('aria-describedby', H.id);
    }
    root.appendChild(g);
    if (wrap) { /* 감싼 label 안의 다른 조작 요소(단추 · 선택 칸)는 뿌리 뒤로 옮기고 label은 지움 */
      var at = root; [].slice.call(wrap.children).forEach(function (c) { if (c.matches(KEEP + ', button, select, a, input, textarea')) { at.after(c); at = c; } }); wrap.remove(); }
    /* 검색 칸 앞의 시안 돋보기 아이콘은 DS 검색 단추가 대신함 */
    if (kind === 'search') { var pv = root.previousElementSibling; if (pv && pv.tagName.toLowerCase() === 'svg') pv.remove(); }
    syncState(inp);
    /* 높이(배치): 시안 칸이 DS 기본(뿌리 높이 calc(size-40 × 3) 안의 칸)보다 컸으면 그 높이만큼 뿌리를 늘림 = React에서 쓰는 쪽이 style={{ height }}로 주는 것. 작았으면 DS 기본 */
    if (h0) { var bx = root.querySelector('[data-part="inputBox"]'); var d = bx ? h0 - bx.offsetHeight : 0; if (d > 2) root.style.height = (root.offsetHeight + d) + 'px'; }
  }
  /* PasswordField 보기 단추: React처럼 input type · 아이콘 · aria-pressed · aria-label을 함께 바꿈 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.ds-password-field__root [data-part="visibilityToggle"]'); if (!t || t.disabled) return;
    var inp = t.parentElement.querySelector('[data-part="inputText"]'); if (!inp) return;
    var on = t.getAttribute('aria-pressed') !== 'true';
    inp.type = on ? 'text' : 'password'; t.setAttribute('aria-pressed', on ? 'true' : 'false'); t.setAttribute('aria-label', on ? '비밀번호 가리기' : '비밀번호 보기');
    t.innerHTML = D.icon(on ? 'line/visibility-off' : 'line/visibility');
  });
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-part="visibilityToggle"]')) e.preventDefault(); }, true);
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.tagName === 'TEXTAREA' && t.getAttribute('data-part') === 'inputText') countSync(t); }, true);
  /* ── 셀렉트: 네이티브 <select> → DS Select(React <Select size options value>) 마크업.
     React와 같은 뼈대: 바깥 틀 div(클래스 없음) > 칸 틀 .ds-select__root > div > div > 칸 버튼(selectBox: 값 · 꺾쇠) + 포커스 링, 목록 div[data-part=list] > ul[role=listbox] > li[role=option].
     목록은 React가 열렸을 때만 그리지만 정적 HTML은 늘 두고 생성 CSS가 닫힘이면 숨김. 넘치면(옵션 7개 넘음) DS 스크롤바를 넣고 막대 위치 · 길이는 React처럼 인라인 style.
     네이티브 select는 틀 바로 뒤에 숨겨 두고(시안 코드의 .value · change 이벤트 그대로) 둘을 맞춤. 크기: 표 칸 안 small · 그 밖 medium */
  var SEL_N = 0, OPEN = null;
  function selSize(x) { return x.closest('td, th') ? 'small' : 'medium'; }
  function selOpts(x) { return [].filter.call(x.options, function (o) { return !o.hidden; }); }
  function selLabel(x) {
    var a = x.getAttribute('aria-label'); if (a) return a;
    if (x.__ds && x.__ds.querySelector('.ds-select__root > label[data-part="label"]')) return ''; /* 보이는 라벨(FieldLabel for=칸 버튼)이 이름 */
    var l = x.id && document.querySelector('label[for="' + x.id + '"]'); return l ? l.textContent.trim() : '';
  }
  /* 감싼 label 안에서 라벨 글이 아닌 것(조작 · DS 부품 · 상태 표시 .st): 라벨 글에서 빼고 칸 뒤로 그대로 옮김(예: 누락 보완 표 '선택 + AI 추천' 배지) */
  var SEL_KEEP = 'input, textarea, select, button, a, svg, div, .st, [class*="ds-"][class*="__root"]';
  function upSel(x) {
    var w = x.__ds;
    if (!w || !w.isConnected || w.nextElementSibling !== x) {
      if (w && w.isConnected) w.remove();
      var id = 'sb-sel-' + (++SEL_N), size = selSize(x);
      w = el('<div><div class="ds-select__root ds-select--' + size + ' ds-select--none"><div><div>'
        + '<button id="' + id + '" data-part="selectBox" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + id + '-list"><span data-part="value"></span><span data-part="icon">' + D.icon('line/chevron-down') + '</span></button>'
        + FR2 + '</div></div></div><div data-part="list"><ul id="' + id + '-list" role="listbox" aria-labelledby="' + id + '"></ul></div></div>');
      /* 감싼 label(<label>글<select></label>) → React showLabel: 칸 틀 안 FieldLabel(label[data-part=label][for=칸 버튼]). 시안 배치 클래스는 칸 틀로(React className) */
      var wrap = x.parentElement && x.parentElement.tagName === 'LABEL' ? x.parentElement : null;
      if (wrap) {
        var txt = ''; [].slice.call(wrap.childNodes).forEach(function (n) { if (n === x) return; if (n.nodeType === 3) txt += n.nodeValue; else if (n.nodeType === 1 && !n.matches(KEEP + ', ' + SEL_KEEP)) txt += n.textContent; });
        txt = txt.replace(/\s+/g, ' ').trim();
        var fr = w.firstElementChild;
        [].slice.call(wrap.classList).forEach(function (c) { fr.classList.add(c); });
        if (txt) { var L = el('<label data-part="label" for="' + id + '" data-emphasis="subtle"><span></span></label>'); L.firstChild.textContent = txt; fr.insertBefore(L, fr.firstChild); }
        wrap.before(w); w.after(x);
        var at = x; [].slice.call(wrap.children).forEach(function (c) { if (c !== x && c.matches(KEEP + ', ' + SEL_KEEP)) { at.after(c); at = c; } });
        wrap.remove();
      } else x.before(w);
      x.__ds = w; w.__sel = x; x.setAttribute('data-sb-native', ''); x.tabIndex = -1; x.setAttribute('aria-hidden', 'true');
      if (!x.__dsOn) { x.__dsOn = 1; x.addEventListener('change', function () { syncSel(x); }); x.addEventListener('input', function () { syncSel(x); }); }
    }
    syncSel(x);
  }
  function syncSel(x) {
    var w = x.__ds; if (!w) return;
    var b = w.querySelector('[data-part="selectBox"]'), v = w.querySelector('[data-part="value"]'), ul = w.querySelector('ul[role="listbox"]');
    var opts = selOpts(x), cur = x.options[x.selectedIndex], val = cur ? cur.value : '';
    var lab = selLabel(x); if (lab && b.getAttribute('aria-label') !== lab) b.setAttribute('aria-label', lab);
    if (b.disabled !== x.disabled) { b.disabled = x.disabled; if (x.disabled && OPEN === w) selClose(w); }
    var t = cur ? cur.textContent : '';
    if (v.textContent !== t) v.textContent = t;
    if (!val !== v.hasAttribute('data-placeholder')) { if (!val) v.setAttribute('data-placeholder', ''); else v.removeAttribute('data-placeholder'); }
    var lis = ul.children, same = lis.length === opts.length;
    for (var i = 0; same && i < opts.length; i++) if (lis[i].__o !== opts[i] || lis[i].firstChild.textContent !== opts[i].textContent) same = false;
    if (!same) {
      ul.textContent = '';
      opts.forEach(function (o, i) { var li = el('<li id="' + b.id + '-opt-' + i + '" role="option" data-part="option" aria-selected="false"><span></span></li>'); li.firstChild.textContent = o.textContent; li.__o = o; ul.appendChild(li); });
    }
    [].forEach.call(ul.children, function (li) {
      var s = String(li.__o === cur); if (li.getAttribute('aria-selected') !== s) li.setAttribute('aria-selected', s);
      if (li.__o.disabled) { if (li.getAttribute('aria-disabled') !== 'true') li.setAttribute('aria-disabled', 'true'); } else if (li.hasAttribute('aria-disabled')) li.removeAttribute('aria-disabled');
    });
    if (OPEN === w) selBar(w);
  }
  function selIcon(w, open) { var ic = w.querySelector('[data-part="selectBox"] > [data-part="icon"]'); if (ic) ic.innerHTML = D.icon(open ? 'line/chevron-up' : 'line/chevron-down'); }
  /* 방향키로 옮긴 옵션(React keyNav · active): 그 옵션에만 포커스 링 span — 생성 CSS가 올림 모양 + 링을 그림 */
  function selActive(w, i, kn) {
    var b = w.querySelector('[data-part="selectBox"]'), lis = w.querySelectorAll('li[role="option"]');
    w.__act = i;
    [].forEach.call(lis, function (li, k) {
      var ring = li.querySelector(':scope > [data-part="focusRing"]'), on = kn && k === i;
      if (on && !ring) li.appendChild(el(FR2)); else if (!on && ring) ring.remove();
    });
    if (i >= 0) b.setAttribute('aria-activedescendant', b.id + '-opt-' + i); else b.removeAttribute('aria-activedescendant');
    if (kn && lis[i]) { var ul = lis[i].parentElement, r = lis[i].getBoundingClientRect(), u = ul.getBoundingClientRect(); if (r.top < u.top) ul.scrollTop -= u.top - r.top; else if (r.bottom > u.bottom) ul.scrollTop += r.bottom - u.bottom; }
  }
  function selOpen(w, kn) {
    if (OPEN && OPEN !== w) selClose(OPEN);
    var b = w.querySelector('[data-part="selectBox"]'), x = w.__sel;
    syncSel(x); b.setAttribute('aria-expanded', 'true'); selIcon(w, true); OPEN = w;
    var cur = [].map.call(w.querySelectorAll('li[role="option"]'), function (li) { return li.getAttribute('aria-selected') === 'true'; }).indexOf(true);
    selActive(w, kn ? Math.max(0, cur) : cur, kn); selBar(w);
  }
  function selClose(w) {
    var b = w.querySelector('[data-part="selectBox"]'); b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); selIcon(w, false);
    selActive(w, -1, false); var sb = w.querySelector('[data-part="scrollbar"]'); if (sb) sb.remove(); if (OPEN === w) OPEN = null;
  }
  function selPick(w, li) {
    if (!li || li.getAttribute('aria-disabled') === 'true') return;
    var x = w.__sel, i = [].indexOf.call(x.options, li.__o);
    if (x.selectedIndex !== i) { x.selectedIndex = i; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }
    selClose(w); syncSel(x);
  }
  /* 목록 스크롤바(React syncBar): 넘치면 DS Scrollbar(세로 medium) — 막대 길이 = 보이는 비율, 위치 = 스크롤 위치 */
  function selBar(w) {
    var ul = w.querySelector('ul[role="listbox"]'), list = ul.parentElement, sb = list.querySelector('[data-part="scrollbar"]');
    var over = ul.scrollHeight - ul.clientHeight;
    if (over <= 1) { if (sb) sb.remove(); return; }
    if (!sb) { sb = el('<div aria-hidden="true" data-part="scrollbar"><div><div data-part="thumb"></div></div></div>'); list.appendChild(sb); }
    var ratio = Math.max(0, Math.min(100, ul.clientHeight / ul.scrollHeight * 100)), pos = Math.max(0, Math.min(100, ul.scrollTop / over * 100));
    var th = sb.querySelector('[data-part="thumb"]'); th.style.top = ((100 - ratio) * pos / 100) + '%'; th.style.height = ratio + '%';
  }
  function selMove(w, from, dir) {
    var lis = w.querySelectorAll('li[role="option"]'), n = lis.length;
    for (var i = 1; i <= n; i++) { var k = (from + dir * i + n * 2) % n; if (lis[k].getAttribute('aria-disabled') !== 'true') return k; }
    return from;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-part="selectBox"]'); var w = b && b.closest('div:has(> .ds-select__root)');
    if (w && w.__sel) { if (b.disabled) return; if (b.getAttribute('aria-expanded') === 'true') selClose(w); else selOpen(w, false); return; }
  });
  /* 옵션 · 목록 누름: 고르기만 하고 바깥(표 줄 · 카드 등 시안 클릭 처리)으로 퍼지지 않게 */
  document.addEventListener('click', function (e) {
    var L = e.target.closest && e.target.closest('div:has(> .ds-select__root) > div[data-part="list"]'); if (!L) return;
    var w = L.parentElement; if (!w.__sel) return;
    e.stopPropagation(); e.preventDefault();
    var li = e.target.closest('li[role="option"][data-part="option"]'); if (li) selPick(w, li);
  }, true);
  document.addEventListener('mousedown', function (e) {
    if (e.target.closest && e.target.closest('div:has(> .ds-select__root) li[data-part="option"]')) e.preventDefault(); /* React: 옵션을 눌러도 칸 버튼 포커스 유지 */
    if (OPEN && !OPEN.contains(e.target)) selClose(OPEN); /* React: 바깥을 누르면 닫힘 */
  }, true);
  document.addEventListener('keydown', function (e) {
    var b = e.target.closest && e.target.closest('[data-part="selectBox"]'); var w = b && b.closest('div:has(> .ds-select__root)'); if (!w || !w.__sel || b.disabled) return;
    var open = b.getAttribute('aria-expanded') === 'true', n = w.querySelectorAll('li[role="option"]').length; if (!n) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); var dn = e.key === 'ArrowDown';
      if (!open) selOpen(w, true); else { var a = w.__act; selActive(w, selMove(w, a < 0 ? (dn ? -1 : 0) : a, dn ? 1 : -1), true); }
    } else if ((e.key === 'Enter' || e.key === ' ') && open && w.__act >= 0) { e.preventDefault(); selPick(w, w.querySelectorAll('li[role="option"]')[w.__act]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); selClose(w); }
  }, true);
  document.addEventListener('scroll', function (e) { if (OPEN && e.target.matches && e.target.matches('ul[role="listbox"]') && OPEN.contains(e.target)) selBar(OPEN); }, true);
  /* 시안 코드가 이벤트 없이 바꾼 값(select.value = …)도 따라감 */
  setInterval(function () { [].forEach.call(document.querySelectorAll('select[data-sb-native]'), function (x) { if (x.__ds && x.__ds.isConnected) syncSel(x); }); }, 500);
  D.up = up; D.BTN_MAP = BTN; D.CHIP_MAP = CHIP; D.FIELD_MAP = FIELD;
  /* 글자를 바꾸는 시안 코드(textContent · innerHTML)가 구조를 지워도 곧바로 다시 변환 */
  var q = [], sch = 0;
  function flush() { sch = 0; var l = q; q = []; var seen = new Set(); l.forEach(function (n) { if (!seen.has(n) && n.isConnected) { seen.add(n); up(n); } }); }
  function watch() {
    up(document);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'childList') {
          var t = m.target; var b = t.nodeType === 1 && t.closest ? t.closest('button') : null;
          if (b) q.push(b);
          var ck = t.nodeType === 1 && t.closest ? t.closest('.ds-checkbox__root, .ds-radio__root') : null; if (ck) q.push(ck);
          var ch = t.nodeType === 1 && t.closest ? t.closest('[data-part="root"]') : null;
          if (ch && ch !== b) q.push(ch); else if (t.nodeType === 1 && t.matches && t.matches(CHIP_SEL)) q.push(t);
          [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) q.push(n); });
        } else if (m.type === 'attributes') q.push(m.target);
      });
      if (q.length && !sch) { sch = 1; (window.queueMicrotask || setTimeout)(flush); }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'aria-pressed', 'aria-selected', 'data-k', 'placeholder', 'disabled', 'readonly'] });
    new MutationObserver(function () { [].forEach.call(document.querySelectorAll('.dm-b.ds-button__root'), function (b) { dmIcon(b); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
