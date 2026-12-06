<script id="cf-share">
/* 현업 컨펌용 공유 모드: 주소 끝 #p1~#p5로 주요 화면 5종 중 하나를 열고 그 상태까지 자동 이동.
   상단 메뉴(GNB) 동작은 막고, 나머지(모달 · 탭 전환 · UI 교체 · 디스크립션 등)는 그대로 동작. 왼쪽 아래 막대로 화면 · 시안 이동 */
(function () {
  var DRAFT = window.__CF_DRAFT || 's1', NAMES = ['대문 · 도구 선택', 'SB 미리보기/수정', '진행 상태 · 산출물 출력', '화면 목록 확인 · 편집 표', '새 SB 만들기 · 모달'];
  var DR = { s1: 'BSS DS 스타일', s2: 'FO Studio 스타일', s3: '신규 스타일' };
  function cur() { var m = /^#p([1-5])$/.exec(location.hash); return m ? +m[1] : 1; }
  var K = cur();
  /* GNB 막기 */
  ['click', 'pointerdown', 'mousedown', 'keydown'].forEach(function (t) {
    window.addEventListener(t, function (e) {
      if (window.__cfAuto || !e.isTrusted) return; /* 화면 안 기능이 내부적으로 누르는 상단 버튼(예: 업무 목록 접기)은 허용, 사람이 직접 누른 것만 막음 */
      var h = e.target && e.target.closest && e.target.closest('#main > header'); if (h && e.target.closest('.dm-b, .thm')) h = null; /* 시안 1 다크 모드 버튼만 허용 */
      if (h && !(t === 'keydown' && e.key === 'Tab')) { e.preventDefault(); e.stopPropagation(); if (t === 'click') tip(e); }
    }, true);
  });
  var tipT = 0;
  function tip(e) {
    var d = document.getElementById('cf-tip'); if (!d) { d = document.createElement('div'); d.id = 'cf-tip'; document.body.appendChild(d); }
    d.textContent = '컨펌용 화면이라 상단 메뉴는 동작하지 않아요'; d.style.left = Math.min(innerWidth - 300, e.clientX) + 'px'; d.style.top = (e.clientY + 18) + 'px'; d.hidden = false;
    clearTimeout(tipT); tipT = setTimeout(function () { d.hidden = true; }, 1600);
  }
  /* 화면 상태까지 자동 이동 */
  function wait(fn, ms) { return new Promise(function (res) { var t0 = Date.now(); (function poll() { var v = fn(); if (v) return res(v); if (Date.now() - t0 > (ms || 8000)) return res(null); setTimeout(poll, 80); })(); }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function byText(sel, txt) { return [].slice.call(document.querySelectorAll(sel)).filter(function (e) { return e.textContent.trim().indexOf(txt) === 0 && e.offsetParent; })[0]; }
  async function go() {
    window.__cfAuto = true; var cov = document.getElementById('cf-cover');
    try {
      if (K >= 2) {
        var st = await wait(function () { return byText('button', 'BSS Studio 시작'); }); if (st) st.click(); await sleep(700);
        var nm = K >= 4 ? '일회성 수납 SB_1' : '상품 쿠폰 선물하기 SB_1';
        var sb = await wait(function () { return byText('.mk-sbt', nm); }); if (sb) sb.click(); await sleep(1200);
        if (K === 3) { var t1 = await wait(function () { return document.getElementById('mk-bd-t1'); }); if (t1) t1.click(); await sleep(400); var p1 = document.querySelector('.mk-bd-p1'); if (p1) p1.scrollTop = 0; }
        else { var t2 = await wait(function () { return document.getElementById('mk-bd-t2'); }); if (t2) t2.click(); await sleep(600); }
        if (K === 5) { var nw = await wait(function () { var b = document.querySelector('.dr-new'); return b && b.offsetParent ? b : null; }); if (nw) nw.click(); await sleep(500); }
      }
    } finally { window.__cfAuto = false; if (cov) cov.remove(); }
  }
  function nav() {
    var n = document.createElement('nav'); n.id = 'cf-nav'; n.setAttribute('aria-label', '시안 화면 이동');
    var d = ['s1', 's2', 's3'].map(function (x) { return '<a href="' + x + '.html#p' + K + '"' + (x === DRAFT ? ' class="on" aria-current="page"' : '') + ' title="시안 ' + x[1] + ' · ' + DR[x] + '">시안 ' + x[1] + '</a>'; }).join('');
    var s = [1, 2, 3, 4, 5].map(function (i) { return '<a class="n' + (i === K ? ' on' : '') + '" href="#p' + i + '" title="' + NAMES[i - 1] + '">0' + i + '</a>'; }).join('');
    n.innerHTML = '<div class="t"><b>0' + K + ' ' + NAMES[K - 1] + '</b><span>시안 ' + DRAFT[1] + ' · ' + DR[DRAFT] + '</span></div>'
      + '<div class="r d">' + d + '</div><div class="r s">' + (K > 1 ? '<a href="#p' + (K - 1) + '" aria-label="앞 화면">‹</a>' : '<a aria-disabled="true" class="dis">‹</a>') + s + '<span class="sp"></span>'
      + (K < 5 ? '<a href="#p' + (K + 1) + '" aria-label="다음 화면">›</a>' : '<a aria-disabled="true" class="dis">›</a>') + '</div>'
      + '<div class="r"><a href="index.html">← 전체 목록</a><a class="x" href="#" data-min>접기</a></div>';
    document.body.appendChild(n);
    try { if (sessionStorage.getItem('cf-min') === '1') { n.classList.add('min'); n.querySelector('[data-min]').textContent = '펼치기'; } } catch (e) {}
    /* 막대 끌어 옮기기: 위 제목 줄(또는 막대 빈 곳)을 잡고 끌면 이동, 위치는 이 탭에서 기억 */
    function place(x, y) { var r = n.getBoundingClientRect(); x = Math.max(4, Math.min(innerWidth - r.width - 4, x)); y = Math.max(4, Math.min(innerHeight - r.height - 4, y));
      n.style.setProperty('left', x + 'px', 'important'); n.style.setProperty('top', y + 'px', 'important'); n.style.setProperty('bottom', 'auto', 'important'); return [x, y]; }
    try { var sv = JSON.parse(sessionStorage.getItem('cf-pos') || 'null'); if (sv) requestAnimationFrame(function () { place(sv[0], sv[1]); }); } catch (e) {}
    var dg = null;
    n.addEventListener('pointerdown', function (e) { if (e.button !== 0 || e.target.closest('a')) return; var r = n.getBoundingClientRect(); dg = { dx: e.clientX - r.left, dy: e.clientY - r.top }; n.classList.add('drag'); e.preventDefault(); });
    addEventListener('pointermove', function (e) { if (!dg) return; var p = place(e.clientX - dg.dx, e.clientY - dg.dy); try { sessionStorage.setItem('cf-pos', JSON.stringify(p)); } catch (er) {} });
    addEventListener('pointerup', function () { if (dg) { dg = null; n.classList.remove('drag'); } });
    addEventListener('resize', function () { var r = n.getBoundingClientRect(); if (n.style.top) place(r.left, r.top); });
    n.addEventListener('click', function (e) { var m = e.target.closest('[data-min]'); if (!m) return; e.preventDefault(); n.classList.toggle('min'); m.textContent = n.classList.contains('min') ? '펼치기' : '접기'; try { sessionStorage.setItem('cf-min', n.classList.contains('min') ? '1' : '0'); } catch (er) {} });
  }
  addEventListener('hashchange', function () { if (cur() !== K) location.reload(); });
  function start() {
    var c = document.createElement('div'); c.id = 'cf-cover'; c.innerHTML = '<span>0' + K + ' ' + NAMES[K - 1] + ' 화면 준비 중</span>'; if (K >= 2) document.body.appendChild(c);
    nav(); setTimeout(go, 1200);
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();

</script>