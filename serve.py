# -*- coding: utf-8 -*-
"""AI 장기 공부방 - 로컬 실행기

브라우저용 Fairy-Stockfish 엔진은 멀티스레드(SharedArrayBuffer)를 쓰기 때문에
COOP/COEP 보안 헤더가 붙은 주소에서만 돌아갑니다. 이 파일은 그 헤더를 붙여
이 폴더를 http://localhost:포트 로 열어 주는 아주 작은 웹 서버입니다.
파이썬 표준 라이브러리만 씁니다(추가 설치 없음).
"""
import http.server
import os
import socket
import socketserver
import sys
import threading
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
PORTS = [8765, 8766, 8767, 8768, 8769]

EXTRA_TYPES = {
    ".wasm": "application/wasm",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".nnue": "application/octet-stream",
    ".svg": "image/svg+xml",
    ".json": "application/json; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=HERE, **kwargs)

    def guess_type(self, path):
        ext = os.path.splitext(path)[1].lower()
        return EXTRA_TYPES.get(ext) or super().guess_type(path)

    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):  # keep the console quiet
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    # 윈도에서는 이 옵션이 '이미 쓰는 포트'까지 함께 잡게 만들어, 두 번 실행하면 헷갈림 → 끔
    allow_reuse_address = os.name != "nt"


def main():
    no_browser = "--no-browser" in sys.argv
    httpd = None
    for port in PORTS:
        try:
            httpd = Server(("127.0.0.1", port), Handler)
            break
        except OSError:
            continue
    if httpd is None:
        print("빈 포트를 찾지 못했습니다 (8765~8769). 다른 프로그램을 닫고 다시 실행하세요.")
        input("엔터를 누르면 닫힙니다...")
        return
    url = "http://localhost:%d/" % httpd.server_address[1]
    print("=" * 56)
    print("  AI 장기 공부방이 실행 중입니다:  " + url)
    print("  브라우저가 안 열리면 위 주소를 크롬/엣지에 붙여넣으세요.")
    print("  끝내려면 이 창을 닫거나 Ctrl+C 를 누르세요.")
    print("=" * 56)
    if not no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
