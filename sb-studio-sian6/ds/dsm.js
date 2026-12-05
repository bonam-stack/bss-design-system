/* DS 마크업 도우미(브라우저 판, window.DSM). 포털 v2 React 컴포넌트가 그리는 DOM과 같은 구조 · 클래스 · data-part를 글자로 만든다.
   빌드 판 = ds/dsm.py. 두 판 모두 ds/t112.js가 React 렌더(harvest/out/rows.json)와 구조를 대조한다. 모양은 ds/ds-components.css만 정한다(style 속성 없음).
   상태 부품(포커스 링 · 체크 표시 · 지우기 버튼 · 자리표시 글)은 늘 그리고 CSS가 상태로 보이고 숨긴다. */
(function () {
  var ICONS = "@@DSICONS@@";
  function svg(n) { var v = ICONS[n]; if (!v) { console.warn('[DSM] 없는 아이콘: ' + n); return ''; } return v; }
  function icon(n) { return '<span aria-hidden="true">' + svg(n) + '</span>'; }
  var FOCUS = '<span aria-hidden="true" data-part="focusRing" class="ds-button__focusring"></span>';
  var FR = '<span aria-hidden="true" data-part="focusRing"></span>';
  function a(x) { return x && String(x).trim() ? ' ' + String(x).trim() : ''; }
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* o: {type:'square'|'round'|'icon'|'iconPlain'|'text', app, size, label(HTML), aria, icon, lead, trail, attrs, cls} */
  function button(o) {
    o = o || {};
    var type = o.type || 'square', app = o.app || 'base', size = o.size || 'xlarge';
    var k = type === 'iconPlain' ? 'icon-plain' : type;
    var mods = ' ds-button--' + k + (type !== 'iconPlain' ? ' ds-button--' + app : '') + (type !== 'text' ? ' ds-button--' + size : '');
    var al = (type === 'icon' || type === 'iconPlain') && o.aria ? ' aria-label="' + esc(o.aria) + '"' : '';
    var head = '<button type="button"' + al + ' class="ds-button__root' + (o.cls ? ' ' + o.cls : '') + mods + '"' + a(o.attrs) + '>';
    if (type === 'icon' || type === 'iconPlain') return head + icon(o.icon || 'line/search') + FOCUS + '</button>';
    var lab = '<span class="ds-button__label">' + (o.label == null ? '' : o.label) + '</span>';
    return head + (o.lead ? '<span class="ds-button__iconslot">' + icon(o.lead) + '</span>' : '') + (type === 'text' ? '<span>' + lab + '</span>' : lab)
      + (o.trail ? '<span class="ds-button__trailing">' + icon(o.trail) + '</span>' : '') + FOCUS + '</button>';
  }
  function close(comp, attrs, size, label) {
    return '<span class="ds-' + comp + '__close">' + button({ type: 'iconPlain', size: size || 'large', aria: label || '닫기', attrs: attrs, icon: 'line/close' }) + '</span>';
  }
  /* 단추 글자 바꾸기: 라벨 span만 바꿔 구조(포커스 링 등)를 지킨다 */
  function setLabel(b, text) { var l = b && b.querySelector('.ds-button__label'); if (l) l.textContent = text; else if (b) b.textContent = text; }
  function checkbox(label, attrs, size) {
    return '<label class="ds-checkbox__root ds-checkbox--' + (size || 'medium') + '"><input type="checkbox"' + a(attrs) + '><span class="ds-checkbox__checkbox">' + icon('line/check-box') + '</span><span class="ds-checkbox__label">' + label + '</span>' + FR + '</label>';
  }
  function radio(label, attrs, size) {
    return '<label data-part="radio" class="ds-radio__root ds-radio--' + (size || 'medium') + '"><input type="radio"' + a(attrs) + '><span class="ds-radio__radio"><span></span></span><span class="ds-radio__label">' + label + '</span>' + FR + '</label>';
  }
  /* Switch(v45): 뿌리 label[data-part=switch] > 숨은 input[role=switch] + 손잡이(thumb) + 포커스 링 — React Switch.tsx와 같은 구조.
     글자는 컴포넌트 밖: attrs에 aria-labelledby(옆 글 id) 또는 aria-label. 둘 다 없으면 React 기본값 aria-label '설정' */
  function switchEl(attrs, size, on) {
    var at = a(attrs);
    return '<label data-part="switch" class="ds-switch__root ds-switch--' + (size || 'large') + '"><input' + (/\saria-label(ledby)?=/.test(at) ? '' : ' aria-label="설정"') + at + ' type="checkbox" role="switch"' + (on ? ' checked' : '') + ' aria-checked="' + (on ? 'true' : 'false') + '"><span data-part="thumb" aria-hidden="true"></span>' + FR + '</label>';
  }
  /* 켬 · 끔이 바뀌면 aria-checked를 checked와 맞춤(React: aria-checked={on}) */
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.matches && t.matches('.ds-switch__root > input[role="switch"]')) t.setAttribute('aria-checked', t.checked ? 'true' : 'false'); }, true);
  /* items: [{label, attrs, selected}] */
  function tabs(items, type, size, attrs) {
    var n = items.length;
    return '<div role="tablist" aria-orientation="horizontal"' + a(attrs) + ' class="ds-tabs__root ds-tabs--' + (type || 'underline') + ' ds-tabs--' + (size || 'medium') + '">'
      + items.map(function (t, i) {
        return '<button type="button" role="tab" aria-selected="' + (t.selected ? 'true' : 'false') + '" tabindex="' + (t.selected ? '0' : '-1') + '"' + (t.selected ? ' data-part="indicator"' : '') + (i === n - 1 && n > 1 ? ' data-last="true"' : '') + a(t.attrs) + '><span data-part="label">' + t.label + '</span>' + FR + '</button>';
      }).join('') + '</div>';
  }
  /* 탭 고르기: aria-selected · tabindex · indicator를 함께 옮김 */
  function selectTab(tab) {
    var l = tab && tab.parentElement; if (!l) return;
    [].forEach.call(l.children, function (t) { var on = t === tab; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; if (on) t.setAttribute('data-part', 'indicator'); else if (t.getAttribute('data-part') === 'indicator') t.removeAttribute('data-part'); });
  }
  function filterChip(label, pressed, size, attrs) {
    return '<button type="button" data-part="root" aria-pressed="' + (pressed ? 'true' : 'false') + '"' + a(attrs) + ' class="ds-filter-chip__root ds-filter-chip--' + (size || 'medium') + '"><span data-part="label">' + label + '</span>' + FR + '</button>';
  }
  function tag(label, type, app, tone, attrs) {
    return '<span data-part="root"' + a(attrs) + ' class="ds-tag__root ds-tag--' + (type || 'basic') + ' ds-tag--' + (app || 'filled') + ' ds-tag--' + (tone || 'highlight') + '"><span data-part="label">' + label + '</span></span>';
  }
  var CLEAR = function () { return '<button data-part="clearButton" type="button" aria-label="지우기" class="ds-button__root ds-button--icon-plain ds-button--medium">' + icon('filled/close-circle') + FOCUS + '</button>'; };
  /* kind: text · search · area / o: {size, importance, attrs(입력 요소 속성), placeholder, value} */
  function field(kind, o) {
    o = o || {}; var comp = { text: 'text-field', search: 'search-field', area: 'text-area' }[kind || 'text'];
    var sz = kind === 'area' ? '' : ' ds-' + comp + '--' + (o.size || 'medium');
    var ph = '<span aria-hidden="true" data-part="placeholder">' + (o.placeholder || '') + '</span>', box;
    if (kind === 'area') {
      box = '<div data-part="inputBox"><span><textarea' + a(o.attrs) + ' data-part="inputText" placeholder=" ">' + (o.value ? esc(o.value) : '') + '</textarea>' + ph + '</span>'
        + '<button data-part="resizeHandle" tabindex="-1" aria-hidden="true" type="button" aria-label="크기 조절" class="ds-button__root ds-button--icon-plain ds-button--medium">' + icon('line/drag-handle') + FOCUS + '</button></div>';
    } else {
      var typ = kind === 'search' ? ' type="text" role="searchbox" enterKeyHint="search"' : '';
      var sb = kind === 'search' ? '<button data-part="searchButton" type="button" aria-label="검색" class="ds-button__root ds-button--icon-plain ds-button--medium">' + icon('line/search') + FOCUS + '</button>' : '';
      box = '<div' + (kind === 'search' ? ' role="search"' : '') + ' data-part="inputBox">' + sb + '<span><input' + typ + a(o.attrs) + ' data-part="inputText" placeholder=" "' + (o.value ? ' value="' + esc(o.value) + '"' : '') + '>' + ph + '</span>' + CLEAR() + '</div>';
    }
    return '<div class="ds-' + comp + '__root' + sz + ' ds-' + comp + '--' + (o.importance || 'none') + '"><div><div>' + box + '</div></div></div>';
  }
  /* 지우기 버튼 동작(React TextField의 onClear와 같음): 값 비우고 input 이벤트 · 입력 칸에 포커스 */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-part="clearButton"]'); if (!b) return;
    var box = b.closest('[data-part="inputBox"]'), inp = box && box.querySelector('[data-part="inputText"]'); if (!inp || inp.disabled || inp.readOnly) return;
    inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); inp.focus();
  });
  /* 검색 버튼: 입력 칸에서 Enter를 누른 것과 같게 */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-part="searchButton"]'); if (!b) return;
    var inp = b.closest('[data-part="inputBox"]').querySelector('[data-part="inputText"]'); if (!inp) return;
    inp.focus(); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  /* 자리표시 글 바꾸기 */
  function setPlaceholder(inp, text) { var s = inp && inp.parentElement && inp.parentElement.querySelector('[data-part="placeholder"]'); if (s) s.textContent = text; }
  function tooltip(text, placement, align, state, attrs) {
    return '<div role="tooltip"' + a(attrs) + ' class="ds-tooltip__root ds-tooltip--' + (state || 'default') + ' ds-tooltip--' + (placement || 'bottom') + ' ds-tooltip--' + (align || 'center') + '"><span class="ds-tooltip__body">' + text + '</span><span aria-hidden="true" class="ds-tooltip__arrow"></span></div>';
  }
  function toast(message, status, attrs) { return '<div role="status" data-part="toast"' + a(attrs) + ' class="ds-toast__root ds-toast--' + (status || 'default') + '"><span data-part="message">' + message + '</span></div>'; }
  /* Snackbar(처리 현황 없음): 제목 + 후속 버튼 + 닫기(closeAttrs를 주면) */
  function snackbar(title, actionLabel, actionAttrs, closeAttrs, attrs) {
    /* actionLabel이 null이면 후속 영역 없음(React showAction=false) */
    var act = actionLabel == null ? '' : button({ type: 'round', app: 'base', size: 'large', label: actionLabel, attrs: actionAttrs });
    if (act && closeAttrs != null) act += '<span data-part="closeBox">' + button({ type: 'iconPlain', size: 'medium', aria: '닫기', attrs: closeAttrs, icon: 'line/close' }) + '</span>';
    return '<div role="status" data-part="snackbar"' + a(attrs) + ' class="ds-snackbar__root"><div data-part="contentGroup"><span data-part="title">' + title + '</span></div>' + (act ? '<div data-part="actionGroup">' + act + '</div>' : '') + '</div>';
  }
  function badge(label, tone, attrs, cls) { return '<span data-part="root"' + a(attrs) + ' class="ds-badge__root ds-badge--basic ds-badge--' + (tone || 'highlight') + (cls ? ' ' + cls : '') + '"><span data-part="label">' + label + '</span></span>'; }
  /* ── 날짜 칸(DateField) · 달력(Calendar) · 날짜 선택(DatePicker): 포털 v2 React(2026-12-04 추가)와 같은 DOM · data-part, style 없음.
     React DOM에 없는 정적 훅(Select의 data-placeholder와 같은 성격 · 생성 CSS가 씀):
       DateField 뿌리 data-open="true" = 달력이 열린 동안(React: DatePicker가 DateField에 state='focus')
       날짜 칸 data-pos = sel(고른 날) · start · end(기간 양 끝) · mid(기간 가운데), data-adjacent = 앞뒤 달 날
     input data-key(date · time · endDate · endTime)는 동작용 표시(모양과 무관).
     동작도 React와 같게: 달력 단추로 열고 닫음 · 바깥 누름 · Esc로 닫음 · 날짜를 고르고 적용하면 칸에 YYYY.MM.DD · 취소하면 그대로
     · 방향키(하루 · 한 주) · PageUp/PageDown(한 달) · Home/End(주 처음 · 끝)로 날짜 이동 · 칸에 숫자만 쳐도 2026.12.10 모양으로 */
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var dfmt = function (d) { return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); };
  var dparse = function (s) { var m = s && /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(s); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; };
  var addD = function (d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  var kebab = function (s) { return s.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }); };
  var WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], WEEK_NAME = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  /* 빠른 기간 선택(기간 달력 위 FilterChip small) — Calendar.tsx SHORTCUTS와 같음 */
  var SHORT = [
    ['오늘', function (t) { return [t, t]; }],
    ['최근 7일', function (t) { return [addD(t, -6), t]; }],
    ['최근 30일', function (t) { return [addD(t, -29), t]; }],
    ['이번달', function (t) { return [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)]; }]
  ];
  /* 숫자만 받아 2026.10.15 · 09:00:00 모양으로 (DateField.tsx formatDigits) */
  function fmtDigits(raw, kind) {
    var d = String(raw || '').replace(/\D/g, '');
    if (kind === 'date') { var s = d.slice(0, 8); return [s.slice(0, 4), s.slice(4, 6), s.slice(6, 8)].filter(Boolean).join('.'); }
    var t = d.slice(0, 6); return [t.slice(0, 2), t.slice(2, 4), t.slice(4, 6)].filter(Boolean).join(':');
  }
  var DFN = 0;
  /* o: {mode: date · dateTime · dateRange · dateTimeRange, size, importance, id, label, showLabel, required, helperText, value: {date, time, endDate, endTime}, attrs} */
  function dateField(o) {
    o = o || {};
    var mode = o.mode || 'date', size = o.size || 'large', range = /Range$/.test(mode), wt = /^dateTime/.test(mode), v = o.value || {}, id = o.id || ('ds-df-' + (++DFN));
    var help = o.helperText ? ' aria-describedby="' + esc(id) + '-help"' : '';
    function inp(key, kind, aria) {
      var t = v[key] || '';
      return '<span><input' + (key === 'date' ? ' id="' + esc(id) + '"' : '') + ' aria-label="' + aria + '" inputmode="numeric" maxlength="' + (kind === 'date' ? 10 : 8) + '" autocomplete="off" placeholder=" " data-key="' + key + '"' + (t ? ' value="' + esc(t) + '"' : '') + help + '>'
        + '<span aria-hidden="true">' + (kind === 'date' ? '0000.00.00' : '00:00:00') + '</span></span>';
    }
    function group(dk, tk, pre) { return '<span>' + inp(dk, 'date', pre + '날짜') + (wt ? inp(tk, 'time', pre + '시간') : '') + '</span>'; }
    var lab = o.showLabel ? '<label data-part="label" for="' + esc(id) + '" data-emphasis="subtle"><span>' + esc(o.label || '') + '</span>'
      + (o.required ? '<span data-part="requiredMark" class="ds-field-label__required">' + icon('line/asterisk') + '<span>필수</span></span>' : '') + '</label>' : '';
    var cg = '<div data-part="controlGroup" role="group"' + (o.showLabel ? '' : ' aria-label="' + esc(o.label || '') + '"') + '>'
      + group('date', 'time', range ? '시작 ' : '') + (range ? '<span aria-hidden="true">-</span>' + group('endDate', 'endTime', '종료 ') : '')
      + button({ type: 'iconPlain', size: size === 'small' ? 'small' : 'medium', aria: '달력 열기', icon: wt ? 'line/calendar-time' : 'line/calendar', attrs: 'data-part="calendarButton"' }) + '</div>';
    var hp = o.helperText ? '<div id="' + esc(id) + '-help" data-part="helperText"><div><span data-part="text">' + esc(o.helperText) + '</span></div></div>' : '';
    return '<div class="ds-date-field__root ds-date-field--' + kebab(mode) + ' ds-date-field--' + size + ' ds-date-field--' + (o.importance || 'none') + '"' + a(o.attrs) + '>' + lab + '<div><div>' + cg + '</div>' + hp + '</div></div>';
  }
  /* o: {mode: single · range, view: 'YYYY.MM', value: {start, end}, today, min, max, focus(키보드로 옮긴 날), shortcut(고른 빠른 기간 번호), attrs} */
  function calendar(o) {
    o = o || {};
    var range = o.mode === 'range', v = o.value || {}, y = +o.view.slice(0, 4), m = +o.view.slice(5, 7) - 1;
    var first = new Date(y, m, 1), s0 = addD(first, -first.getDay()), title = y + '.' + pad2(m + 1), today = o.today;
    var both = range && v.start && v.end && v.start !== v.end;
    var inView = function (k) { return !!k && k.slice(0, 7) === title; };
    var rover = inView(o.focus) ? o.focus : inView(v.start) ? v.start : inView(today) ? today : dfmt(first);
    var off = function (k) { return (o.min ? k < o.min : false) || (o.max ? k > o.max : false); };
    var h = '<div data-part="root" role="group" aria-label="' + (range ? '기간 선택 달력' : '날짜 선택 달력') + '" class="ds-calendar__root ds-calendar--' + (range ? 'range' : 'single') + '"' + a(o.attrs) + '>';
    if (range) h += '<div data-part="filters">' + SHORT.map(function (s, i) { return filterChip(s[0], o.shortcut === i, 'small', 'data-cal-short="' + i + '"'); }).join('') + '</div>';
    h += '<div data-part="titleGroup">' + button({ type: 'icon', app: 'base', size: 'small', aria: '이전 달', icon: 'line/chevron-left', attrs: 'data-part="monthButton" data-cal-month="-1"' })
      + '<span aria-live="polite">' + title + '</span>' + button({ type: 'icon', app: 'base', size: 'small', aria: '다음 달', icon: 'line/chevron-right', attrs: 'data-cal-month="1"' }) + '</div>';
    h += '<div role="grid" aria-label="' + title + '"><div role="row" data-part="dayRow">' + WEEK.map(function (w, i) { return '<span role="columnheader" aria-label="' + WEEK_NAME[i] + '">' + w + '</span>'; }).join('') + '</div>';
    for (var r = 0; r < 6; r++) {
      h += '<div role="row">';
      for (var c = 0; c < 7; c++) {
        var d = addD(s0, r * 7 + c), k = dfmt(d), isS = k === v.start, isE = range && k === v.end, mid = !!both && k > v.start && k < v.end, t = k === today;
        var pos = mid ? 'mid' : both && isS ? 'start' : both && isE ? 'end' : isS || isE ? 'sel' : '';
        h += '<span role="gridcell" data-part="date" aria-selected="' + (isS || isE || mid) + '"' + (pos ? ' data-pos="' + pos + '"' : '') + (d.getMonth() !== m ? ' data-adjacent=""' : '') + '>'
          + (pos && pos !== 'sel' ? '<span aria-hidden="true"></span>' : '')
          + '<button type="button" data-date="' + k + '" tabindex="' + (k === rover ? 0 : -1) + '"' + (off(k) ? ' disabled' : '')
          + ' aria-label="' + d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK_NAME[c] + (t ? ', 오늘' : '') + '"' + (t ? ' aria-current="date"' : '') + '>'
          + (t ? '<span aria-hidden="true"></span>' : '') + d.getDate() + FR + '</button></span>';
      }
      h += '</div>';
    }
    h += '</div><div data-part="buttonGroup">' + button({ type: 'square', app: 'base', size: 'medium', label: '취소', attrs: 'data-cal-act="cancel"' })
      + button({ type: 'square', app: 'primary', size: 'medium', label: '적용', attrs: 'data-cal-act="apply"' }) + '</div></div>';
    return h;
  }
  /* DatePicker = DateField + calendarAnchor(달력은 열 때 그림). o: dateField 옵션 + {min, max, pattrs(뿌리 속성)} */
  function datePicker(o) {
    o = o || {};
    return '<div class="ds-date-picker__root"' + (o.min ? ' data-min="' + esc(o.min) + '"' : '') + (o.max ? ' data-max="' + esc(o.max) + '"' : '') + a(o.pattrs) + '>' + dateField(o) + '<div data-part="calendarAnchor"></div></div>';
  }

  /* ── DatePicker 동작 (한 번에 하나만 열림) */
  var DP = null;
  function dpMode(f) { var m = /ds-date-field--(date-time-range|date-range|date-time|date)(\s|$)/.exec(f.className); return m ? m[1].replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }) : 'date'; }
  function dpRender() {
    if (!DP) return;
    var t = document.createElement('div');
    t.innerHTML = calendar({ mode: DP.range ? 'range' : 'single', view: DP.view, value: DP.v, today: DP.today, min: DP.min, max: DP.max, focus: DP.focus, shortcut: DP.shortcut });
    var n = t.firstChild, old = DP.anchor.firstElementChild;
    if (old) old.replaceWith(n); else DP.anchor.appendChild(n);
    dpPlace();
  }
  /* 다시 그려도 초점이 있던 단추로(React는 같은 요소를 고쳐 그려 초점이 그대로) */
  function dpKeep(fn) {
    var ae = document.activeElement, c = DP && DP.anchor.firstElementChild, key = null;
    if (ae && c && c.contains(ae)) ['data-cal-month', 'data-cal-short', 'data-cal-act', 'data-date'].some(function (k) { if (ae.hasAttribute(k)) { key = '[' + k + '="' + ae.getAttribute(k) + '"]'; return true; } return false; });
    fn();
    var n = key && DP && DP.anchor.querySelector(key); if (n) n.focus({ preventScroll: true });
  }
  function dpOpen(root) {
    if (DP) dpClose(false);
    var f = root.querySelector(':scope > .ds-date-field__root'), anchor = root.querySelector(':scope > [data-part="calendarAnchor"]');
    var btn = f && f.querySelector('[data-part="calendarButton"]'); if (!f || !anchor || !btn || btn.disabled) return;
    var ins = [].slice.call(f.querySelectorAll('input[data-key]')), val = {};
    ins.forEach(function (i) { if (i.value) val[i.getAttribute('data-key')] = i.value; });
    var now = new Date(), today = dfmt(now), mode = dpMode(f);
    DP = { root: root, f: f, anchor: anchor, btn: btn, ins: ins, range: /Range$/.test(mode), today: today, shortcut: -1, focus: '', min: root.getAttribute('data-min') || '', max: root.getAttribute('data-max') || '',
      v: { start: val.date, end: val.endDate, startTime: val.time, endTime: val.endTime }, view: (dparse(val.date) ? val.date : today).slice(0, 7) };
    f.setAttribute('data-open', 'true');
    dpRender();
  }
  /* back: 달력 안에 있던 초점을 달력 단추로 돌려줌(달력이 사라지면 초점이 body로 빠지지 않게) */
  function dpClose(back) {
    if (!DP) return;
    var P = DP, c = P.anchor.firstElementChild, had = !!(c && c.contains(document.activeElement));
    DP = null; if (c) c.remove(); P.f.removeAttribute('data-open');
    if ((back || had) && P.btn.isConnected) P.btn.focus({ preventScroll: true });
  }
  function dpApply() {
    var P = DP; if (!P) return;
    var nv = { date: P.v.start, endDate: P.v.end, time: P.v.startTime, endTime: P.v.endTime };
    P.ins.forEach(function (i) {
      var x = nv[i.getAttribute('data-key')] || '';
      if (i.value !== x) { i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    dpClose(true);
  }
  function dpPick(k) {
    var v = DP.v; DP.shortcut = -1; DP.focus = k;
    if (!DP.range) DP.v = { start: k, startTime: v.startTime, endTime: v.endTime };
    else if (!v.start || v.end) DP.v = { start: k, startTime: v.startTime, endTime: v.endTime };
    else if (k < v.start) DP.v = { start: k, end: v.start, startTime: v.startTime, endTime: v.endTime };
    else DP.v = { start: v.start, end: k, startTime: v.startTime, endTime: v.endTime };
    dpRender();
  }
  function dpMonth(n) { var d = new Date(+DP.view.slice(0, 4), +DP.view.slice(5, 7) - 1 + n, 1); DP.view = d.getFullYear() + '.' + pad2(d.getMonth() + 1); dpRender(); }
  function dpShort(i) {
    var r = SHORT[i][1](dparse(DP.today) || new Date());
    DP.shortcut = i; DP.view = dfmt(r[1]).slice(0, 7); DP.v = { start: dfmt(r[0]), end: dfmt(r[1]), startTime: DP.v.startTime, endTime: DP.v.endTime }; dpRender();
  }
  /* 방향키 · PageUp/PageDown · Home/End (Calendar.tsx onKey · move): 달이 바뀌면 그 달을 보이고 그 날에 초점 */
  function dpKey(e, b) {
    var d = dparse(b.getAttribute('data-date')), to = null, step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!d) return;
    if (step[e.key]) to = addD(d, step[e.key]);
    else if (e.key === 'PageUp' || e.key === 'PageDown') to = new Date(d.getFullYear(), d.getMonth() + (e.key === 'PageUp' ? -1 : 1), d.getDate());
    else if (e.key === 'Home' || e.key === 'End') to = addD(d, e.key === 'Home' ? -d.getDay() : 6 - d.getDay());
    if (!to) return;
    e.preventDefault();
    var k = dfmt(to); DP.focus = k; DP.view = k.slice(0, 7); dpRender();
    var n = DP.anchor.querySelector('[data-date="' + k + '"]'); if (n) n.focus({ preventScroll: true });
  }
  /* 시안 배치: 달력을 화면에 고정해 창(모달) 안 넘침 스크롤에 잘리지 않게. 자리는 React와 같음(칸 아래 date-picker-space-offset, 왼쪽 맞춤).
     아래 자리가 모자라면 칸 위로 · 가로는 화면 안으로 */
  function dpPlace() {
    if (DP && !DP.root.isConnected) { dpClose(false); return; } /* 칸이 다시 그려져 빠짐(예: 창을 닫았다 다시 엶) */
    var c = DP && DP.anchor.firstElementChild; if (!c) return;
    c.style.top = c.style.left = '';
    var off = parseFloat(getComputedStyle(c).top) || 0; /* 생성 CSS의 top: var(--date-picker-space-offset)을 px로(토큰은 rem이라 직접 읽지 않음) */
    var an = DP.anchor.getBoundingClientRect(), box = DP.f.querySelector('[data-part="controlGroup"]').getBoundingClientRect();
    var w = c.offsetWidth, h = c.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight, g = 8;
    var top = an.top + off, left = an.left;
    if (top + h > H - g && box.top - off - h >= g) top = box.top - off - h;
    else if (top + h > H - g) top = Math.max(g, H - g - h);
    left = Math.max(g, Math.min(left, W - g - w));
    c.style.top = top + 'px'; c.style.left = left + 'px';
    var r = c.getBoundingClientRect(); /* 변형(transform)된 조상이 있으면 그 기준으로 보정 */
    if (Math.abs(r.left - left) > 0.5 || Math.abs(r.top - top) > 0.5) { c.style.left = (2 * left - r.left) + 'px'; c.style.top = (2 * top - r.top) + 'px'; }
  }
  window.addEventListener('resize', function () { if (DP) dpPlace(); });
  document.addEventListener('scroll', function (e) { if (DP && !(DP.anchor.contains(e.target))) dpPlace(); }, true);
  /* 달력 단추를 눌러도 칸의 초점이 그대로(React onMouseDown preventDefault) */
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.ds-date-field__root [data-part="calendarButton"]')) e.preventDefault(); }, true);
  /* 바깥을 누르면 닫힘(React: document pointerdown) */
  document.addEventListener('pointerdown', function (e) { if (DP && (!DP.root.isConnected || !DP.root.contains(e.target))) dpClose(false); }, true);
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var cb = t.closest('.ds-date-picker__root > .ds-date-field__root [data-part="calendarButton"]');
    if (cb) { if (cb.disabled) return; var root = cb.closest('.ds-date-picker__root'); if (DP && DP.root === root) dpClose(false); else dpOpen(root); return; }
    if (!DP || !DP.anchor.contains(t)) return;
    var x;
    if ((x = t.closest('[data-cal-month]'))) dpKeep(function () { dpMonth(+x.getAttribute('data-cal-month')); });
    else if ((x = t.closest('[data-cal-short]'))) dpKeep(function () { dpShort(+x.getAttribute('data-cal-short')); });
    else if ((x = t.closest('[data-cal-act]'))) { if (x.getAttribute('data-cal-act') === 'apply') dpApply(); else dpClose(true); }
    else if ((x = t.closest('button[data-date]'))) { if (!x.disabled) { var k = x.getAttribute('data-date'); dpKeep(function () { dpPick(k); }); } }
  });
  /* Esc: 달력만 닫고 창(모달)까지 닫히지 않게(React: e.stopPropagation). 시안의 창 닫기 Esc도 window 캡처라 같은 자리의 뒤 리스너까지 막음(stopImmediatePropagation)
     — 이 파일은 <head>에서 먼저 실려 window 캡처 리스너 중 맨 앞 */
  window.addEventListener('keydown', function (e) {
    if (DP && !DP.root.isConnected) dpClose(false); /* 칸이 다시 그려져 빠진 경우 */
    if (!DP || !DP.root.contains(e.target)) return;
    if (e.key === 'Escape') { if (e.isComposing) return; e.preventDefault(); e.stopImmediatePropagation(); dpClose(true); return; }
    var b = e.target.closest && e.target.closest('button[data-date]');
    if (b && DP.anchor.contains(b)) dpKey(e, b);
  }, true);
  /* 칸에 친 글자: 숫자만 받아 날짜(시간) 모양으로 */
  document.addEventListener('input', function (e) {
    var i = e.target; if (!i || !i.matches || !i.matches('.ds-date-field__root input[data-key]')) return;
    var f = fmtDigits(i.value, /time$|Time$/.test(i.getAttribute('data-key')) ? 'time' : 'date'); if (i.value !== f) i.value = f;
  }, true);
  window.DSM = { badge: badge, tooltip: tooltip, toast: toast, snackbar: snackbar,  svg: svg, icon: icon, button: button, close: close, setLabel: setLabel, checkbox: checkbox, radio: radio, switch: switchEl, tabs: tabs, selectTab: selectTab, filterChip: filterChip, tag: tag, field: field, setPlaceholder: setPlaceholder, esc: esc, dateField: dateField, calendar: calendar, datePicker: datePicker, dateOk: function (x) { return !!dparse(x); } };
})();
