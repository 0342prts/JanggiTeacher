// 정석 수업의 손으로 쓴 구상 설명이 판과 맞는지 확인한다: node tools/test-plan.js
const vm = require('vm'), fs = require('fs'), path = require('path');
require('./ff-node')().then((J) => {
  const ctx = { J, console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/content.js'), 'utf8') + ';this.BOOK=BOOK;', ctx);
  const { BOOK } = ctx; let bad = 0;
  const at = (k, n) => { const B = BOOK[k]; let f = J.startFen(B.cho, B.han); B.moves.split(' ').slice(0, n).forEach((m) => { f = J.push(f, m); }); return f; };
  const A = (k, n, sq, side) => J.attackers(J.grid(at(k, n)), sq, side).sort().join(',');
  const eq = (name, got, want) => { if (String(got) !== String(want)) { bad++; console.log('✗', name, '→', got, '(기대', want + ')'); } };
  // A
  eq('A1 차가 병까지', J.reach(J.grid(at('A', 1)), 'i1').includes('i7'), true);
  eq('A3 마가 가운데 졸 지킴', A('A', 3, 'e4', 'cho').includes('c3'), true);
  eq('A8 포가 졸 겨눔', A('A', 8, 'e4', 'han'), 'e8'); eq('A8 졸은 마가 지킴', A('A', 8, 'e4', 'cho').includes('c3'), true);
  eq('A9 포가 사 겨눔', A('A', 9, 'e2', 'han'), 'e8'); eq('A9 사는 궁이 지킴', A('A', 9, 'e2', 'cho').includes('e1'), true); eq('A9 졸 붙음', J.grid(at('A', 9)).c4 + J.grid(at('A', 9)).d4, 'PP');
  eq('A10 여전히 사 겨눔', A('A', 10, 'e2', 'han'), 'e8');
  eq('A11 사 서로 지킴', A('A', 11, 'd2', 'cho').includes('e2') && A('A', 11, 'e2', 'cho').includes('d2'), true);
  eq('A12 포가 사 겨눔', A('A', 12, 'd2', 'han'), 'd8');
  // B
  eq('B1 차가 병까지', J.reach(J.grid(at('B', 1)), 'a1').includes('a7'), true);
  eq('B0 상 갈 곳', J.reach(J.grid(at('B', 1)), 'b1').join(','), 'd4');
  eq('B3 상을 졸 둘이 지킴', A('B', 3, 'd4', 'cho'), 'c4,e4'); eq('B4 상이 상 겨눔', A('B', 4, 'd4', 'han'), 'f7');
  eq('B5 왼쪽 졸이 지킴', A('B', 5, 'd4', 'cho'), 'c4'); eq('B5 둘째 상 자리', J.reach(J.grid(at('B', 5)), 'g1').includes('e4'), true);
  eq('B7 병 둘 노림', A('B', 7, 'c7', 'cho') + '/' + A('B', 7, 'g7', 'cho'), 'e4/e4'); eq('B7 병 지킴 없음', A('B', 7, 'c7', 'han') + '/' + A('B', 7, 'g7', 'han'), '/');
  eq('B8 병을 병이 지킴', A('B', 8, 'c7', 'han'), 'd7'); eq('B10 장군', !!J.info(at('B', 10)).check, true);
  eq('B10 상 치우면 풀림', (() => { const f = J.push(at('B', 10), 'e4g7'); return !!f; })(), true);
  eq('B12 병 안전', A('B', 12, 'h7', 'cho'), ''); eq('B12 병 붙음', J.grid(at('B', 12)).h7 + J.grid(at('B', 12)).i7, 'pp');
  // C
  eq('C3 포가 마 넘어', J.reach(J.grid(at('C', 3)), 'h3').includes('e3'), true);
  eq('C6 전엔 장군 아님', !!J.info(at('C', 6)).check, false); eq('C7 장군', !!J.info(at('C', 7)).check, true); eq('C8 장군 아님', !!J.info(at('C', 8)).check, false);
  eq('C9 상 지킴', A('C', 9, 'd4', 'cho'), 'c4,e4');
  eq('C11 상 갈 곳 늘어남', J.reach(J.grid(at('C', 11)), 'd4').length > J.reach(J.grid(at('C', 10)), 'd4').length, true); eq('C11 졸 서로 지킴', A('C', 11, 'f4', 'cho').includes('g4'), true);
  eq('C12 마가 포 앞', J.grid(at('C', 12)).e7 + J.grid(at('C', 12)).e8, 'nc');
  // D
  eq('D4 포가 졸 겨눔', A('D', 4, 'e4', 'han'), 'e8'); eq('D4 마가 지킴', A('D', 4, 'e4', 'cho').includes('g3'), true);
  eq('D5 포가 병 겨눔', A('D', 5, 'e7', 'cho'), 'e3'); eq('D6 병 붙음', J.grid(at('D', 6)).g7 + J.grid(at('D', 6)).h7, 'pp'); eq('D6 차길', J.reach(J.grid(at('D', 6)), 'i10').includes('i4'), true);
  eq('D7 마 둘이 지킴', A('D', 7, 'e4', 'cho').includes('c3') && A('D', 7, 'e4', 'cho').includes('g3'), true);
  eq('D9 면포 지킴 없음', A('D', 9, 'e3', 'cho'), ''); eq('D11 사가 면포 지킴', A('D', 11, 'e3', 'cho'), 'e2');
  eq('D12 포가 차 겨눔', A('D', 12, 'a1', 'han'), 'a8'); eq('D13 차 안전', A('D', 13, 'b1', 'han'), '');
  console.log(bad ? `구상 설명 ${bad}곳이 판과 달라요` : '구상 설명 이상 없음');
});
