#!/bin/sh
# Windows용 실행 파일을 만든다: sh tools/build-exe.sh [출력 경로]   (Go가 필요하다)
set -e
cd "$(dirname "$0")/.."
OUT="${1:-dist/장기공부방.exe}"
rm -rf launcher/app && mkdir -p launcher/app "$(dirname "$OUT")"
cp -r index.html lab.html sw.js css js lib engine nnue pieces lab launcher/app/
(cd launcher && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o ../.exe.tmp .)
mv .exe.tmp "$OUT"
rm -rf launcher/app
echo "만들었어요: $OUT"
