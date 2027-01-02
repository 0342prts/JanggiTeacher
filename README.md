# 장기 공부방 (JanggiTeacher)

혼자서 장기를 배우는 로컬 웹 앱. 수업, 문제, AI 대국, 간격 복습을 한 흐름으로 묶었다. 마지막 목표는 AI의 수를 이해하고 같은 수를 두는 것이어서, AI의 다음 수를 맞혀 보는 훈련과 AI 일치율 지표가 있다.

## 실행

```
python3 serve.py          # http://localhost:8765 가 열린다
```

윈도는 `장기공부방_실행.bat`, 맥은 `장기공부방_실행_맥.command`를 더블클릭해도 된다. 엔진이 멀티스레드 WebAssembly라서 COOP/COEP 헤더가 필요하고, `serve.py`가 그 헤더를 붙인다. 헤더를 못 붙이는 정적 호스팅에서는 `sw.js`가 대신 붙인다.

## 구조

| 경로 | 내용 |
| --- | --- |
| `index.html`, `css/app.css` | 공부방 (오늘 · 수업 · 문제 · 대국 · 설정) |
| `js/rules.js` | 좌표, 기물 길, 기보 표기, ffish 감싸기 |
| `js/content.js` | 수업 내용 (여섯 단원) 과 정석 |
| `js/puzzles-hard.js` | 고급 문제: 깊이 읽어야 보이는 수 (`node tools/test-hard.js`로 확인) |
| `js/scenes.js` | 해설 장면: 이유를 직접 쓴 중반 장면 묶음 |
| `js/puzzles.js` | 문제 은행 (`tools/build-puzzles.js`가 만든다) |
| `js/coach.js` | 수의 뜻, 외통 풀이, 실수 설명을 말로 만든다 |
| `js/store.js` | 학습 기록, 간격 복습, 문제 고르기 |
| `js/ui.js`, `js/board.js` | 판, 한 문제 풀기, 수업 걸음 |
| `js/play.js`, `js/app.js` | 대국과 화면 이동 |
| `lab.html`, `lab/` | 연구실 (깊은 분석 도구) |
| `engine/`, `lib/`, `nnue/`, `pieces/` | Fairy-Stockfish, ffish.js, 신경망, 기물 그림 |

## 점검

```
node tools/test-rules.js      # 기물 길이 ffish 합법수와 같은지 무작위 대국으로 대조
node tools/test-scenes.js     # 해설 장면의 수와 설명을 판에 대조
node tools/test-content.js    # 수업의 정답·외통·정석 수순 검증
node tools/bot.js             # 모든 수업을 실제 화면에서 끝까지 진행 (serve.py 실행 중이어야 함)
```

문제 은행을 다시 만들려면 `tools/gen-run.js`, `tools/gen-run-tac.js`, `tools/gen-sparse.js`로 후보를 모은 뒤 `tools/build-puzzles.js`로 묶는다. 묶을 때 모든 정답을 규칙 라이브러리로 다시 확인한다.

## 라이선스

엔진 Fairy-Stockfish와 ffish.js는 GPL-3.0, 기물 그림은 Leo Ha(Yeo123)의 작품으로 GFDL을 따른다.

## Windows 실행 파일 만들기

```
sh tools/build-exe.sh        # dist/장기공부방.exe (Go 필요)
```

`launcher/main.go`가 앱 전체를 exe 하나에 담는다. 실행하면 내 컴퓨터 안에서만 열리는 작은 서버를 띄우고 브라우저를 연다. 설치나 인터넷 연결은 필요 없다.

## 웹에 올리기 (GitHub Pages)

저장소 Settings → Pages에서 main 브랜치의 / (root)를 고르면 된다. 보안 헤더를 붙일 수 없는 호스팅이라 `js/isolate.js`와 `sw.js`가 대신 붙이고, 처음 열 때 화면이 한 번 자동으로 새로 고쳐진다. `.nojekyll`은 파일을 그대로 올리게 하는 표시다.

다른 정적 호스팅(Cloudflare Pages, Netlify)에는 `sh tools/build-web.sh`로 만든 zip을 올리면 된다. `_headers` 파일이 보안 헤더를 붙인다.
