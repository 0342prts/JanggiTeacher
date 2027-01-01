#!/bin/bash
# AI 장기 공부방 - 맥 실행기
# Finder에서 더블클릭하면 터미널 창이 열리고 공부방이 브라우저로 열립니다.
# 끝낼 때는 이 터미널 창을 닫으세요.

cd "$(dirname "$0")" || exit 1

# 파이썬 3 찾기 (맥 기본, Homebrew, python.org, Anaconda/Miniconda 순)
PY=""
for c in python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 \
         /Library/Frameworks/Python.framework/Versions/Current/bin/python3 \
         "$HOME/anaconda3/bin/python3" "$HOME/miniconda3/bin/python3" "$HOME/opt/anaconda3/bin/python3"; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c "import sys; sys.exit(0 if sys.version_info >= (3, 6) else 1)" >/dev/null 2>&1; then
    PY="$c"; break
  fi
done

if [ -z "$PY" ]; then
  echo "========================================================"
  echo "  파이썬 3을 찾지 못했습니다."
  echo "  '명령어 라인 개발자 도구' 설치 창이 떴다면 [설치]를 누르고,"
  echo "  설치가 끝난 뒤 이 파일을 다시 더블클릭하세요."
  echo "  (또는 https://www.python.org 에서 Python을 설치해도 됩니다.)"
  echo "========================================================"
  read -r -p "엔터를 누르면 닫힙니다..." _
  exit 1
fi

exec "$PY" serve.py
