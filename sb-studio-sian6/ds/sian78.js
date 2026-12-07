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
