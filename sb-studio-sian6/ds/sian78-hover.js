/* v96 댓글 6e816756 '마우스오버 시에 하단 드롭다운이 나와야 할 것 같아' (머리 왼쪽: 로고 · GNB)
   - 마우스(펜 · 터치 제외)를 GNB 메뉴(스토리보드 · 업무자료 · 게시판 · 디자인 포털 · 공통 관리)에 올리면 0.08초 뒤 아래 메뉴가 열림, 다른 메뉴로 옮기면 그 메뉴로 바뀜
   - 로고(BSS SB Studio)에 올리면 스튜디오 전환 메뉴가 열림
   - 버튼과 열린 메뉴 밖으로 0.25초 넘게 벗어나면 닫힘(버튼 → 메뉴로 내려가는 틈은 닫히지 않음)
   - 마우스로 열린 메뉴는 버튼을 눌러도 닫히지 않음(올리자마자 눌러 바로 닫히는 일 막음). 키보드(Enter · Space · 화살표 · Esc) · 바깥 누르기 · 좁은 폭 '메뉴' 단추는 원래대로 */
(function () {
  var OPEN_MS = 80, CLOSE_MS = 250, zone = '', tm = 0, hov = '', synth = false;
  function q(s) { return document.querySelector(s); }
  function gl() { return q('header.top .mk-gl'); }
  function swp() { return document.getElementById('mk-sw-p'); }
  function gbtn(g) { return q('header.top nav.mk-gnb .mk-gnb-b[data-gnb-grp="' + g + '"]'); }
  function gpan(g) { return document.getElementById('mk-gnb-p-' + g); }
  function isOpen(z) { if (z === 'sw') { var p = swp(); return !!(p && !p.hidden); } if (z.slice(0, 2) === 'g:') { var u = gpan(z.slice(2)); return !!(u && !u.hidden); } return false; }
  function fire(el) { if (!el) return; synth = true; try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, view: window })); } finally { synth = false; } }
  function zoneOf(t) {
    if (!t || !t.closest) return '';
    var li = t.closest('header.top nav.mk-gnb .mk-gnb-g'); if (li) { var b = li.querySelector(':scope > .mk-gnb-b[data-gnb-grp]'); return b && b.getClientRects().length ? 'g:' + b.dataset.gnbGrp : ''; }
    if (t.closest('header.top .mk-gl, #mk-sw-p')) return 'sw';
    return '';
  }
  /* 스튜디오 전환은 숨은 전환 단추(.mk-sw-b)를 바로 누름 — 그 단추는 열 때 첫 항목으로 초점을 옮기므로, 마우스로 연 때는 초점을 원래 자리(입력 칸 등)로 돌려놓음 */
  function swToggle() { var sb = q('header.top .mk-sw-b'); if (!sb) return; var a = document.activeElement; sb.click(); var n = document.activeElement; if (n !== a) { if (a && a !== document.body && a.focus) a.focus({ preventScroll: true }); else if (n && n.blur) n.blur(); } }
  function openZ(z) { if (isOpen(z)) { hov = z; return; } if (z === 'sw') swToggle(); else fire(gbtn(z.slice(2))); if (isOpen(z)) hov = z; }
  function closeZ(z) { if (!z || !isOpen(z)) { if (hov === z) hov = ''; return; } if (z === 'sw') swToggle(); else fire(gbtn(z.slice(2))); hov = ''; }
  function set(z) {
    if (z === zone) return; zone = z; clearTimeout(tm);
    if (z) tm = setTimeout(function () { if (zone !== z) return; if (hov && hov !== z) hov = ''; openZ(z); }, OPEN_MS);
    else if (hov) { var h = hov; tm = setTimeout(function () { if (zone) return; closeZ(h); }, CLOSE_MS); }
  }
  document.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; set(zoneOf(e.target)); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { set(''); });
  /* 마우스로 열어 둔 메뉴: 버튼을 눌러도 그대로(닫힘 토글 막음). 키보드 눌림(detail 0)과 이 코드의 합성 클릭은 그대로 통과 */
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || !hov || !isOpen(hov)) return;
    if (hov === 'sw' && e.target.closest && e.target.closest('header.top .mk-gl')) e.stopImmediatePropagation();
  }, true);
  window.addEventListener('click', function (e) {
    if (synth || !e.detail || !hov || !isOpen(hov)) return;
    var t = e.target.closest && e.target.closest('header.top nav.mk-gnb .mk-gnb-b[data-gnb-grp], header.top .mk-gl'); if (!t) return;
    var z = t.classList.contains('mk-gl') ? 'sw' : 'g:' + t.dataset.gnbGrp;
    if (z === hov) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  /* 키보드로 다루기 시작하면 마우스 열림 표시를 지움(그 뒤 버튼 Enter는 원래 토글) */
  document.addEventListener('keydown', function () { hov = ''; }, true);
})();
