#!/bin/sh
# 웹 호스팅에 올릴 묶음을 만든다: sh tools/build-web.sh [출력 zip]
# 앱이 돌아가는 데 필요한 파일만 담는다(도구, 실행기, 설명 문서는 뺀다). zip을 풀면 바로 index.html이 나온다.
set -e
cd "$(dirname "$0")/.."
OUT="$(realpath -m "${1:-dist/web.zip}")"
mkdir -p "$(dirname "$OUT")"; rm -f "$OUT"
zip -qr "$OUT" index.html lab.html sw.js _headers css js lib engine nnue pieces lab
echo "만들었어요: $OUT"
