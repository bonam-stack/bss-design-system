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
