// 해설 장면의 수와 손으로 쓴 설명이 판과 맞는지 확인한다: node tools/test-scenes.js
const vm = require('vm'), fs = require('fs'), path = require('path');
require('./ff-node')().then((J) => {
  const ctx = { J, console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/scenes.js'), 'utf8') + ';this.SCENES=SCENES;', ctx);
  const S = {}; ctx.SCENES.forEach((s) => { S[s.id] = s; }); let bad = 0;
  const P = (f, ms) => { for (const m of ms) { if (!f || !J.info(f).legal.includes(m)) return null; f = J.push(f, m); } return f; };
  const eq = (name, got, want) => { if (String(got) !== String(want)) { bad++; console.log('✗', name, '→', got, '(기대', want + ')'); } };
  const att = (f, sq, side) => J.attackers(J.grid(f), sq, side).sort().join(','), legal = (f, m) => J.info(f).legal.includes(m);
  for (const s of ctx.SCENES) {
    eq(s.id + ' 초 차례', J.stm(s.fen), 'cho'); eq(s.id + ' 정답 수순', !!P(s.fen, s.line), true); eq(s.id + ' 첫 수=정답', s.line[0], s.best); eq(s.id + ' 해설 수', s.cap.length, s.line.length);
    for (const a of s.arrows) { const [x] = J.split(a.replace('!', '')); eq(s.id + ' 화살표 ' + a, !!J.grid(s.fen)[x] || a === 'f6f3!', true); }
    for (const m in s.wrong) { eq(s.id + ' 오답 ' + m + ' 둘 수 있음', legal(s.fen, m), true); if (s.wrong[m].line) eq(s.id + ' 오답 수순 ' + m, !!P(s.fen, s.wrong[m].line), true); }
  }
  let f;
  // s1: 차가 줄을 떠나면 외통, 차는 상과 차에게 걸림
  f = S.s1.fen; eq('s1 차를 노림', att(f, 'g4', 'han'), 'e7,g5'); eq('s1 피하면 외통', J.info(P(f, ['g4f4', 'g5g1'])).over, true); eq('s1 되잡는 차', att(P(f, ['g4g5']), 'g5', 'han'), 'g8');
  // s2: 포가 갈 칸 둘, e3는 마가 지킴, e2는 안전
  f = S.s2.fen; eq('s2 포의 칸', J.info(f).legal.filter((m) => m.startsWith('e7')).sort().join(','), 'e7e2,e7e3'); eq('s2 e3', att(P(f, ['e7e3']), 'e3', 'han'), 'g4'); eq('s2 e2', att(P(f, ['e7e2']), 'e2', 'han'), ''); eq('s2 노리는 마', att(f, 'e7', 'han'), 'c8');
  // s3: 졸로 막으면 차 안전, 포가 졸 잡으면 차가 되잡음, 피하면 졸 잡힘
  f = S.s3.fen; eq('s3 포가 차를 노림', att(f, 'h4', 'han'), 'h8'); eq('s3 막은 뒤', att(P(f, ['g5h5']), 'h4', 'han'), ''); eq('s3 포가 졸 잡고 차가 되잡음', !!P(f, ['g5h5', 'h8h5', 'h4h5']), true); eq('s3 차가 떠나면 졸을 지키는 기물 없음', att(P(f, ['h4i4']), 'h6', 'cho'), '');
  // s4: 사는 묶여서 되잡지 못함
  f = P(S.s4.fen, ['f3f8']); eq('s4 사가 되잡기', legal(f, 'f9f8'), false); eq('s4 f8을 잡는 수', J.info(f).legal.filter((m) => m.endsWith('f8')).length, 0); eq('s4 차로 사 잡은 뒤 사가 마를 지킴', att(P(S.s4.fen, ['i9f9', 'd10e9', 'f9i9']), 'f8', 'han').includes('e9'), true);
  eq('s4 올린 사가 차를 쫓음', att(P(S.s4.fen, ['i9f9', 'd10e9']), 'f9', 'han').includes('e9'), true);
  // s5: 병이 되잡으면 차가 잡힘, 포는 노려지지 않음
  f = S.s5.fen; eq('s5 되잡는 기물', J.info(P(f, ['d6b7'])).legal.filter((m) => m.endsWith('b7')).join(','), 'a7b7'); eq('s5 차 되잡기 없음', att(P(f, ['d6b7', 'a7b7', 'a1a9']), 'a9', 'han'), ''); eq('s5 포 안전', att(f, 'c8', 'han'), '');
  // s6: 지금 차가 내려오면 외통, 포를 내리면 포가 차를 잡음
  f = S.s6.fen; eq('s6 외통 노림', J.info(P(J.flip(f), ['g5g1'])).over, true); eq('s6 포가 차를 잡음', J.info(P(f, ['e3e1', 'g5g1'])).legal.join(','), 'e1g1'); eq('s6 오답은 외통', J.info(P(f, ['d1d7', 'g5g1'])).over, true);
  // s7: 두 수 외통 노림, 사를 올리면 사가 차를 잡음
  f = S.s7.fen; eq('s7 노림', J.info(P(J.flip(f), ['a3e3', 'e2e3', 'f6f3'])).over, true); eq('s7 장군에 궁만 받음', J.info(P(J.flip(f), ['a3e3'])).legal.join(','), 'e2e3'); eq('s7 막은 뒤', J.info(P(f, ['f1f2', 'a3e3', 'e2e3', 'f6f3'])).legal.join(','), 'f2f3'); eq('s7 공격하면 외통', J.info(P(f, ['b8c8', 'a3e3', 'e2e3', 'f6f3'])).over, true);
  // s8: 장군, 어떤 응수에도 차를 얻음
  f = P(S.s8.fen, ['a2a10']); eq('s8 장군', !!J.info(f).check, true);
  for (const r of J.info(f).legal) { const g = J.push(f, r); if (r === 'a5a10') eq('s8 되잡기', legal(g, 'a1a10'), true); else { eq('s8 ' + r + ' 뒤 차 잡기', legal(g, 'a1a5'), true); eq('s8 ' + r + ' 뒤 지킴 없음', att(P(g, ['a1a5']), 'a5', 'han'), ''); } }
  eq('s8 포는 차가 지킴', att(S.s8.fen, 'a2', 'cho'), 'a1');
  // s9: 졸이 마를 노리고 멱을 막음, 마가 달아나면 병을 잡으며 장군
  f = S.s9.fen; eq('s9 마가 병을 지킴', att(f, 'f7', 'han').includes('d6'), true); const g9 = P(f, ['e5e6']); eq('s9 졸이 마를 노림', att(g9, 'd6', 'cho').includes('e6'), true); eq('s9 병 지킴 풀림', att(g9, 'f7', 'han'), '');
  for (const r of J.info(g9).legal.filter((m) => m.startsWith('d6'))) { const h = P(g9, [r, 'g5f7']); eq('s9 ' + r + ' 뒤 병 잡으며 장군', !!(h && J.info(h).check), true); }
  // 12차 뒤 추가한 문장
  f = S.s3.fen; eq('s3 병이 졸을 잡음', legal(P(f, ['h6g6']), 'g7g6'), true); eq('s3 되잡은 졸을 차가 잡음', att(P(f, ['h6g6', 'g7g6', 'g5g6']), 'g6', 'han').includes('g8'), true); eq('s3 g6으로 치워도 포길 끊김', att(P(f, ['h6g6']), 'h4', 'han'), '');
  f = S.s6.fen; eq('s6 차가 졸을 잡음', legal(P(f, ['h4g4']), 'g5g4'), true); eq('s6 졸 잡은 차를 못 잡음', att(P(f, ['h4g4', 'g5g4']), 'g4', 'cho'), ''); eq('s6 다시 외통 노림', J.info(P(J.flip(P(f, ['h4g4', 'g5g4'])), ['g4g1'])).over, true);
  eq('s6 f3 뒤 장군에 궁이 올라감', J.info(P(f, ['f2f3', 'g5g1'])).legal.join(','), 'f1f2'); eq('s6 e2f3 뒤 외통 아님', J.info(P(f, ['e2f3', 'g5g1'])).over, false); eq('s6 포의 표적', att(P(f, ['e3e1', 'g5g1']), 'g1', 'cho').includes('e1'), true);
  f = S.s9.fen; eq('s9 가운데 졸이 마의 길목을 막음', legal(P(f, ['e5e6']), 'd6f5'), false); eq('s9 옆 졸이면 마가 달아남', legal(P(f, ['e5d5']), 'd6f5'), true); eq('s9 옆 졸도 마를 노림', att(P(f, ['e5d5']), 'd6', 'cho').includes('d5'), true);
  f = S.s4.fen; eq('s4 올린 사가 포를 노림', att(P(f, ['f3f8', 'd10e9']), 'f8', 'han').includes('e9'), true); eq('s2 왼쪽에 다리 없음', J.grid(S.s2.fen).d7 || J.grid(S.s2.fen).c7 || J.grid(S.s2.fen).b7 || J.grid(S.s2.fen).a7 || '', '');
  f = S.s1.fen; eq('s1 되잡은 차가 다시 외통 노림', J.info(P(J.flip(P(f, ['g4g5', 'g8g5'])), ['g5g1'])).over, true); eq('s1 포로 막을 수 있음', legal(P(f, ['g4g5', 'g8g5']), 'e3e1'), true);
  // s10: 양걸이
  f = P(S.s10.fen, ['e4d6']); eq('s10 뛰어든 자리 안전', att(f, 'd6', 'han'), ''); for (const q of ['c8', 'e8', 'f5', 'f7']) eq('s10 마가 노림 ' + q, att(f, q, 'cho').includes('d6'), true); eq('s10 마 지킴 없음', att(f, 'c8', 'han'), ''); eq('s10 포 지킴 없음', att(f, 'f5', 'han'), ''); eq('s10 병이 마를 노림', att(P(f, ['c7d7']), 'd6', 'han').includes('d7'), true); eq('s10 잡은 뒤 안전', att(P(f, ['c7d7', 'd6f5']), 'f5', 'han'), '');
  // s11: 차의 양걸이
  f = P(S.s11.fen, ['b10b8']); eq('s11 포를 노림', att(f, 'a8', 'cho').includes('b8'), true); eq('s11 사를 노림', att(f, 'd8', 'cho').includes('b8'), true); eq('s11 차 안전', att(f, 'b8', 'han'), ''); eq('s11 포 잡은 뒤 안전', att(P(f, ['f10e9', 'b8a8']), 'a8', 'han'), ''); eq('s11 사는 궁과 차가 지킴', att(S.s11.fen, 'f10', 'han'), 'f9,i10');
  // s12: 마로 차
  f = S.s12.fen; eq('s12 차는 병만 지킴', att(P(f, ['e5f7']), 'f7', 'han'), 'g7'); eq('s12 d7은 병', J.grid(f).d7, 'p'); eq('s12 f7은 차', J.grid(f).f7, 'r');
  // s13: 포가 비키면 상의 길이 열림
  f = S.s13.fen; eq('s13 지금은 상이 못 잡음', legal(f, 'e3h1'), false); eq('s13 포가 잡는 것은 사', J.grid(f).f10, 'a'); eq('s13 옆으로 치워도 열림', legal(J.flip(P(f, ['f3d3'])), 'e3h1'), true); eq('s13 차가 달아남', legal(P(f, ['f3d3']), 'h1i1'), true); eq('s13 달아난 차는 상이 못 잡음', att(P(f, ['f3d3', 'h1i1']), 'i1', 'cho').includes('e3'), false);
  // s14: 싼 기물부터
  f = S.s14.fen; eq('s14 병이 차를 노림', att(f, 'd5', 'han').includes('d6'), true); eq('s14 내 쪽', att(f, 'd6', 'cho'), 'd5,e4'); eq('s14 상대 쪽', att(f, 'd6', 'han'), 'a6,c8'); eq('s14 뒤의 차가 되잡음', !!P(f, ['e4d6', 'a6d6', 'd5d6', 'c8d6', 'd2d6']), true);
  // s15, s16: 비키며 장군
  f = P(S.s15.fen, ['e4g7']); eq('s15 장군', !!J.info(f).check, true); eq('s15 병이 상을 못 잡음', legal(f, 'h7g7'), false); eq('s15 병이 노리는 칸', att(f, 'g7', 'han'), 'h7'); for (const r of J.info(f).legal) eq('s15 ' + r + ' 뒤 차 잡기', legal(J.push(f, r), 'g7i10'), true); eq('s15 포가 옮겨 막음', J.grid(S.s15.fen).b8, 'c');
  f = P(S.s16.fen, ['e4c5']); eq('s16 장군', !!J.info(f).check, true); eq('s16 마 안전', att(f, 'c5', 'han'), ''); for (const r of J.info(f).legal) eq('s16 ' + r + ' 뒤 차 잡기', legal(J.push(f, r), r === 'a6e6' ? 'c5e6' : 'c5a6'), true); eq('s16 잡은 뒤 안전', att(P(f, ['e9d10', 'c5a6']), 'a6', 'han'), '');
  // s17: 멱 막기
  f = S.s17.fen; eq('s17 마가 차를 노림', att(f, 'g3', 'han').includes('f5'), true); eq('s17 마가 포를 노림', att(f, 'e3', 'han').includes('f5'), true); let g17 = P(f, ['g4f4']); eq('s17 막은 뒤 차', att(g17, 'g3', 'han').includes('f5'), false); eq('s17 막은 뒤 포', att(g17, 'e3', 'han').includes('f5'), false);
  g17 = P(g17, ['d7f4']); eq('s17 상이 서도 막힘', att(g17, 'g3', 'han').includes('f5') || att(g17, 'e3', 'han').includes('f5'), false); eq('s17 차가 상을 노림', att(P(g17, ['g3f3']), 'f4', 'cho').includes('f3'), true); eq('s17 사가 되잡음', !!P(f, ['g3h3', 'f5e3', 'e2e3']), true);
  // s18: 포가 돌아와 지킴
  f = S.s18.fen; eq('s18 외통 노림', J.info(P(J.flip(f), ['g1f1'])).over, true); eq('s18 포가 차를 잡음', J.info(P(f, ['c8c1', 'g1f1'])).legal.join(','), 'c1f1'); eq('s18 사가 되잡음', J.info(P(f, ['f3f2', 'g1f1'])).legal.join(','), 'f2f1');
  // s19: 마의 갈 곳
  f = S.s19.fen; eq('s19 마의 칸', J.info(f).legal.filter((m) => m.startsWith('i6')).join(','), 'i6h4'); eq('s19 병이 마를 노림', att(f, 'i6', 'han'), 'h6'); eq('s19 위쪽 멱', J.grid(f).i7, 'n'); eq('s19 옆쪽 멱', J.grid(f).h6, 'p'); eq('s19 물러난 자리 안전', att(P(f, ['i6h4']), 'h4', 'han'), '');
  // s20, s21: 장군 양걸이
  f = P(S.s20.fen, ['c8c10']); eq('s20 장군', !!J.info(f).check, true); eq('s20 궁이 차를 못 잡음', legal(f, 'd10c10'), false); eq('s20 차 안전', att(f, 'c10', 'han'), ''); for (const r of J.info(f).legal) { eq('s20 ' + r + ' 뒤 포 잡기', legal(J.push(f, r), 'c10b10'), true); eq('s20 ' + r + ' 뒤 지킴 없음', att(P(f, [r, 'c10b10']), 'b10', 'han'), ''); } eq('s20 사를 지키는 기물', att(P(S.s20.fen, ['c8d8']), 'd8', 'han').includes('e8'), true);
  f = P(S.s21.fen, ['i4g7']); eq('s21 장군', !!J.info(f).check, true); eq('s21 상 안전', att(f, 'g7', 'han'), ''); for (const r of J.info(f).legal) eq('s21 ' + r + ' 뒤 차 잡기', legal(J.push(f, r), 'g7i10'), true);
  // 13차 뒤 다듬은 문장
  f = P(S.s7.fen, S.s7.line); eq('s7 상이 사를 잡을 수 있음', legal(f, 'i1f3'), true); eq('s7 궁이 되잡음', legal(P(f, ['i1f3']), 'e3f3'), true);
  f = P(S.s18.fen, S.s18.line); eq('s18 상이 포를 되잡을 수 있음', legal(f, 'h4f1'), true);
  eq('s7 차가 궁성 가운데를 봄', att(P(J.flip(S.s7.fen), ['a3e3', 'e2e3', 'f6f3']), 'e2', 'han').includes('f3'), true);
  console.log(bad ? `해설 장면 ${bad}곳이 판과 달라요` : `해설 장면 ${ctx.SCENES.length}개 이상 없음`);
});
