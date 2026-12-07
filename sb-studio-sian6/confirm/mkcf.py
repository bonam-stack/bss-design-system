# 시안 7 · 8 컨펌 페이지 만들기(12/06 · 시안 7/8 두 안 컨펌): 게시용 빌드(sian7 · sian8) 다음에 python3 confirm/mkcf.py → confirm/out/
#   out/index.html(목록 · confirm/index.html 그대로) · s7.html · s8.html(게시본 시안 + 컨펌 공유 모드 스크립트)
#   · css/(두 안 공통 fonts · components) · css7/ · css8/(tokens · studio · layout). 대표 이미지는 node confirm/thumbs.js(s7-2.jpg · s8-2.jpg)
#   컨펌 공유 모드 스크립트(cf-hash · cf-share · cf-style)는 시안 1 · 2 · 3 컨펌 페이지의 것을 그대로 가져와 시안 7 · 8에 맞게 몇 줄만 바꿈(아래 R1)
import os, sys, shutil, re
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
O = os.path.join(H, 'out'); os.makedirs(O, exist_ok=True)
hashjs = open(os.path.join(H, 'cf-hash.js'), encoding='utf-8').read()
style = open(os.path.join(H, 'cf-style.css'), encoding='utf-8').read()
share = open(os.path.join(H, 'cf-share.js'), encoding='utf-8').read()
# 컨펌 사본에서만: 열 때마다 저장값을 지우므로(cf-hash) DS 미사용 표시(빨간 점선)는 꺼 둠
hashjs = hashjs.replace('</script>', 'try{localStorage.setItem("s4-nods","off")}catch(e){}</script>', 1)
# 컨펌 사본에서만: DS 미사용 표시 패널(DS 적용 점검 도구)은 숨김 — 이동 막대와 같은 자리
style = style.replace('#main > header{cursor:default}', '#main > header{cursor:default}\n#s4-nods-lg{display:none!important}')
R1 = [("var DRAFT = window.__CF_DRAFT || 's1'", "var DRAFT = window.__CF_DRAFT || 's7'"),
      ("var DR = { s1: 'BSS DS 스타일', s2: 'FO Studio 스타일', s3: '신규 스타일' };", "var DR = { s7: 'A', s8: 'B' };"),
      # 12/07 댓글 137d671b: 시안 7 → 시안 A · 시안 8 → 시안 B, '포인트 검정 · 남색' 이름은 뺌(이동 막대 글자 · 말풍선)
      ("' title=\"시안 ' + x[1] + ' · ' + DR[x] + '\">시안 ' + x[1] + '</a>'", "' title=\"시안 ' + DR[x] + '\">시안 ' + DR[x] + '</a>'"),
      ("<span>시안 ' + DRAFT[1] + ' · ' + DR[DRAFT] + '</span>", "<span>시안 ' + DR[DRAFT] + '</span>"),
      ("if (h && e.target.closest('.dm-b, .thm')) h = null; /* 시안 1 다크 모드 버튼만 허용 */", "if (h && e.target.closest('#acc64')) h = null; /* 계정 메뉴(다크 모드 켜기)만 허용 */"),
      ("var d = ['s1', 's2', 's3'].map(", "var d = ['s7', 's8'].map("),
      # 03 진행 상태 · 산출물 출력: 이 시안은 진행 상태가 에이전트 대화 위 단계 줄 → '8단계 산출물 출력'을 눌러 가운데 단계 상세(산출물 목록)를 엶.
      #    가운데 보드 탭(mk-bd-t1 · t2)은 시안 6 배치에서 숨어 있어 누르지 않음
      ("        if (K === 3) { var t1 = await wait(function () { return document.getElementById('mk-bd-t1'); }); if (t1) t1.click(); await sleep(400); var p1 = document.querySelector('.mk-bd-p1'); if (p1) p1.scrollTop = 0; }\n        else { var t2 = await wait(function () { return document.getElementById('mk-bd-t2'); }); if (t2) t2.click(); await sleep(600); }\n",
       "        if (K === 3) { var s8 = await wait(function () { return [].slice.call(document.querySelectorAll('.s6-st')).filter(function (e) { return /산출물 출력/.test(e.textContent) && e.offsetParent; })[0]; }); if (s8) s8.click(); await sleep(600); }\n"),
      ("    } finally { window.__cfAuto = false; if (cov) cov.remove(); }",
       "    } finally { window.__cfAuto = false; try { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); } catch (e) {} if (cov) cov.remove(); }")]
for a, b in R1:
    assert share.count(a) == 1, a; share = share.replace(a, b)
os.makedirs(os.path.join(O, 'css'), exist_ok=True)
for f in ('fonts', 'components'):
    a, b = [os.path.join(R, 'sian%s/css/%s.css' % (n, f)) for n in '78']
    assert open(a, 'rb').read() == open(b, 'rb').read(), f
    shutil.copyfile(a, os.path.join(O, 'css', f + '.css'))
for n in '78':
    os.makedirs(os.path.join(O, 'css' + n), exist_ok=True)
    for f in ('tokens', 'studio', 'layout'):
        shutil.copyfile(os.path.join(R, 'sian%s/css/%s.css' % (n, f)), os.path.join(O, 'css' + n, f + '.css'))
    s = open(os.path.join(R, 'sian%s/wrapped/index.html' % n), encoding='utf-8').read()
    for f in ('tokens', 'studio', 'layout'):
        a = '<link rel="stylesheet" href="css/%s.css">' % f
        assert s.count(a) == 1, a; s = s.replace(a, '<link rel="stylesheet" href="css%s/%s.css">' % (n, f))
    t = '<title>BSS SB Studio POC · 시안 %s</title>' % n  # 컨펌 사본 탭 제목도 시안 A · B
    assert s.count(t) == 1, t; s = s.replace(t, '<title>BSS SB Studio POC · 시안 %s</title>' % {'7': 'A', '8': 'B'}[n])
    assert s.count('<body>') >= 1
    i = s.find('<body>') + len('<body>'); s = s[:i] + hashjs + s[i:]
    j = s.rfind('</body>'); assert j > 0
    s = s[:j] + style + '\n<script>window.__CF_DRAFT="s%s";</script>\n' % n + share + '\n' + s[j:]
    open(os.path.join(O, 's%s.html' % n), 'w', encoding='utf-8').write(s)
    print('s%s.html' % n, len(s.encode()))
shutil.copyfile(os.path.join(H, 'index.html'), os.path.join(O, 'index.html'))
