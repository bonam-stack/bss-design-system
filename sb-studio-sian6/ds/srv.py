# 점검용: 시안 원본 폴더(ds/의 상위)를 127.0.0.1:8765로 잠깐 내보내고, 뒤에 준 명령을 돌린 뒤 서버를 닫음
#   python3 ds/srv.py node ds/_v44r.js 1280,390
import functools, http.server, os, subprocess, sys, threading
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(Q, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    r = subprocess.run(sys.argv[1:], cwd=root)
finally:
    srv.shutdown()
sys.exit(r.returncode)
