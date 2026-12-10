/* 시안 A · B 전용(ds/sian78.js · 빌드(ds/sian7.py)가 페이지 끝에 붙임 · 시안 6에는 없음)
   12/07 댓글(시안 A SB 화면 머리) '확대시 에이전트가 창이 닫히고 전체로 열어져야하는거 아니야? 왜 반만 열어?'
   v42(채팅 '확대시 에이전트가 안되네')는 확대해도 대화 칸을 연 채 대화 칸 앞까지만(반) 열었음
   → SB 화면 확대(.max)가 켜지면 대화 칸을 닫고 화면 전체로. 확대 중 ✦로 대화를 열면 대화 칸 앞까지(반 · 둥근 모서리, ds/sian78-layout.css)
   · 확대 전에 대화가 열려 있었으면 확대가 끝날 때(확대 단추 · 창 닫기 등) 대화를 다시 엶(보던 그대로)
     확대 중에 대화를 직접 열었으면(그 뒤 닫았어도) 다시 열지 않음 — 사람이 정한 대로 둠
   · 767 이하는 SB 화면 창이 원래 화면 전체이고 대화가 바탕 화면 → 손대지 않음 */
(function () {
  'use strict';
  var sh = document.getElementById('shell'), vw = document.getElementById('viewer');
  if (!sh || !vw) return;
  var phone = matchMedia('(max-width: 767px)');
  var was = false, reopen = false;
  function shown(e) { return !e.hidden && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; }
  function chat(on) { document.dispatchEvent(new CustomEvent('mk:chat', { detail: on })); }
  function sync() {
    var now = vw.classList.contains('max') && shown(vw), open = !sh.classList.contains('mk-cx');
    if (now && !was) { was = true; if (open && !phone.matches) { reopen = true; chat(false); } return; }
    if (!now && was) { was = false; if (reopen && !open && !phone.matches) chat(true); reopen = false; return; }
    if (now && open) reopen = false;
  }
  new MutationObserver(sync).observe(vw, { attributes: true, attributeFilter: ['class', 'hidden'] });
  new MutationObserver(sync).observe(sh, { attributes: true, attributeFilter: ['class'] });
  sync();
})();

/* 업무 목록 '삭제'(삭제 모드): 지울 수 있는 SB(휴지통 줄)가 든 접힌 업무 영역을 아코디언처럼 펼쳐 보여 줌
   12/07 컨펌 페이지 댓글 f807b183 '삭제를 누르면 삭제할 수 있는 부분이 아코디언으로 열려서 보여줘야'
   - 펼치기 · 접기는 본체 접기 단추(.mk-tw)를 눌러서 함 → 본체가 기억하는 접힘 상태와 함께 감
   - 전체 업무 탭은 처음에 접혀 있어 특히 필요. 내 업무도 직접 접어 둔 영역이 있으면 펼침
   - '완료'(삭제 모드 끝)면 이 동작이 펼친 영역만 다시 접음. 삭제 중 사용자가 직접 접거나 편 영역은 손대지 않음
   - 탭을 바꿔 끝나 그 탭 목록이 지금 없으면, 그 탭 목록이 다시 그려질 때 접음
   - 삭제 중 목록이 다시 그려지면(삭제 · 되돌리기) 새로 보이는 접힌 영역도 펼침. 처음 펼친 첫 휴지통 줄이 안 보이면 목록을 그만큼 넘김 */
(function () {
  'use strict';
  var opened = {}, skip = {}, mode = false;
  function tree() { return document.getElementById('mk-sb-tree'); }
  function grp(k) { var t = tree(); return t && t.querySelector(':scope > li.wk-g[data-mk-k="' + CSS.escape(k) + '"]'); }
  function tw(l) { var b = l && l.querySelector(':scope > .mk-arh > .mk-tw'); return b && !b.disabled ? b : null; }
  var self = false;
  function press(b) { self = true; try { b.click(); } finally { self = false; } }
  function openAll(first) {
    var t = tree(), sec = document.querySelector('.mk-tt.sb-delmode'); if (!t || !sec || !sec.contains(t)) return;
    var go = null;
    [].forEach.call(t.querySelectorAll(':scope > li.wk-g.fold'), function (l) {
      var k = l.dataset.mkK, d = l.querySelector('.sb-del-b:not([disabled])'), b = tw(l); if (!d || !b || skip[k]) return;
      press(b);
      if (!l.classList.contains('fold')) { opened[k] = true; if (!go) go = d; }
    });
    if (first && go) { var row = go.closest('.mk-sbl') || go; var r = row.getBoundingClientRect(), box = t.closest('.mk-tt') || t; var br = box.getBoundingClientRect(); if (r.bottom > br.bottom || r.top < br.top) row.scrollIntoView({ block: 'nearest' }); }
  }
  function restore() {
    Object.keys(opened).forEach(function (k) {
      var l = grp(k); if (!l) return;
      if (!l.classList.contains('fold')) { var b = tw(l); if (b) press(b); }
      delete opened[k];
    });
  }
  function check() {
    var on = !!document.querySelector('.mk-tt.sb-delmode');
    if (on && !mode) { mode = true; skip = {}; openAll(true); return; }
    if (!on && mode) { mode = false; skip = {}; restore(); return; }
  }
  /* 사용자가 삭제 중 직접 접기 · 펼치기를 누르면 그 영역은 이 동작이 다루지 않음 */
  document.addEventListener('click', function (e) {
    if (self || !mode) return;
    var b = e.target.closest && e.target.closest('#mk-sb-tree .mk-tw'); if (!b) return;
    var l = b.closest('li.wk-g'); if (!l) return;
    skip[l.dataset.mkK] = true; delete opened[l.dataset.mkK];
  }, true);
  var q = 0;
  function later() { if (q) return; q = requestAnimationFrame(function () { q = 0; if (mode) openAll(false); else restore(); }); }
  function start() {
    var t = tree(), tts = document.querySelectorAll('.mk-tt'); if (!t || !tts.length) return false;
    var mo = new MutationObserver(check);
    [].forEach.call(tts, function (x) { mo.observe(x, { attributes: true, attributeFilter: ['class'] }); });
    new MutationObserver(later).observe(t, { childList: true });
    check(); return true;
  }
  if (!start()) document.addEventListener('DOMContentLoaded', start);
})();
/* v50(12/09) 아이콘 · 제목 — 피그마 시안 기준(아이콘은 포털 아이콘 그대로)
   · 댓글 cefa97ca: GNB 계정 단추 = 사람 아이콘(filled/user) + 이름 + 펼침(line/chevron-down) · 회색 면 알약(ds/sian78-layout.css)
   · 채팅 '다운로드 버튼은 앞에 아이콘이 다 있어야': 글자에 '다운로드'가 든 버튼 앞에 line/download, '업로드 · 파일 선택'은 line/upload
     (이미 아이콘이 있는 버튼 · 글자가 긴 안내는 건드리지 않음)
   · 댓글 3d201387 'SB 제목 2줄 처리': 제목 글자를 .mk-vt-tx로 감싸 2줄까지 보이고 넘으면 … (연필 단추는 늘 보임) */
(function () {
  'use strict';
  function svg(d) { return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><path ' + d + '/></svg>'; }
  var IC = { user: svg('fill-rule="evenodd" clip-rule="evenodd" d="M14.5 12.0594C14.5 11.6663 14.3692 11.2833 14.1271 10.9653C14.1246 10.9622 14.1214 10.9591 14.1197 10.956C12.7263 9.20254 10.3677 8.30806 8.00167 8.30885C5.63485 8.3104 3.27781 9.20803 1.88838 10.9629C1.88676 10.9652 1.88513 10.9683 1.88269 10.9707C1.64302 11.2833 1.51302 11.6601 1.51056 12.047C1.50081 12.2103 1.5 12.4231 1.5 12.6429C1.5 13.1358 1.70556 13.6078 2.07119 13.956C2.43681 14.3042 2.93242 14.5 3.44999 14.5H12.5499C13.0675 14.5 13.5631 14.3042 13.9287 13.956C14.2944 13.6078 14.4999 13.1358 14.4999 12.6429L14.5 12.0594ZM8.00006 1.5C6.20607 1.5 4.75008 2.88666 4.75008 4.59523C4.75008 6.3038 6.20607 7.69046 8.00006 7.69046C9.79405 7.69046 11.25 6.3038 11.25 4.59523C11.25 2.88666 9.79405 1.5 8.00006 1.5Z" fill="currentColor"'), chev: svg('d="M7.72457 10.9179C7.91865 11.0461 8.18261 11.0243 8.35348 10.8535L13.3535 5.85348C13.5487 5.65822 13.5487 5.34171 13.3535 5.14645C13.1582 4.95118 12.8417 4.95118 12.6464 5.14645L7.99996 9.79293L3.35348 5.14645C3.15822 4.95118 2.84171 4.95118 2.64645 5.14645C2.45118 5.34171 2.45118 5.65822 2.64645 5.85348L7.64645 10.8535L7.72457 10.9179Z" fill="currentColor"'), down: svg('d="M1.5 13V11C1.5 10.7239 1.72386 10.5 2 10.5C2.27614 10.5 2.5 10.7239 2.5 11V13C2.5 13.5523 2.94772 14 3.5 14H12.5C13.0523 14 13.5 13.5523 13.5 13V11C13.5 10.7239 13.7239 10.5 14 10.5C14.2761 10.5 14.5 10.7239 14.5 11V13C14.5 14.1046 13.6046 15 12.5 15H3.5C2.39543 15 1.5 14.1046 1.5 13ZM7.5 1.5C7.5 1.22386 7.72386 1 8 1C8.27614 1 8.5 1.22386 8.5 1.5V10.333L11.1553 7.80469C11.3552 7.61425 11.6719 7.6223 11.8623 7.82227C12.0524 8.0222 12.0444 8.33797 11.8447 8.52832L8.34473 11.8623C8.15167 12.046 7.84833 12.046 7.65527 11.8623L4.15527 8.52832C3.95557 8.33797 3.94764 8.0222 4.1377 7.82227C4.32814 7.6223 4.64476 7.61425 4.84473 7.80469L7.5 10.333V1.5Z" fill="currentColor"'), up: svg('d="M1.5 13.0002V11.0002C1.5 10.7241 1.72386 10.5002 2 10.5002C2.27614 10.5002 2.5 10.7241 2.5 11.0002V13.0002C2.5 13.5521 2.94814 14.0002 3.5 14.0002H12.5C13.0519 14.0002 13.5 13.5521 13.5 13.0002V11.0002C13.5 10.7241 13.7239 10.5002 14 10.5002C14.2761 10.5002 14.5 10.7241 14.5 11.0002V13.0002C14.5 14.1043 13.6041 15.0002 12.5 15.0002H3.5C2.39586 15.0002 1.5 14.1043 1.5 13.0002ZM7.5 11.5002V2.66621L4.84473 5.1955C4.64474 5.38578 4.32808 5.37785 4.1377 5.17793C3.94741 4.97794 3.95535 4.66128 4.15527 4.4709L7.65527 1.13789L7.73242 1.07734C7.92241 0.956879 8.17584 0.977192 8.34473 1.13789L11.8447 4.4709C12.0447 4.66128 12.0526 4.97794 11.8623 5.17793C11.6719 5.37785 11.3553 5.38578 11.1553 5.1955L8.5 2.66621V11.5002C8.5 11.7763 8.27614 12.0002 8 12.0002C7.72386 12.0002 7.5 11.7763 7.5 11.5002Z" fill="currentColor"') };
  /* v52(12/09): DS Button과 같은 구조 — iconslot > span[aria-hidden](크기는 DS 생성 CSS가 단추 크기 토큰으로) > svg */
  function span(c, k) { var s = document.createElement('span'); s.className = c; s.setAttribute('aria-hidden', 'true'); s.innerHTML = c.indexOf('ds-button__iconslot') >= 0 ? '<span aria-hidden="true">' + IC[k] + '</span>' : IC[k]; return s; }
  /* v52(12/09) 단추 전수 점검: 계정 단추 아이콘을 글자 칸 밖 DS 자리로 — 사람 = 앞 아이콘 칸(ds-button__iconslot) · ∨ = 뒤 아이콘 칸(ds-button__trailing).
     크기는 DS round medium 아이콘 토큰(16) · 단추와 사이는 DS 간격. data-dsup = dsup.js가 다시 감싸지 않게 */
  function slot(c, k) { var s = span(c + ' ds-button__iconslot', k); s.className = c; s.setAttribute('data-dsup', ''); return s; }
  function acc() {
    var b = document.getElementById('acc64'), n = b && b.querySelector('.acc64-n'), lb = b && b.querySelector(':scope > .ds-button__label'); if (!n || !lb) return;
    var ic = b.querySelector('.mk-acc-ic'), cv = b.querySelector('.mk-acc-cv');
    if (ic && (ic.parentNode !== b || !ic.classList.contains('ds-button__iconslot'))) { ic.remove(); ic = null; }
    if (cv && (cv.parentNode !== b || !cv.classList.contains('ds-button__trailing'))) { cv.remove(); cv = null; }
    if (!ic) b.insertBefore(slot('mk-acc-ic ds-button__iconslot', 'user'), lb);
    if (!cv) b.insertBefore(slot('mk-acc-cv ds-button__trailing', 'chev'), lb.nextSibling);
    b.classList.add('mk-acc-pill');
    /* v73에서 계정 단추를 DS round large(40)로 바꿨다가 v78(댓글 9bb7fde5 '위아래 좌우 2픽셀 더')에서 원래 DS medium(36)으로 — GNB 틀 안쪽 6 */
  }
  var RD = /다운로드/, RU = /업로드|파일 선택/;
  function fi() {
    [].forEach.call(document.querySelectorAll('button:not(.mk-fi-b), a[role="button"]:not(.mk-fi-b)'), function (b) {
      if (b.querySelector('svg, img')) return;
      var t = (b.textContent || '').replace(/\s+/g, ' ').trim(); if (!t || t.length > 30) return;
      var k = RD.test(t) ? 'down' : RU.test(t) ? 'up' : ''; if (!k) return;
      var lb = b.querySelector(':scope > .ds-button__label');
      if (lb) b.insertBefore(span('mk-fi ds-button__iconslot', k), lb); else b.insertBefore(span('mk-fi', k), b.firstChild);
      b.classList.add('mk-fi-b');
    });
    /* v52(12/09) 사용자 '다운로드 단추가 DS 단추 맞아? 아이콘 때문에 틀어져 보여': DS 단추 정리
       · 나중에 DS 단추로 바뀌며 아이콘이 글자 칸(.ds-button__label) 안으로 들어간 것 → 글자 칸 앞(단추 바로 아래)으로
       · 예전 구조(안쪽 span에 aria-hidden 없음) → DS 생성 CSS가 크기를 잡도록 aria-hidden */
    [].forEach.call(document.querySelectorAll('.mk-fi-b.ds-button__root'), function (b) {
      var ic = b.querySelector('.mk-fi'), lb = b.querySelector(':scope > .ds-button__label'); if (!ic) return;
      if (!ic.classList.contains('ds-button__iconslot')) ic.classList.add('ds-button__iconslot');
      /* dsup.js는 단추 바로 아래 부품에 data-dsup가 없으면 단추를 다시 감싸 아이콘을 글자 칸에 넣음 → dsup가 만든 아이콘 칸과 같은 표시 */
      if (!ic.hasAttribute('data-dsup')) ic.setAttribute('data-dsup', '');
      var inn = ic.firstElementChild;
      if (inn && inn.tagName === 'svg') { var w = document.createElement('span'); w.setAttribute('aria-hidden', 'true'); ic.insertBefore(w, inn); w.appendChild(inn); }
      else if (inn && inn.tagName === 'SPAN' && inn.getAttribute('aria-hidden') !== 'true') inn.setAttribute('aria-hidden', 'true');
      if (lb && ic.parentNode !== b) b.insertBefore(ic, lb);
    });
  }
  function title() {
    var t = document.getElementById('vw-title'); if (!t) return;
    var tx = [].filter.call(t.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); }); if (!tx.length) return;
    var w = t.querySelector(':scope > .mk-vt-tx');
    if (!w) { w = document.createElement('span'); w.className = 'mk-vt-tx'; t.insertBefore(w, tx[0]); }
    tx.forEach(function (n) { w.appendChild(n); });
    [].forEach.call(t.childNodes, function (n) { if (n.nodeType === 3 && !n.nodeValue.trim()) n.remove(); });
  }
  var q = 0;
  function run() { q = 0; acc(); fi(); title(); }
  function later() { if (!q) q = requestAnimationFrame(run); }
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  run();
})();

/* v50-2 (12/09): 단계 상세 탭(채팅) · 기획 문서 4종 문서 왼쪽 시작선(댓글 1abc90a5) */
(() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function stpTabs() {
    const sp = document.getElementById('stpanel'); if (!sp || sp.hidden) return;
    const hd = sp.querySelector(':scope > header.vw-top'); if (!hd) return;
    const st = [...document.querySelectorAll('#s6-pg .s6-st[data-s6-step]')]; if (!st.length) return;
    const m = /^(\d+)\s*\/\s*(\d+)/.exec(((document.getElementById('sp-sub') || {}).textContent || '').trim()); const cur = m ? +m[1] - 1 : -1;
    const sig = st.map(x => x.dataset.s6Step).join(',') + '|' + cur;
    let tl = sp.querySelector(':scope > .mk-stp-tabs'); if (tl && tl.dataset.sig === sig) return;
    if (!tl) { tl = document.createElement('div'); tl.className = 'mk-stp-tabs ds-tabs__root ds-tabs--underline ds-tabs--medium'; tl.setAttribute('role', 'tablist'); tl.setAttribute('aria-label', '단계'); hd.after(tl); }
    tl.innerHTML = st.map((x, i) => { const on = i === cur, nm = (x.getAttribute('title') || '').split(' · ')[0] || x.textContent.trim();
      return `<button type="button" role="tab" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-act="step" data-id="${esc(x.dataset.s6Step)}"${on ? ' data-part="indicator"' : ''}${i === st.length - 1 ? ' data-last="true"' : ''}><span data-part="label">${esc(nm)}</span><span aria-hidden="true" data-part="focusRing"></span></button>`; }).join('');
    tl.dataset.sig = sig;
    const a = tl.querySelector('[aria-selected="true"]'); if (a) tl.scrollLeft = Math.max(0, a.offsetLeft - (tl.clientWidth - a.offsetWidth) / 2);
  }
  function dcfr() {
    const f = document.getElementById('dc-fr'); if (!f || f.__mk50) return; f.__mk50 = 1;
    const ap = () => { try { const d = f.contentDocument; if (!d || !d.head || d.getElementById('mk-dcfr')) return; const v = getComputedStyle(document.documentElement).getPropertyValue('--space-20').trim();
      const s = d.createElement('style'); s.id = 'mk-dcfr'; s.textContent = 'html body{margin:0 !important;padding:0 0 ' + v + ' !important}'; d.head.appendChild(s); } catch (e) {} };
    f.addEventListener('load', ap); ap();
  }
  let q = 0;
  function sx0() { document.querySelectorAll('#vw-b .vw-l > .mk-sx-card').forEach(e => e.classList.toggle('mk-h0', e.offsetHeight === 0)); }
  function cfab() { const f = document.getElementById('mk-cfab'); if (!f) return; const ch = document.getElementById('view-chat'); const open = !!(ch && ch.getClientRects().length);
    const gate = !!document.querySelector('#mk-gate:not([hidden])') && !!(document.getElementById('mk-gate') || {}).getClientRects?.().length;
    const other = [...document.querySelectorAll('.sb-fab--ai')].some(x => x.getClientRects().length);
    f.classList.toggle('mk-cfab-force', !open && !other && !gate);
    /* v91 채팅 '중복된 에이전트 플로팅 버튼': SB 화면 안 ✦가 보이면 같은 동작의 스튜디오 ✦는 숨김(CSS mk-cfab-off) */
    f.classList.toggle('mk-cfab-off', other && !gate); }
  function run() { q = 0; stpTabs(); dcfr(); sx0(); cfab(); }
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  run();
})();

/* v52 (12/09) 사용자 '지금 버튼 다 DS 포털 구조 쓰는지 확인': 점검에서 DS Button이 아니던 단추를 DS Button 구조로
   · 업무자료 › 등록 '파일 선택' · '이미지 (선택, 여러 장)'(label.mk-btn, 파일 칸을 여는 label) → square · base · medium + 앞 line/upload
     (옆 '예시 파일 넣기'와 같은 DS 단추. 글자 · 동작 그대로, 키보드 초점은 숨은 파일 칸이 받으므로 그 초점에 DS 포커스 링을 보임 — ds/sian78-layout.css)
   · 진행 상태 아래 '진행 기록 크게 보기' · '단계 상세 보기(화면 목록 확인 보기)' 글자 단추 → square · secondary · small
     (같은 줄 'SB 화면 보기'와 같은 DS 단추. '새 n' 배지는 DS Button에 배지 칸이 없어 뒤 칸(ds-button__trailing)에 둠 — 누르는 영역 그대로) */
(() => {
  const UP = '<svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><path d="M1.5 13.0002V11.0002C1.5 10.7241 1.72386 10.5002 2 10.5002C2.27614 10.5002 2.5 10.7241 2.5 11.0002V13.0002C2.5 13.5521 2.94814 14.0002 3.5 14.0002H12.5C13.0519 14.0002 13.5 13.5521 13.5 13.0002V11.0002C13.5 10.7241 13.7239 10.5002 14 10.5002C14.2761 10.5002 14.5 10.7241 14.5 11.0002V13.0002C14.5 14.1043 13.6041 15.0002 12.5 15.0002H3.5C2.39586 15.0002 1.5 14.1043 1.5 13.0002ZM7.5 11.5002V2.66621L4.84473 5.1955C4.64474 5.38578 4.32808 5.37785 4.1377 5.17793C3.94741 4.97794 3.95535 4.66128 4.15527 4.4709L7.65527 1.13789L7.73242 1.07734C7.92241 0.956879 8.17584 0.977192 8.34473 1.13789L11.8447 4.4709C12.0447 4.66128 12.0526 4.97794 11.8623 5.17793C11.6719 5.37785 11.3553 5.38578 11.1553 5.1955L8.5 2.66621V11.5002C8.5 11.7763 8.27614 12.0002 8 12.0002C7.72386 12.0002 7.5 11.7763 7.5 11.5002Z" fill="currentColor"/></svg>';
  const FR = '<span aria-hidden="true" data-part="focusRing" class="ds-button__focusring"></span>';
  const own = b => [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join('').replace(/\s+/g, ' ').trim();
  const intact = b => { const l = b.lastElementChild; return !!l && l.getAttribute('data-part') === 'focusRing' && !!b.querySelector(':scope > .ds-button__label') && !own(b); };
  function files() {
    document.querySelectorAll('label.mk-btn[for]').forEach(l => {
      const i = document.getElementById(l.htmlFor); if (!i || i.type !== 'file') return;
      l.classList.add('ds-button__root', 'ds-button--square', 'ds-button--base', 'ds-button--medium', 'mk-fi-b');
      if (intact(l)) return;
      const t = own(l) || (l.querySelector('.ds-button__label') || {}).textContent || '';
      l.innerHTML = '<span class="mk-fi ds-button__iconslot" aria-hidden="true" data-dsup=""><span aria-hidden="true">' + UP + '</span></span><span class="ds-button__label" data-dsup=""></span>' + FR;
      l.querySelector('.ds-button__label').textContent = t;
    });
  }
  function s6f() {
    document.querySelectorAll('#s6-pg .s6-pg-f > button[data-s6="wide"], #s6-pg .s6-pg-f > button[data-s6="back"]').forEach(b => {
      b.classList.add('ds-button__root', 'ds-button--square', 'ds-button--secondary', 'ds-button--small');
      if (intact(b)) return;
      const bd = b.querySelector('.s6-pg-new'), t = own(b) || ((b.querySelector('.ds-button__label') || {}).textContent || '').trim();
      b.textContent = '';
      const lb = document.createElement('span'); lb.className = 'ds-button__label'; lb.setAttribute('data-dsup', ''); lb.textContent = t; b.appendChild(lb);
      if (bd) { const tr = document.createElement('span'); tr.className = 'ds-button__trailing mk-s6-bd'; tr.setAttribute('data-dsup', ''); tr.appendChild(bd); b.appendChild(tr); }
      b.insertAdjacentHTML('beforeend', FR);
    });
  }
  let q = 0;
  function run() { q = 0; files(); s6f(); }
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
})();

/* v53 (12/09)
   · 댓글 668bf6ae: 계정 정보 구역마다 묶음(mk-acc-g)으로 감쌈 — 프로필(아바타 · 이름 + 사번 등) / BSS SB Studio 역할(+ SSO 안내) / 내 정보 / 다크 모드 / 자동 저장.
     홍길동 아래 '작성자' 글자 삭제(역할 '작성자'는 아래 'BSS SB Studio 역할'에 그대로)
   · 댓글 dfcc51de: 새 SB 만들기 › 적용할 자료 '열기 · 닫기'(분류 묶음 모두 펼치기 · 접기)를 검색 줄에서 빼서 그 기능이 열리는 트리 상자 안 위쪽 줄로.
     트리 목록은 다시 그려져도(innerHTML) 감싸개는 그대로 · 창 전체를 다시 그리면 다시 옮김. 그리기 전에 옮겨지도록 MutationObserver 콜백에서 바로 처리 */
(() => {
  function accGroup() {
    const c = document.querySelector('#acc64-p .ds-popover__content'); if (!c) return;
    const h = c.querySelector('.acc64-h');
    if (h) [...h.querySelectorAll('div > span')].forEach(s => { if (s.textContent.trim() === '작성자') s.remove(); });
    let g = null;
    [...c.children].forEach(k => {
      if (k.classList.contains('mk-acc-g')) { g = k; return; }
      if (k.matches('.acc64-h, .acc64-sec') || !g) { g = document.createElement('div'); g.className = 'mk-acc-g'; c.insertBefore(g, k); }
      g.appendChild(k);
    });
  }
  function faBox() {
    const b = document.getElementById('mk-nw-fa'), t = document.getElementById('mk-nw-tree'); if (!b || !t) return;
    let w = t.parentElement;
    if (!w.classList.contains('mk-nw-wbx')) { w = document.createElement('div'); w.className = 'mk-nw-wbx'; t.parentNode.insertBefore(w, t); w.appendChild(t); }
    let hd = w.querySelector(':scope > .mk-nw-wbh');
    if (!hd) { hd = document.createElement('div'); hd.className = 'mk-nw-wbh'; w.insertBefore(hd, t); }
    if (b.parentNode !== hd) hd.appendChild(b);
  }
  let busy = false;
  function run() { if (busy) return; busy = true; try { accGroup(); faBox(); } finally { busy = false; } }
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  run();
})();
/* v54(12/09) 채팅 '가운데에 나오는 모든 화면 패딩 20': 떠 있는 창(상세 업무 · 디스크립션 · 입력 자료)의 처음 자리가
   가운데 패널 가장자리에서 16 → 20(v55부터 24, 아래 G). 처음 자리는 공통 원본이 정하므로, 창이 처음 나타날 때(또는 머리 두 번 눌러 처음 자리로 돌릴 때)
   붙은 쪽 가장자리와 사이가 12~G 미만이면 그 창을 끌어 옮기는 것과 같은 신호로 G가 되게 옮김(옮긴 자리는 공통 원본이 기억, 끌어 옮긴 창은 건드리지 않음) */
(function () {
  const seen = new WeakMap();
  function nudge(el, dx) {
    const h = el.querySelector(':scope > .flt-h'); if (!h || !dx) return;
    const r = h.getBoundingClientRect(), x = r.left + 4, y = r.top + 4, o = { bubbles: true, cancelable: true, button: 0, pointerId: 77, isPrimary: true };
    h.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: x, clientY: y }, o)));
    document.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x + dx, clientY: y }, o)));
    document.dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientX: x + dx, clientY: y }, o)));
  }
  function fit(el) {
    const V = document.getElementById('viewer'); if (!V) return; const vr = V.getBoundingClientRect(), r = el.getBoundingClientRect();
    const gr = vr.right - r.right, gl = r.left - vr.left, G = 24;
    if (gr >= 12 && gr < G) nudge(el, -(G - gr)); else if (gl >= 12 && gl < G) nudge(el, G - gl);
  }
  function check() {
    document.querySelectorAll('#vw-b.mk-sx > .flt').forEach(el => {
      const on = !!el.getClientRects().length && getComputedStyle(el).position === 'fixed';
      const was = seen.get(el); seen.set(el, on);
      if (on && !was) requestAnimationFrame(() => requestAnimationFrame(() => fit(el)));
    });
  }
  document.addEventListener('dblclick', e => { const h = e.target.closest && e.target.closest('#vw-b.mk-sx > .flt > .flt-h'); if (!h || e.target.closest('button')) return; const el = h.parentElement; requestAnimationFrame(() => requestAnimationFrame(() => fit(el))); });
  let q = 0;
  new MutationObserver(() => { if (!q) { q = 1; requestAnimationFrame(() => { q = 0; check(); }); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  check();
})();

/* v56(12/09) 댓글 0001282b '계정 정보 대신 홍길동 · 글꼴은 다른 제목과 맞춤': 계정 메뉴 제목 줄에 '계정 정보' 대신 이름(홍길동)을 넣고,
   첫 묶음의 이름 줄(.acc64-h)은 숨김(이름이 두 번 나오지 않게). 이름은 그려진 이름 줄에서 가져옴 · 창 이름(aria-label '계정 정보')은 그대로 */
(() => {
  function accTitle() {
    const p = document.getElementById('acc64-p'); if (!p) return;
    const t = p.querySelector('.ds-popover__title'), nm = p.querySelector('.acc64-h b'); if (!t || !nm) return;
    const v = nm.textContent.trim(); if (v && t.textContent !== v) t.textContent = v;
    const h = nm.closest('.acc64-h'); if (h && !h.hidden) h.hidden = true;
    /* v57 댓글 44584e5a '삭제': 'BSS SB Studio 역할' 소제목 숨김 */
    p.querySelectorAll('.acc64-sec > h4').forEach(x => { if (x.textContent.trim() === 'BSS SB Studio 역할' && !x.hidden) x.hidden = true; });
  }
  new MutationObserver(accTitle).observe(document.body, { childList: true, subtree: true });
  accTitle();
})();

/* v59(12/09) 댓글 38fa0cf3 '삭제': 계정 메뉴 'SSO 로그인 때 시스템이 가져오는 계정 정보 · 시연용 예시 값' 안내 숨김.
   댓글 b52b83a7 '마이페이지 알람 이용가이드는 하단에 버튼으로': 가운데 '내 정보' 묶음을 숨기고, 같은 세 단추(같은 순서 · 같은 동작 data-acc64-go)를
   창 맨 아래 DS Popover footer(ds-popover__footer)에 DS 버튼(square · base · small)으로. 창을 열 때마다 다시 그려지므로(innerHTML) 그때마다 다시 붙임 */
(() => {
  function accFoot() {
    const p = document.getElementById('acc64-p'); if (!p || p.hidden) return;
    p.querySelectorAll('.ds-popover__content p').forEach(x => { if (/^SSO 로그인 때/.test(x.textContent.trim()) && !x.hidden) x.hidden = true; });
    const my = p.querySelector('.acc64-my'), cs = p.querySelector('.ds-popover__contents'); if (!my || !cs) return;
    const g = my.closest('.mk-acc-g'); if (g && !g.hidden) g.hidden = true;
    if (!my.hidden) my.hidden = true;
    if (cs.querySelector(':scope > .acc64-ft')) return;
    const bs = [...my.querySelectorAll('[data-acc64-go]')]; if (!bs.length || !window.DSM) return;
    const f = document.createElement('div'); f.className = 'ds-popover__footer acc64-ft';
    /* v74(12/10) 메모 d4b3ac68('아래 버튼 왼쪽 정렬 · 버튼 앞에 아이콘 붙을 거 있나?'): 단추 앞 아이콘(DS Button 앞 칸 ds-button__iconslot) —
       마이페이지 = line/user · 이용가이드 = line/question(DS 아이콘). 알림은 DS 아이콘 묶음에 종 모양이 없어 머리 줄 '내 알림' 종(draft/bell)과 같은 그림(DS 미사용 표시 대상 그대로) */
    /* v104(12/10) 댓글 0c44855a '포털 버튼 가이드에 맞는거지?': 가이드 — Small(28)은 테이블 · 필터 · Toolbar용, 하단에 버튼 셋 이상 금지, 다른 화면으로 이동만 하면 텍스트 링크
       → 세 단추를 DS Button Text(base · Fixed 20)로. 아이콘(v74 요청) · 왼쪽 정렬(v74 메모 d4b3ac68)은 그대로, 같은 타입 간격 8은 ds/sian78-layout.css v104 */
    const LEAD = { '마이페이지': 'line/user', '이용가이드': 'line/question' };
    const bell = () => { const s0 = document.querySelector('header.top .td-b svg[data-pi="draft/bell"]'); if (!s0) return ''; const c = s0.cloneNode(true); c.setAttribute('width', '100%'); c.setAttribute('height', '100%'); return '<span class="ds-button__iconslot"><span aria-hidden="true">' + c.outerHTML + '</span></span>'; };
    f.innerHTML = bs.map(b => { const t = b.textContent.trim(); let h = DSM.button({ type: 'text', app: 'base', label: DSM.esc(t), lead: LEAD[t], attrs: 'data-acc64-go="' + DSM.esc(b.dataset.acc64Go) + '"' }); if (t === '알림') h = h.replace('<span><span class="ds-button__label">', bell() + '<span><span class="ds-button__label">'); /* v104: Text 단추는 라벨이 span 한 겹 안(React Button text) — 아이콘 칸은 그 앞 */ return h; }).join('');
    cs.appendChild(f);
  }
  new MutationObserver(accFoot).observe(document.body, { childList: true, subtree: true });
  accFoot();
})();

/* v70(12/10) 댓글 fd896c63 'GNB 구조가 너무 분리된 듯 · 코드 구조 다시 싸서 패딩값을 함께 줄 수 있게':
   전에는 흰 알약 하나를 따로 떨어진 요소 두 개(로고 반쪽 + 메뉴 반쪽 / 산출물 반쪽 + 아이콘 · 계정 반쪽)가 각자 바탕 · 반쪽 모서리 · 따로 여백 · 음수 바깥 여백으로 이어 붙여 만들었음
   → 묶음마다 감싸는 틀 하나(div.mk-gp)로 모음. 바탕 · 모서리 · 안쪽 여백은 틀이 한 번에 가짐(ds/sian78-layout.css v70)
   - 왼쪽 틀(.mk-gp-l): 로고(.mk-gl) · 스튜디오 전환 칸(.mk-sw) · 구분선 · 메뉴(nav.mk-gnb)
   - 오른쪽 틀(.mk-gp-r): 산출물(.seg) · 구분선 · 도구 아이콘 · 계정(.top-r)
   요소는 그대로 옮기기만 함(같은 요소 · 같은 이벤트). 본체가 나중에 '.top .top-r' 안에 붙이는 단추도 그대로 들어감 */
(() => {
  const top = document.querySelector('#main > header.top'); if (!top) return;
  const dv = () => { const s = document.createElement('span'); s.className = 'mk-gp-dv'; s.setAttribute('aria-hidden', 'true'); return s; };
  function wrap() {
    const q = s => top.querySelector(':scope > ' + s);
    const gl = q('.mk-gl'), sw = q('.mk-sw'), nav = q('nav.mk-gnb'), seg = q('.seg'), tr = q('.top-r');
    if (gl && nav) {
      let L = q('.mk-gp-l');
      if (!L) { L = document.createElement('div'); L.className = 'mk-gp mk-gp-l'; gl.before(L); }
      L.append(gl); if (sw) L.append(sw); L.append(dv(), nav);
    }
    if (seg && tr) {
      let R = q('.mk-gp-r');
      if (!R) { R = document.createElement('div'); R.className = 'mk-gp mk-gp-r'; seg.before(R); }
      R.append(seg, dv(), tr);
    }
  }
  wrap();
  new MutationObserver(wrap).observe(top, { childList: true });
})();

/* v71(12/10) 댓글 d1228657 '클릭시 펼쳐지면서 면으로 하는 형태': 업무 목록에서 업무 영역 이름(.mk-arn)을 누르면
   본체 동작(업무 영역 화면 열기)은 그대로 두고, 그 영역이 접혀 있으면 펼침(본체 접기 단추 .mk-tw를 눌러서 · 본체가 접힘 상태를 기억).
   이미 펼친 영역은 접지 않음(이름은 열기, 접기는 ∨). SB 0 영역은 펼칠 것이 없어 그대로. 면은 ds/sian78-layout.css v71 */
(() => {
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('#mk-sb-tree .mk-arn'); if (!a) return;
    const code = a.dataset.mkArea, box = a.closest('.mk-tt') || document;
    setTimeout(() => {
      const b = [...box.querySelectorAll('#mk-sb-tree .mk-arn')].find(x => x.dataset.mkArea === code);
      const li = b && b.closest('li.wk-g'); if (!li || !li.classList.contains('fold') || li.classList.contains('is-empty')) return;
      const t = li.querySelector('.mk-tw'); if (t) t.click();
    }, 0);
  });
})();

/* v72 (12/10) 채팅 캡처 '진행 상태 페이지는 전부 단계 상세처럼': 화면 목록 확인(#mk-sl21, 2단계 확정 대기 동안 가운데 화면)을 단계 상세(#stpanel)와 같은 틀로
   - 맨 위: 제목 'N단계 업무 화면 편성' · 부제 'N / 8 단계 · 상태'(단계 상세와 같은 이름표) · 닫기(767 이하 겹침 창에서만 — 넓은 화면은 원래도 닫지 않음)
   - 그 아래 단계 탭(단계 상세와 같은 DS Tabs underline). 지금 단계 = 2단계 선택, 다른 탭은 그 단계 상세를 엶
   - 본문은 기획 그대로(화면 목록 확인 · 확정 대기 · 설명 · AI 판단 내역 보기 · 표 · 규칙 점검 · 다시 설계 요청 · 화면 목록 확정)
   - 2단계 확정 대기 동안 2단계 화면 = 화면 목록 확인: 단계 상세가 2단계로 열리면 닫고 화면 목록 확인을 보임(767 이하는 겹침 창으로 엶).
     다른 단계 상세가 열려 있는 동안 화면 목록 확인은 숨김(CSS) — 전에는 단계 상세가 화면 목록 확인 밑에 깔려 보이지 않았음 */
(() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LBL = { wait: '대기', run: '진행 중', hold: '확인 대기', done: '완료', ng: '미달', skip: '해당 없음' };
  const SL_STEP = 's2';
  const mob = () => window.matchMedia('(max-width: 767px)').matches;
  const steps = () => [...document.querySelectorAll('#s6-pg .s6-st[data-s6-step]')];
  const nameOf = x => (x.getAttribute('title') || '').split(' · ')[0] || x.textContent.trim();
  const tabsHTML = (st, cur) => st.map((x, i) => { const on = i === cur;
    return `<button type="button" role="tab" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-act="step" data-id="${esc(x.dataset.s6Step)}"${on ? ' data-part="indicator"' : ''}${i === st.length - 1 ? ' data-last="true"' : ''}><span data-part="label">${esc(nameOf(x))}</span><span aria-hidden="true" data-part="focusRing"></span></button>`; }).join('');
  /* 2단계 확정 대기인지: 넓은 화면은 화면 목록 확인이 열려 있음, 767 이하는 결과 카드에 '화면 목록 확인 열기'가 있음 */
  const pending = () => { const l = document.getElementById('mk-sl21'); return !!(l && l.querySelector(':scope > .mk-sl21-hd') && (!l.hidden || document.querySelector('#thread .mk-sl21-go[data-act="mk-sl21"]'))); };
  function slTop() {
    const l = document.getElementById('mk-sl21'); if (!l) return;
    let top = l.querySelector(':scope > .mk-slx-top');
    const st = steps(), k = st.findIndex(x => x.dataset.s6Step === SL_STEP);
    if (!l.querySelector(':scope > .mk-sl21-hd') || k < 0) { if (top) top.remove(); return; }
    const li = st[k].closest('li'), s = li ? li.dataset.s : '';
    const title = `${k + 1}단계 ${nameOf(st[k])}`, sub = `${k + 1} / ${st.length} 단계${LBL[s] ? ' · ' + LBL[s] : ''}`;
    const sig = st.map(x => x.dataset.s6Step + ':' + nameOf(x)).join(',') + '|' + title + '|' + sub;
    if (!top) { top = document.createElement('div'); top.className = 'mk-slx-top'; }
    if (l.firstElementChild !== top) l.insertBefore(top, l.firstChild);
    if (top.dataset.sig !== sig) {
      top.dataset.sig = sig;
      const xb = document.querySelector('#stpanel > header.vw-top [data-act="step-close"]');
      const x = xb ? xb.cloneNode(true) : null;
      if (x) { x.removeAttribute('data-act'); x.removeAttribute('aria-describedby'); x.removeAttribute('title'); x.setAttribute('aria-label', '화면 목록 확인 닫기'); x.classList.add('mk-slx-x'); }
      top.innerHTML = `<header class="vw-top mk-slx-hd"><div class="vw-t"><b class="mk-slx-t">${esc(title)}</b><span class="mk-slx-s">${esc(sub)}</span></div></header>` +
        `<div class="mk-stp-tabs ds-tabs__root ds-tabs--underline ds-tabs--medium" role="tablist" aria-label="단계">${tabsHTML(st, k)}</div>`;
      if (x) top.firstElementChild.appendChild(x);
      const tl = top.querySelector('.mk-stp-tabs'), a = tl.querySelector('[aria-selected="true"]');
      if (a) tl.scrollLeft = Math.max(0, a.offsetLeft - (tl.clientWidth - a.offsetWidth) / 2);
    }
    /* 맨 위 묶음이 붙어 있는 동안 초점 받은 칸이 그 밑으로 숨지 않게 */
    const h = top.offsetHeight; if (h && l.style.scrollPaddingTop !== h + 'px') l.style.scrollPaddingTop = h + 'px';
  }
  /* 단계 상세가 2단계로 열렸고 화면 목록 확인 중이면 → 화면 목록 확인으로 */
  function stpRoute() {
    const sp = document.getElementById('stpanel'); if (!sp || sp.hidden) return;
    const m = /^(\d+)\s*\/\s*\d+/.exec(((document.getElementById('sp-sub') || {}).textContent || '').trim()); if (!m) return;
    const k = steps().findIndex(x => x.dataset.s6Step === SL_STEP); if (k < 0 || +m[1] - 1 !== k || !pending()) return;
    const inSp = sp.contains(document.activeElement);
    const c = sp.querySelector(':scope > header.vw-top [data-act="step-close"]'); if (!c) return;
    c.click();
    if (mob() && window.mkSl21) window.mkSl21.open();
    if (inSp) setTimeout(() => { const a = document.querySelector('#mk-sl21 > .mk-slx-top .mk-stp-tabs [aria-selected="true"]'); if (a && a.getClientRects().length) a.focus({ preventScroll: true }); }, 0);
  }
  document.addEventListener('click', e => {
    const x = e.target.closest && e.target.closest('#mk-sl21 > .mk-slx-top .mk-slx-x'); if (!x) return;
    const c = document.querySelector('#mk-sl21 [data-sl="close"]'); if (c) c.click();
  });
  let q = 0;
  function run() { q = 0; slTop(); stpRoute(); }
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'title', 'data-s'] });
  run();
})();

/* v81(12/10) 채팅(#124) '확대축소 및 옆에 있는 거 기능 정리별로 해서 피그마처럼 플로팅으로' — SB 화면 도구를 아래 가운데 떠 있는 도구 막대(DS Toolbar 모양)로.
   묶음(기능별): 보기(축소 · 100% · 확대 · 화면 맞춤) | 편집(실행 취소 · 다시 실행) | 구조 · 비교(조립 구조 · SB 버전 비교 · SB 캔버스)
               | 패널(디스크립션 · 확인 필요 · 편집 방법 · 입력 자료) | 내보내기 · 보기 설정(⚙ 배지 · 패턴 · 간격 4개)
   머리 줄에는 공개/비공개 · 전체화면 · 닫기만 남음. 화면별 / 전체 화면 캔버스 탭은 그 자리 그대로.
   방법: 단추를 새로 만들지 않고 원래 단추(같은 DOM 자리 · 같은 동작 · 같은 상태 · 같은 키보드 순서)를 막대 안 칸 위에 화면 위치만 고정(position: fixed).
   막대(#mk-ftb)는 칸만 가진 그림(aria-hidden). 막대가 SB 화면 폭에 다 들어가지 않으면(좁은 화면) 원래 도구 줄 그대로.
   아래쪽에 붙은 단추라 '확인 필요' · '편집 방법' · '내보내기' 창과 ⚙ 메뉴는 막대 위로 엶 */
/* v82(12/10) 채팅 2건 + 댓글 ac14bcfa — 도구 막대 다시 정리
   · 'SB 캔버스 막대(검은 막대)랑 다른데 맞춰줘 — 색은 지금(흰 막대)이 낫고, 아이콘 · 맞춤 글자 · 왼쪽으로 옮긴 건 좋아':
     단추는 테두리 없는 아이콘(DS iconPlain small 28 · 누름 상태 = 토글 회색 바탕), 화면 맞춤은 아이콘 대신 '맞춤' 글자,
     도구는 왼쪽 · 확대 · 축소 묶음은 오른쪽 끝(SB 캔버스 막대와 같은 차례). SB 캔버스 막대도 같은 흰 막대로(ds/sian78-layout.css)
   · '보기 설정(⚙ 메뉴 4개)은 밖에 나와야 하고, 입력 자료 · 내보내기는 여기 없어도 돼 — 이 막대는 화면을 고치거나 보이는 기능':
     ⚙ 메뉴의 배지 숨기기 · 배지 연결영역 · 패턴/컴포넌트 보기 · 패턴 간격보기를 막대에 바로 토글 단추로(누르면 원래 메뉴 항목을 대신 누름 — 같은 동작 · 같은 저장).
     막대가 있는 동안 ⚙ 단추는 숨김(막대가 없는 좁은 화면 · 캔버스 탭에서는 그대로). 입력 자료 · 내보내기는 머리 줄 오른쪽(공개 자물쇠 앞)으로
   · 댓글 ac14bcfa: 조립 구조 단추 삭제
   묶음: 편집(실행 취소 · 다시 실행) | 보기(4) | 패널(디스크립션 · 확인 필요 · 편집 방법) | 비교 · 캔버스(SB 버전 비교 · SB 캔버스) | 확대 · 축소(− 100% + 맞춤) */
/* v84(12/10) 채팅 '이건(머리 줄 입력 자료 · 내보내기 · 공개 자물쇠 · 확대) 하단 아이콘 단추와 동일하게 — 여기(머리)는 X만 남기기' · '여기 아이콘 레벨 맞춰요':
   · 입력 자료 · 내보내기 · 공개/비공개 · SB 화면 확대를 막대의 새 묶음(자료 · 공개 · 확대, 비교 · 캔버스와 확대 · 축소 사이)으로 — 같은 테두리 없는 아이콘 28 · 아이콘 14.
     머리 줄에는 닫기(X)만 남음. 막대가 SB 화면 폭에 다 안 들어가면 이 묶음만 머리 줄(X 앞)로 돌려놓고, 그래도 안 들어가면 원래 도구 줄 그대로.
   · 옆 여유를 막대 아래 띄움(16) → 묶음 안 간격(toolbar-group-space-gap 8)으로 — 1280 화면(업무 목록 350)에서도 한 줄 막대에 들어가게
   · 내보내기 메뉴는 원래 단추 아래로 열림 → 막대에 있을 때는 막대 위로 엶
   · 실행 취소 · 다시 실행 아이콘(draft)이 다른 아이콘보다 작게 그려져 있던 것(10.8 × 9.5 → 12.75 × 12)은 ds/sian7.py가 아이콘 글을 바꿈 */
/* v85(12/10) 댓글 1e0e01c6 '화면별에 동일하게 사용하고 있으니깐 같은 느낌으로' — 전체 화면 캔버스 탭도 같은 떠 있는 도구 막대.
   · 캔버스 탭 위쪽 도구 줄(보기 방식 화면 미러 · 도형 | 연결선 표시 | − 89% + 맞춤)과 머리 줄 아이콘을 화면별과 같은 막대로. 머리 줄은 닫기(X)만
   · 묶음: 편집 | 보기(⚙ 4개) | 보기 방식 · 연결선(새 묶음 cv) | 비교 · 캔버스 | 공개 · 확대 | 확대 · 축소
   · 화면 미러 · 도형 = 글자 토글 두 개(켜진 쪽 토글 회색 바탕) · 연결선 표시 = 링크 아이콘 토글(포털 line/link를 CSS로 그림 — label 안에 요소를 더하면 DS 체크박스 변환이 다시 감싸 서로 되풀이함. 원래 체크박스가 그대로 동작 · 이름 · 상태)
   · 왼쪽 아래 미니맵이 막대와 겹치면 막대 위로 올림. 막대가 캔버스 폭에 안 들어가면 화면별과 같은 차례로 물러남(자료 · 공개 · 확대 → 머리 줄 → 원래 줄) */
/* v87(12/10) 댓글 ee8ffe0b '여기에 맞지않는거면 없어야할것같아' + 채팅 '화면캔버스와 상관없는 아이콘은 탭 옆에 아이콘버튼으로 — 디자인만 같고 기능은 각각 화면에 대한 기능':
   · 캔버스 탭 막대 = 캔버스 기능만(보기 방식 · 연결선 | 확대 · 축소)
   · 편집 · 보기(4) · 비교 · 캔버스 · 공개 · 확대는 탭 줄 오른쪽 끝(.mk-cv-bar 안 .mk-ftb-tb 칸)에 머리 줄과 같은 라인 아이콘으로 고정. 탭 줄에 다 안 들어가면 원래 줄로 물러남
   · 화면별 탭은 그대로 */
/* v91(12/10) 채팅 '화면별 · 화면 캔버스가 같은 포맷에서 안에 들어가는 게 다른 거야. 필요 없으면 미노출 — 탭별로 각자 그리면 공통이 아니잖아':
   · 탭 줄 오른쪽 끝 아이콘 줄(.mk-ftb-tb)을 화면별 탭에도(.mk-sx-bar 안) — 두 탭 공통 = 실행 취소 · 다시 실행 · SB 버전 비교 · SB 캔버스 · 공개 · SB 화면 확대(같은 자리)
     화면별에만 있는 입력 자료 · 내보내기는 그 앞(왼쪽)에 붙고 캔버스에서는 미노출. 떠 있는 막대 = 그 탭 안 기능만(화면별: 보기 4 · 패널 · 확대 · 축소 / 캔버스: 보기 방식 · 연결선 · 확대 · 축소)
   · 탭 줄 아이콘 모양은 CSS(포털 Button type icon · base · medium) */
(() => {
  const H = '#viewer > header.vw-top .vw-act > ', B = '#vw-b > .mk-sx-bar > ', C = '#vw-b #mk-cv > .mk-cv-bar > .mk-cv-tools > ';
  const ITEMS = [
    ['edit', H + '[data-act="ud-undo"]'], ['edit', H + '[data-act="ud-redo"]'],
    ['view', '#viewer > .mk-ftb-vw'],
    ['cv', C + '.mk-cv-seg[aria-label="보기 방식"]'], ['cv', C + '.mk-cv-ck'],
    ['panel', B + '.dsc-tg'], ['panel', B + '.s5-qb[data-s5="q"]'], ['panel', B + '.s5-qb[data-s5="h"]'],
    ['struct', H + '[data-act="df-open"]'], ['struct', H + '[data-act="cv-open"]'],
    ['doc', B + '.mk-sx-tg[data-sx="inp"]'], ['doc', B + '.s5-outb'], ['doc', H + '.mk-lock'], ['doc', H + '#vw-max'],
    ['zoom', B + '.mk-sx-zm'], ['zoom', C + '.mk-cv-zm'],
  ];
  const GL = { edit: '편집', view: '보기', cv: '보기 방식 · 연결선', panel: '패널', struct: '비교 · 캔버스', doc: '자료 · 공개 · 확대', zoom: '확대 · 축소' };
  const PROPS = ['position', 'left', 'top', 'right', 'bottom', 'margin', 'z-index', 'width', 'height'];
  const FR = '<span aria-hidden="true" data-part="focusRing" class="ds-button__focusring"></span>';
  const mini = () => document.getElementById('mk-cv-mini');
  /* v91: 탭 줄 아이콘 단추 한 칸(포털 Button icon medium = --button-icon-only-medium-size) */
  const tbW = () => { const r = getComputedStyle(document.documentElement), v = r.getPropertyValue('--button-icon-only-medium-size').trim(), n = parseFloat(v) || 0;
    return /rem$/.test(v) ? n * parseFloat(r.fontSize) : n; };
  let pinned = new Set(), q = 0, noFit = '', memo = null, pairs = [], wd = '';
  const vis = e => e && e.isConnected && !e.hidden && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none';
  function unpin(e) { PROPS.forEach(k => e.style.removeProperty(k)); e.classList.remove('mk-ftb-pin', 'mk-ftb-hpin'); }
  function setI(e, k, v) { if (e.style.getPropertyValue(k) !== v || e.style.getPropertyPriority(k) !== 'important') e.style.setProperty(k, v, 'important'); }
  function pin(e, r, cls) {
    setI(e, 'position', 'fixed'); setI(e, 'left', Math.round(r.left) + 'px'); setI(e, 'top', Math.round(r.top) + 'px');
    setI(e, 'right', 'auto'); setI(e, 'bottom', 'auto'); setI(e, 'margin', '0'); setI(e, 'z-index', cls === 'mk-ftb-hpin' ? '897' : '898');  /* v103 채팅 '디스크립션은 이것보단 상위': 945 · 946 → 897 · 898 — 띄운 창(디스크립션 · 입력 자료 · 편집 방법, 901부터) 아래 */
    if (!e.classList.contains(cls)) e.classList.add(cls);
    /* v84: 막대 ↔ 머리 줄을 오가는 단추(자료 · 공개 · 확대)는 다른 쪽 표시를 지움 */
    const o = cls === 'mk-ftb-pin' ? 'mk-ftb-hpin' : 'mk-ftb-pin'; if (e.classList.contains(o)) e.classList.remove(o);
  }
  function off(v, bar) {
    memo = null; pairs = [];
    pinned.forEach(unpin); pinned = new Set();
    if (bar && !bar.hidden) bar.hidden = true;
    const hd = v && v.querySelector(':scope > header.vw-top .vw-act > .mk-ftb-hd'); if (hd) hd.remove();
    if (v) v.querySelectorAll('#mk-cv > .mk-cv-bar > .mk-ftb-tb, #vw-b > .mk-sx-bar > .mk-ftb-tb').forEach(t => t.remove());
    if (v && v.classList.contains('mk-ftb-on')) v.classList.remove('mk-ftb-on');
    const mm = mini(); if (mm && mm.style.getPropertyValue('bottom')) mm.style.removeProperty('bottom');
    const vf = v && v.querySelector(':scope > .sb-vfab'); if (vf && vf.style.getPropertyValue('bottom')) vf.style.removeProperty('bottom'); /* v92: ✦ 올림 되돌림 */
  }
  function make(v) {
    const bar = document.createElement('div'); bar.id = 'mk-ftb'; bar.setAttribute('aria-hidden', 'true'); bar.hidden = true;
    bar.innerHTML = Object.keys(GL).map(g => '<div class="mk-ftb-g" data-g="' + g + '" title="' + GL[g] + '"></div>').join('');
    v.appendChild(bar); return bar;
  }
  /* 보기 4개: ⚙ 메뉴(#sb-vmenu) 항목을 본뜬 토글 단추 묶음. 상태는 메뉴 항목 aria-checked를 그대로 따름 */
  function vwBox(v) {
    const menu = document.getElementById('sb-vmenu');
    let w = v.querySelector(':scope > .mk-ftb-vw');
    if (!menu) { if (w) w.remove(); return; }
    if (!w) {
      w = document.createElement('div'); w.className = 'mk-ftb-vw'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'SB 화면 보기 설정');
      menu.querySelectorAll('[data-sbv]').forEach(it => {
        const k = it.dataset.sbv, t = ((it.querySelector('.sb-context-menu__t') || it).textContent || '').trim(), sv = it.querySelector('svg');
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ds-button__root ds-button--icon-plain ds-button--small mk-ftb-vb';
        b.dataset.ftbv = k; b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', 'false');
        const sp = document.createElement('span'); sp.setAttribute('aria-hidden', 'true'); if (sv) sp.appendChild(sv.cloneNode(true)); b.appendChild(sp);
        b.insertAdjacentHTML('beforeend', FR);
        b.addEventListener('click', () => { const x = document.querySelector('#sb-vmenu [data-sbv="' + k + '"]'); if (x) x.click(); later(); });
        w.appendChild(b);
      });
      v.appendChild(w);
    }
    w.querySelectorAll('[data-ftbv]').forEach(b => {
      const x = menu.querySelector('[data-sbv="' + b.dataset.ftbv + '"]'), on = x && x.getAttribute('aria-checked') === 'true' ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
    });
  }
  /* v90 댓글 9171ed69('화면 탭 누를 때 자꾸 뻑나'): 단추 크기를 하나씩 읽고 칸 크기를 쓰면 단추마다 레이아웃을 다시 계산함 → lay()에서 한꺼번에 읽어 둔 크기(SZ) 사용 */
  let SZ = null;
  function slotsFor(gEl, its, out) {
    if (gEl.hidden !== !its.length) gEl.hidden = !its.length;
    while (gEl.children.length < its.length) { const s = document.createElement('span'); s.className = 'mk-ftb-s'; gEl.appendChild(s); }
    while (gEl.children.length > its.length) gEl.lastElementChild.remove();
    const z = its.map(e => (SZ && SZ.get(e)) || [e.offsetWidth, e.offsetHeight]);
    its.forEach((e, i) => { const s = gEl.children[i], w = z[i][0] + 'px', h = z[i][1] + 'px'; if (s.style.width !== w) s.style.width = w; if (s.style.height !== h) s.style.height = h; out.push([e, s]); });
  }
  function lay() {
    q = 0;
    const v = document.getElementById('viewer'), vb = document.getElementById('vw-b');
    let bar = v && v.querySelector(':scope > #mk-ftb');
    /* 화면별 탭(.mk-sx-bar) 또는 전체 화면 캔버스 탭(#mk-cv 위쪽 도구 줄)일 때만 */
    const sx = vb && vb.classList.contains('mk-sx') && vb.querySelector(':scope > .mk-sx-bar'), cvb = vb && !sx && vb.querySelector('#mk-cv > .mk-cv-bar');
    /* v93 댓글 ae54f420 '되돌리기는 아래 화면 편집 기능 패널에' · f393519e '전체 화면 캔버스에서는 필요 없어': 실행 취소 · 다시 실행은 화면별 떠 있는 막대(편집 묶음)에만.
       캔버스 탭에는 되돌릴 편집(UI 교체 · 문구 · 이동)이 없어 숨김(CSS .mk-ftb-cvx) — 숨기면 vis()가 거짓이라 막대 · 탭 줄 어디에도 안 붙음 */
    if (v) ITEMS.forEach(([g, s]) => { if (g !== 'edit') return; const e = v.querySelector(s); if (e && e.classList.contains('mk-ftb-cvx') !== !!cvb) e.classList.toggle('mk-ftb-cvx', !!cvb); });
    if (!v || !vis(v) || !v.getClientRects().length || !vb || !(sx || vis(cvb))) return off(v, bar);
    /* v87: 안 들어가서 원래 줄로 물러난 뒤에는 폭이 그대로면 다시 재지 않음 — 재려고 막대 · mk-ftb-on을 켰다 끄는 것이 바뀜 감시를 다시 불러
       디스크립션을 연 캔버스처럼 계속 안 들어가는 동안 끝없이 되풀이했음(2초에 바뀜 400번) */
    const L0 = vb.querySelector(':scope > .vw-l'), key = [sx ? 'sx' : 'cv', vb.clientWidth, L0 ? L0.clientWidth : 0, cvb ? cvb.clientWidth : 0, innerWidth].join('|');
    /* v101 채팅 '좁은 화면이라고 전 화면으로 돌아가면 안 될 것 같아': 폭이 모자라도 원래(예전) 도구 줄 · 화면 칩 줄로 물러나지 않음 → noFit로 물러나는 길 없앰(아래 ①②③) */
    noFit = '';
    if (!bar) bar = make(v);
    if (bar.dataset.mode !== (sx ? 'sx' : 'cv')) bar.dataset.mode = sx ? 'sx' : 'cv';
    if (!v.classList.contains('mk-ftb-on')) v.classList.add('mk-ftb-on'); /* 단추 모양(CSS)이 바뀐 뒤에 잼 */
    vwBox(v);
    /* v87 댓글 ee8ffe0b '여기에 맞지 않는 거면 없어야 할 것 같아'(갈라진 세션 게시본 1796878103-6955에서 옮김): 보기 설정 4개(배지 숨기기 · 배지 연결영역 · 패턴/컴포넌트 보기 · 패턴 간격보기)는
       화면별 SB 화면에만 먹고 전체 화면 캔버스에서는 눌러도 바뀌는 게 없음 → 캔버스 탭에서는 막대에서 뺌(화면별로 돌아오면 다시 보임) */
    const vwg = v.querySelector(':scope > .mk-ftb-vw'); if (vwg && vwg.hidden !== !!cvb) vwg.hidden = !!cvb;
    const found = ITEMS.map(([g, s]) => [g, v.querySelector(s)]).filter(([, e]) => vis(e));
    SZ = new Map(found.map(([, e]) => [e, [e.offsetWidth, e.offsetHeight]]));
    /* v87: 캔버스 탭에서 탭 줄로 보낼 묶음(보기 설정은 위에서 숨김) → v91: 화면별 탭도 같은 묶음을 탭 줄로(두 탭 공통).
       화면별에만 있는 단추(입력 자료 · 내보내기 — 원래 .mk-sx-bar 안)는 앞에 둬서 공통 아이콘이 두 탭에서 같은 자리(오른쪽 끝 기준)에 오게 */
    /* v93: 실행 취소 · 다시 실행(edit)은 탭 줄에서 빼고 화면별 떠 있는 막대 맨 앞으로 — 탭 줄 공통 = SB 버전 비교 · SB 캔버스 · 공개 · SB 화면 확대 */
    const TBG = ['struct', 'doc'];
    const tb0 = found.filter(([g]) => TBG.includes(g)).map(([, e]) => e);
    let tbIt = sx ? tb0.filter(e => e.parentNode === sx).concat(tb0.filter(e => e.parentNode !== sx)) : tb0;
    const docs = [];
    const host = sx || cvb, fset = new Set(found.map(([, e]) => e));
    /* 옆 여유: 막대 양 끝과 SB 화면 끝 사이 최소 = 묶음 안 간격(toolbar-group-space-gap) */
    const g0 = bar.querySelector(':scope > .mk-ftb-g'), m = (g0 && parseFloat(getComputedStyle(g0).columnGap)) || 0;
    /* v87 캔버스 탭: 탭 줄 오른쪽 끝 아이콘 줄. 넣기 전에 폭을 재서(넣었다 빼면 바뀜 감시가 되풀이) 안 들어가면 원래 줄로
       v91: 화면별 탭(.mk-sx-bar)도 같은 칸. 폭은 탭 줄에 남는 것(탭 · 막대로 가지 않은 것)만 셈 — 막대로 가는 단추는 고정 전에도 빼고 잼.
       아이콘 단추 폭은 탭 줄 모양(medium 36)으로 잼 — 아직 막대 모양(28)이면 36으로 셈.
       좁은 폭(1024 창 등)에서 8개가 안 들어가면 화면별에만 있는 것(입력 자료 · 내보내기)만 떠 있는 막대(자료 묶음)로 보내 공통 6개는 탭 줄에 그대로. 그래도 안 되면 원래 줄 */
    let tb = host && host.querySelector(':scope > .mk-ftb-tb');
    const fitsTb = list => {
      const one = e => e.classList.contains('mk-ftb-hpin') ? e.offsetWidth : Math.max(e.offsetWidth, tbW());
      const need = list.reduce((t, e) => t + one(e), 0) + m * (list.length - 1);
      const cs = getComputedStyle(host), other = [...host.children].filter(c => c !== tb && !fset.has(c) && vis(c) && !(parseFloat(getComputedStyle(c).flexGrow) > 0)).reduce((t, c) => t + c.offsetWidth, 0); /* 늘어나는 빈칸(.mk-sx-sp)은 안 셈 */
      return need + other + m <= host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    };
    /* v101 ①: 탭 줄에 공통 아이콘도 안 들어가면(아주 좁은 폭) 원래 줄로 물러나지 않고 탭 줄 아이콘 전부를 머리 줄(닫기 앞)로 */
    let hdTb = [];
    if (host && tbIt.length && !fitsTb(tbIt)) {
      const rest = sx ? tbIt.filter(e => e.parentNode !== sx) : tbIt;
      if (rest.length && rest.length < tbIt.length && fitsTb(rest)) tbIt = rest; else { hdTb = tbIt.slice(); tbIt = []; }
    }
    const inTb = new Set(tbIt), hdS = new Set(hdTb);
    const slots = [];
    /* 막대 묶음 = 탭 줄로 가지 않은 것 전부(화면별 좁은 폭이면 입력 자료 · 내보내기가 자료 묶음으로) */
    const fill = (skip = new Set()) => { slots.length = 0; bar.querySelectorAll(':scope > .mk-ftb-g').forEach(gEl => slotsFor(gEl, found.filter(([g, e]) => g === gEl.dataset.g && !inTb.has(e) && !hdS.has(e) && !skip.has(e)).map(([, e]) => e), slots)); };
    /* v101 ③: 막대를 두 줄로 접었던 것을 풀고 한 줄 폭(원래 폭)으로 잼 — style은 바뀜 감시 대상이 아니라 되풀이 없음 */
    const WR = ['flex-wrap', 'width', 'justify-content', 'row-gap'];
    /* 가운데: SB 화면 캔버스(.vw-l, 디스크립션을 오른쪽에 고정하면 그만큼 좁아짐) 가운데 */
    /* v102: 전체 화면 캔버스에서 화면 정보 칸(.mk-cvr)이 캔버스 위에 겹쳐 놓이므로(8332122a) 막대는 캔버스 판(.mk-cv-stage, 정보 칸 몫만큼 오른쪽 여백) 가운데 */
    const Ls = vb.querySelector(':scope > .mk-cvl .mk-cv-stage'), L = Ls && Ls.getClientRects().length ? Ls : vb.querySelector(':scope > .vw-l'), Lon = !!(L && L.getClientRects().length), vr = v.getBoundingClientRect();
    if (Ls && Lon) { const t = Math.round(Ls.getBoundingClientRect().top - vb.getBoundingClientRect().top) + 'px'; if (vb.style.getPropertyValue('--mk-cvr-top') !== t) vb.style.setProperty('--mk-cvr-top', t); } /* 화면 정보 칸 위쪽 끝 = 캔버스 판 위쪽 끝 */
    /* v93: 회색 칸이 따로 없는 좁은 화면별(.vw-l = contents)은 SB 화면 안쪽 글자 폭(좌우 여백 24 뺌)에 맞춰 잼 — 판 전체 폭으로 재면 막대가 SB 화면 내용 밖(여백)까지 삐져나왔음 */
    let lr = (Lon ? L : vb).getBoundingClientRect(), lw = Lon ? L.clientWidth : vb.clientWidth;
    if (!Lon) { const cs = getComputedStyle(vb), pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0; lr = { left: lr.left + pl, right: lr.right - pr, top: lr.top, bottom: lr.bottom, width: lr.width - pl - pr }; lw -= pl + pr; }
    /* v93: 들어가는지는 레이아웃 폭(lw, clientWidth)으로 잼 — SB 화면 판이 열릴 때 크기 애니메이션(88% → 100%) 중에 화면상 폭(getBoundingClientRect)으로 재면
       막대(offsetWidth, 애니메이션 전 크기)와 단위가 달라 '안 들어감'으로 물러났고, noFit 열쇠(clientWidth)는 애니메이션 뒤에도 같아 다시 재지 않았음 */
    /* 막대도 넘치면 탭 줄에 못 들어간 자료 단추(입력 자료 · 내보내기)는 머리 줄 닫기 앞으로(v84와 같은 물러남) */
    let extra = [], inBar = true, fits = false, wide = false;
    /* v101: 같은 폭 · 같은 단추면 지난 결정을 그대로 씀(넣었다 빼며 재는 일 없음) — 머리 줄로 보낸 자료 단추를 잴 때마다 막대 칸을 넣었다 빼서
       바뀜 감시가 lay()를 다시 부르고, 다른 감시(DS 변환 등)도 따라 움직여 끝없이 되풀이했음(2초에 바뀜 1,000번 넘게) */
    const vf0 = v.querySelector(':scope > .sb-vfab'), fab0 = vf0 && vf0.querySelector(':scope > .sb-fab--ai');
    const fsig = key + '|' + ITEMS.map(([, s]) => vis(v.querySelector(s)) ? 1 : 0).join('') + '|' + (fab0 && vis(fab0) && fab0.getClientRects().length ? 1 : 0) + '|' + hdTb.length;
    const same = !!(memo && memo.k === fsig && memo.tb.every(e => e.isConnected));
    const tryTb = list => {
      inTb.clear(); list.forEach(e => inTb.add(e)); tbIt = list;
      fill(); if (bar.hidden) bar.hidden = false;
      extra = found.filter(([g, e]) => g === 'doc' && !inTb.has(e) && !hdS.has(e)).map(([, e]) => e); inBar = true;
      if (extra.length && bar.offsetWidth + m * 2 > lw) { inBar = false; fill(new Set(extra)); }
      return found.some(([g, e]) => g !== 'doc' && !inTb.has(e)) && bar.offsetWidth + m * 2 <= lw;
    };
    if (same) {
      inTb.clear(); memo.tb.forEach(e => inTb.add(e)); tbIt = memo.tb; inBar = memo.inBar; wide = memo.wide; fits = true;
      extra = found.filter(([g, e]) => g === 'doc' && !inTb.has(e) && !hdS.has(e)).map(([, e]) => e);
      fill(inBar ? undefined : new Set(extra)); if (bar.hidden) bar.hidden = false;
    } else {
    WR.forEach(k => { if (bar.style.getPropertyValue(k)) bar.style.removeProperty(k); });
    fits = tryTb(tbIt);
    /* v93: 막대(실행 취소 · 다시 실행 포함)가 SB 화면 폭에 안 들어가는 좁은 창(1024 등)에서는 실행 취소 · 다시 실행만 탭 줄 공통 아이콘 앞으로 물림
       (화면별에만 있는 입력 자료 · 내보내기 → 실행 취소 · 다시 실행 → 공통 4개). 그래도 안 되면 입력 자료 · 내보내기는 위와 같이 막대 · 머리 줄로 */
    if (!fits && sx && !hdTb.length) {
      const ed = found.filter(([g]) => g === 'edit').map(([, e]) => e), so = tb0.filter(e => e.parentNode === sx), cm = tb0.filter(e => e.parentNode !== sx);
      if (ed.length) for (const cand of [so.concat(ed, cm), ed.concat(cm)]) if (fitsTb(cand) && tryTb(cand)) { fits = true; break; }
    }
    /* v101 ②: SB 화면 칸(.vw-l, 디스크립션을 오른쪽에 붙이면 좁아짐)에 안 들어가면 SB 화면 판 전체 안쪽 폭 가운데에 둠
       ③: 그래도 안 들어가면 막대를 두 줄로 접음(묶음 단위 줄바꿈 · 가운데 맞춤). 어느 쪽이든 원래 도구 줄로는 물러나지 않음 */
    if (!fits) wide = true;
    }
    if (wide) {
      const cs = getComputedStyle(vb), pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, r = vb.getBoundingClientRect();
      lr = { left: r.left + pl, right: r.right - pr, top: r.top, bottom: r.bottom, width: r.width - pl - pr }; lw = vb.clientWidth - pl - pr;
      if (!same && bar.offsetWidth + m * 2 > lw) {
        setI(bar, 'flex-wrap', 'wrap'); setI(bar, 'justify-content', 'center'); setI(bar, 'row-gap', 'var(--toolbar-space-gap)');
        setI(bar, 'width', Math.max(0, Math.round(lw - m * 2)) + 'px');
      }
    }
    const cx = Math.round(lr.left - vr.left + lr.width / 2) + 'px'; if (bar.style.left !== cx) bar.style.left = cx;
    /* v85 캔버스 탭: 캔버스(#mk-cv-stage)가 SB 화면 아래 여백(24)보다 위에서 끝나므로 막대 아래를 캔버스 아래에서 16 위로(화면별은 CSS 그대로)
       v91: 화면별도 회색 칸(.vw-l)이 아래 24 안쪽에서 끝나는 같은 틀 → 두 탭 모두 회색 칸 아래에서 16 위 */
    const stg0 = cvb ? document.getElementById('mk-cv-stage') : (L0 && L0.getClientRects().length ? L0 : null);
    /* 회색 칸이 따로 없는 좁은 화면별(.vw-l = contents)은 SB 화면 안쪽 아래 끝(아래 여백 24 위)을 기준 */
    const gb = stg0 ? stg0.getBoundingClientRect().bottom : (sx ? vb.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(vb).paddingBottom) || 0) : 0);
    if (gb) setI(bar, 'bottom', 'calc(' + Math.max(0, Math.round(vr.bottom - gb)) + 'px + var(--space-16))');
    else if (bar.style.getPropertyValue('bottom')) bar.style.removeProperty('bottom');
    /* v92 댓글 a450af81 '겹쳐서': 막대 오른쪽 끝이 오른쪽 아래 ✦(에이전트, 대화를 닫았을 때)와 가로로 겹치면(좁은 폭 화면별)
       ① 막대를 왼쪽으로 비켜 세움(✦와 사이 16 · 왼쪽은 회색 칸 안쪽 16까지) ② 그래도 모자라면 입력 자료 · 내보내기를 머리 줄로 ③ 그래도 겹치면 ✦를 막대 위로(사이 8) */
    const vf = v.querySelector(':scope > .sb-vfab'), fab = vf && vf.querySelector(':scope > .sb-fab--ai');
    let lift = false;
    if (fab && vis(fab) && fab.getClientRects().length) {
      if (vf.style.getPropertyValue('bottom')) vf.style.removeProperty('bottom');
      const fr = fab.getBoundingClientRect(), g16 = m * 2, lo = lr.left - vr.left + g16, hi = fr.left - vr.left - g16;
      const hit = () => { const r = bar.getBoundingClientRect(); return r.right + g16 > fr.left && r.left < fr.right && r.bottom > fr.top && r.top < fr.bottom; };
      const fit = () => { const w = bar.offsetWidth, c = Math.min(parseFloat(cx), hi - w / 2); if (c - w / 2 < lo) return false; const s = Math.round(c) + 'px'; if (bar.style.left !== s) bar.style.left = s; return true; };
      if (hit() && !fit()) {
        if (inBar && extra.length) { inBar = false; fill(new Set(extra)); }
        if (!fit()) { if (bar.style.left !== cx) bar.style.left = cx; lift = true; }
      }
      if (lift) setI(vf, 'bottom', Math.round(vr.bottom - bar.getBoundingClientRect().top + m) + 'px');
    } else if (vf && vf.style.getPropertyValue('bottom')) vf.style.removeProperty('bottom');
    memo = { k: fsig, tb: tbIt.slice(), inBar, wide };
    if (host && tbIt.length) {
      if (!tb) { tb = document.createElement('span'); tb.className = 'mk-ftb-tb'; tb.setAttribute('aria-hidden', 'true'); host.appendChild(tb); }
      slotsFor(tb, tbIt, slots);
    } else if (tb) { tb.remove(); tb = null; }
    /* 막대에 다 들어가면 머리 줄은 닫기(X)만. 안 들어가면 자료 · 공개 · 확대 칸을 머리 줄 닫기 앞에 */
    const act = v.querySelector(':scope > header.vw-top .vw-act'), hs = (inBar ? [] : extra).concat(hdTb.filter(e => inBar || !extra.includes(e)));
    let hd = act && act.querySelector(':scope > .mk-ftb-hd');
    if (act && hs.length) {
      const ref = act.querySelector(':scope > [aria-label="닫기"]');
      if (!hd) { hd = document.createElement('span'); hd.className = 'mk-ftb-hd'; hd.setAttribute('aria-hidden', 'true'); }
      if (ref ? hd.nextElementSibling !== ref : hd.parentNode !== act) act.insertBefore(hd, ref || null);
      slotsFor(hd, hs, slots);
    } else if (hd) hd.remove();
    const now = new Set();
    /* v90: 칸 자리를 하나씩 읽고 붙이면 단추마다 레이아웃을 다시 계산함 → 한꺼번에 읽고 붙인 뒤, 처음 붙는 단추가 원래 줄에서 빠지며
       같은 줄(머리 줄 · 탭 줄)의 칸이 밀렸을 수 있으니 한 번 더 읽어 어긋난 것만 다시 붙임(붙은 단추는 fixed라 그 뒤로는 줄이 안 바뀜) */
    const cls = s => s.parentNode === hd || (tb && s.parentNode === tb) ? 'mk-ftb-hpin' : 'mk-ftb-pin';
    const R1 = slots.map(([, s]) => s.getBoundingClientRect());
    slots.forEach(([e, s], i) => { pin(e, R1[i], cls(s)); now.add(e); });
    const R2 = slots.map(([, s]) => s.getBoundingClientRect());
    slots.forEach(([e, s], i) => { if (Math.round(R2[i].left) !== Math.round(R1[i].left) || Math.round(R2[i].top) !== Math.round(R1[i].top)) pin(e, R2[i], cls(s)); });
    /* v116 채팅 캡처('에러 났네': 막대 알약은 비고 단추 글자는 알약 위 오른쪽에, 탭 줄 아이콘은 아래로 내려와 화면 정보 칸 머리와 겹침):
       칸 자리(화면상 좌표)를 그대로 left · top(px)에 쓰면 화면 배율(zoom 등)이 걸린 곳에서는 배율만큼 어긋남(1.16배: 칸 348 ↔ 단추 404)
       → 붙인 뒤 단추 실제 자리를 다시 재서 칸과 1px 넘게 다르면 그 차이를 배율(화면상 폭 ÷ 레이아웃 폭)로 나눠 옮김. 한꺼번에 읽고 씀 */
    const R3 = slots.map(([e, s]) => [s.getBoundingClientRect(), e.getBoundingClientRect(), e.offsetWidth]);
    slots.forEach(([e], i) => { const [t, a, w] = R3[i], dx = t.left - a.left, dy = t.top - a.top; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      const k = w && a.width ? a.width / w : 1; setI(e, 'left', Math.round((parseFloat(e.style.left) || 0) + dx / k) + 'px'); setI(e, 'top', Math.round((parseFloat(e.style.top) || 0) + dy / k) + 'px'); });
    pairs = slots.slice(); wd = '';
    SZ = null;
    pinned.forEach(e => { if (!now.has(e)) unpin(e); }); pinned = now;
    /* 막대 위로 여는 창: 확인 필요 · 편집 방법(.s5-pop) · 내보내기 메뉴(.s5-menu, 원래 단추 아래로 열림) */
    const br = bar.getBoundingClientRect(), bt = br.top;
    /* v85 캔버스 탭: 왼쪽 아래 미니맵이 막대와 가로로 겹치면 막대 위(사이 = 묶음 안 간격)로 올림 */
    const mm = cvb && mini(), stg = mm && document.getElementById('mk-cv-stage');
    if (mm && stg) {
      const r = mm.getBoundingClientRect(), up = r.right > br.left && r.left < br.right ? Math.round(stg.getBoundingClientRect().bottom - bt + m) + 'px' : '';
      if (up) setI(mm, 'bottom', up); else if (mm.style.getPropertyValue('bottom')) mm.style.removeProperty('bottom');
    }
    const om = document.querySelector('.s5-menu:not([hidden])'), ob = v.querySelector(B + '.s5-outb');
    if (om && inBar && ob && ob.classList.contains('mk-ftb-pin')) {
      const r = om.getBoundingClientRect(); if (r.bottom > bt - 4) { const t = Math.max(8, Math.round(bt - 8 - r.height)) + 'px'; if (om.style.top !== t) om.style.top = t; }
    }
    document.querySelectorAll('.s5-pop').forEach(p => {
      if (!vis(p) || getComputedStyle(p).position !== 'fixed') return;
      const r = p.getBoundingClientRect(); if (r.bottom <= bt - 4) return;
      setI(p, 'top', Math.max(8, Math.round(bt - 8 - r.height)) + 'px');
    });
  }
  function later() { if (!q) q = requestAnimationFrame(lay); }
  /* v116: 바뀜 감시 · 창 크기 · 판 크기 알림 없이 칸이 움직이면(글꼴 늦게 옴 · 배율 · 스크롤 등) 붙인 단추가 옛 자리에 남았음
     → 0.7초마다 붙인 단추와 칸 자리를 비교해 2px 넘게 다르면 다시 잼. 다시 재도 같은 어긋남이면 되풀이하지 않음 */
  setInterval(() => {
    if (document.hidden || q || !pairs.length) return;
    let bad = '';
    for (const [e, s] of pairs) { if (!e.isConnected || !s.isConnected) { bad = 'x'; break; } const a = e.getBoundingClientRect(), t = s.getBoundingClientRect(); if (Math.abs(a.left - t.left) >= 2 || Math.abs(a.top - t.top) >= 2) bad += Math.round(t.left) + ',' + Math.round(t.top) + ';'; }
    if (!bad) { wd = ''; return; }
    if (bad !== wd) { wd = bad; later(); }
  }, 700);
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-expanded', 'aria-pressed', 'aria-checked'] });
  window.addEventListener('resize', later);
  /* v93: SB 화면 판 폭이 바뀌면 다시 잼 — 판이 넓어지는 중(업무 목록 접힘 등)에 재서 '안 들어감'으로 물러난 뒤, 바뀜 감시 · 창 크기 · transitionend가 없으면
     다 넓어진 뒤에도 원래 줄 그대로 남았음(1024 창). 판 크기가 바뀌면 noFit 열쇠(폭)도 바뀌어 다시 잼 */
  if (window.ResizeObserver) { const ro = new ResizeObserver(later), watch = () => { const v = document.getElementById('viewer'); if (v && !v.__ro93) { v.__ro93 = 1; ro.observe(v); } }; watch(); new MutationObserver(watch).observe(document.body, { childList: true }); }
  document.addEventListener('transitionend', later, true);
  document.addEventListener('animationend', later, true); /* v93: 판 열림 애니메이션이 끝나면 자리(가운데)를 다시 잼 */
  later();
})();

/* v92 댓글 fc727145 '탭라인과 아래 라인이 안맞아': 업무 목록(#mk-sb-tree)은 따로 스크롤하는 칸이라, 늘 보이는 스크롤 막대(Windows · Mac '스크롤 막대 항상 보기')가
   칸 폭을 막대만큼 줄여 영역 사이 선 · ∨ · 상태 배지가 탭 선 끝(패널 안쪽 24)보다 막대 폭만큼 안쪽에서 끝났음(겹치는 막대인 Mac 기본에서는 같았음)
   → 막대 폭을 재서 --mk-sbw로 두고, CSS(ds/sian78-layout.css v92)가 오른쪽 안쪽 여백에서 뺌: 막대가 오른쪽 여백 24 안에 들어가고 선 끝은 탭 선과 같음 */
(function () {
  const t = document.getElementById('mk-sb-tree'); if (!t || !window.ResizeObserver) return;
  const set = () => {
    const cs = getComputedStyle(t), w = Math.max(0, Math.round(t.offsetWidth - t.clientWidth - (parseFloat(cs.borderLeftWidth) || 0) - (parseFloat(cs.borderRightWidth) || 0))) + 'px';
    if (t.style.getPropertyValue('--mk-sbw') !== w) t.style.setProperty('--mk-sbw', w);
  };
  new ResizeObserver(set).observe(t); set();
})();
