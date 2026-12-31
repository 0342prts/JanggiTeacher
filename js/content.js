/* 수업 내용. 한 수업은 2~4분, 순서는 늘 같다: 짧은 설명 → 직접 해 보기 → 도움 없이 확인.
 * 걸음(step) 종류
 *  say   읽고 넘어가기          tap   판에서 고르기 {ok:[칸]}
 *  stars 별 모으기 {at, stars, par}   all   갈 수 있는 칸 모두 고르기 {at}
 *  move  수 찾기 {ok:[수]} 또는 {goal:'mate'|'check'}   quiz  보기 고르기 {opts, ans}
 *  bank  문제 은행에서 {types, n}   line  정석 따라 두기 {book, ask}   battle 작은 대국 */
'use strict';
const pos = (s) => { const g = {}; s.split(' ').forEach((x) => { g[x.slice(1)] = x[0]; }); return g; };
const fenOf = (s) => J.toFen(pos(s), 'cho');
const START = 'Ra1 Nb1 Bc1 Ad1 Af1 Ng1 Bh1 Ri1 Ke2 Cb3 Ch3 Pa4 Pc4 Pe4 Pg4 Pi4 ra10 nb10 bc10 ad10 af10 ng10 bh10 ri10 ke9 cb8 ch8 pa7 pc7 pe7 pg7 pi7';

const COURSE = [
  { id: 'c1', name: '기물과 친해지기', sub: '일곱 가지 기물의 길을 손으로 익혀요', lessons: [
    { id: 'board', name: '장기판과 목표', min: 2, steps: [
      { t: 'say', pos: START, text: '파란 쪽이 초, 빨간 쪽이 한이에요. 여기서는 아래쪽 파란 초가 내 편이에요. 초가 먼저 둬요.' },
      { t: 'tap', pos: START, text: '목표는 상대 궁을 꼼짝 못 하게 만드는 것. 빨간 궁을 찾아 눌러 보세요.', ok: ['e9'], yes: '맞아요. 이 궁이 도망갈 곳이 없어지면 이깁니다.', no: '가운데 위쪽, X자 선이 그어진 네모 안에서 가장 큰 기물이에요.' },
      { t: 'tap', pos: START, text: '이번에는 내 차를 눌러 보세요. 가장 힘센 기물이에요.', ok: ['a1', 'i1'], yes: '좋아요. 차는 양쪽 구석에서 출발해요.', no: '맨 아랫줄 양쪽 구석을 보세요. 파란 ‘차’예요.' },
      { t: 'tap', pos: START, text: '이번엔 내 포를 눌러 보세요.', ok: ['b3', 'h3'], yes: '맞아요. 포는 다른 기물을 뛰어넘는 특별한 기물이에요.', no: '아래에서 셋째 줄에 혼자 떨어져 있는 두 기물이에요.' },
      { t: 'tap', pos: START, text: '마지막으로 내 마를 눌러 보세요.', ok: ['b1', 'g1'], yes: '벌써 다 찾았네요. 실제 장기 기물에는 한자가 쓰여 있어요. 익숙해지면 설정에서 한자로 바꿔 보세요.', no: '맨 아랫줄에 있어요. 파란 ‘마’를 찾아보세요.' },
    ] },
    { id: 'rook', name: '차 — 곧게 끝까지', min: 2, steps: [
      { t: 'stars', at: 'e4', piece: 'R', stars: ['e8', 'b8'], par: 2, text: '차는 가로세로로 원하는 만큼 가요. 먼저 차를 누르고, 점이 찍힌 칸 중에서 갈 곳을 누르세요. 별을 모두 모으면 돼요.' },
      { t: 'stars', at: 'b2', piece: 'R', extra: 'Pb5 Pf2', stars: ['h6', 'd4'], par: 4, text: '다른 기물을 뛰어넘지는 못해요. 내 졸을 피해 별을 모으세요.' },
      { t: 'all', at: 'd5', piece: 'R', extra: 'Pd7 pg5', text: '이 차가 갈 수 있는 칸을 모두 누르세요. 상대 기물이 있는 칸은 잡으면서 갈 수 있어요.' },
    ] },
    { id: 'pawn', name: '졸 — 앞과 옆, 후퇴는 없다', min: 2, steps: [
      { t: 'stars', at: 'c4', piece: 'P', stars: ['c6', 'e6'], par: 4, text: '졸은 앞이나 옆으로 한 칸씩 가요. 별을 모으세요.' },
      { t: 'tap', pos: 'Pe5', text: '이 졸이 갈 수 없는 칸은 어디일까요?', marks: ['e6', 'd5', 'f5', 'e4'], ok: ['e4'], yes: '맞아요. 졸은 뒤로 못 가요. 그래서 함부로 전진하면 돌아올 수 없어요.', no: '그 칸은 갈 수 있어요. 졸은 앞과 옆으로 움직여요.' },
      { t: 'all', at: 'g6', piece: 'P', extra: 'pg7 Pf6', text: '갈 수 있는 칸을 모두 누르세요. 내 기물이 있는 칸에는 못 가요.' },
    ] },
    { id: 'horse', name: '마 — 한 칸 곧게, 한 칸 비스듬히', min: 3, steps: [
      { t: 'say', pos: 'Ne5', show: 'e5', text: '마는 곧게 한 칸 간 다음, 같은 방향으로 비스듬히 한 칸 더 가요. 갈 수 있는 칸은 최대 여덟 곳이에요.' },
      { t: 'stars', at: 'b1', piece: 'N', stars: ['c3', 'd5'], par: 2, text: '마로 별을 모으세요.' },
      { t: 'say', pos: 'Ne5 Pe6 pd5', show: 'e5', text: '곧게 가는 첫 칸에 다른 기물이 있으면 그쪽으로는 못 가요. 이 첫 칸을 ‘멱’이라고 해요. 여기서는 위와 왼쪽 멱이 막혀서 네 곳만 남았어요.' },
      { t: 'all', at: 'd4', piece: 'N', extra: 'Pd5', text: '마 바로 위 칸(멱)에 졸이 있어요. 이 마가 갈 수 있는 칸을 모두 누르세요.' },
      { t: 'stars', at: 'g1', piece: 'N', extra: 'Pg2', stars: ['e2', 'f4', 'g6'], par: 3, text: '멱을 피해 별 셋을 모으세요.' },
    ] },
    { id: 'elephant', name: '상 — 더 멀리 뛰는 마', min: 3, steps: [
      { t: 'say', pos: 'Be5', show: 'e5', text: '상은 곧게 한 칸, 그다음 비스듬히 두 칸 가요. 마보다 한 걸음 더 멀리 간다고 생각하세요.' },
      { t: 'stars', at: 'c1', piece: 'B', stars: ['e4', 'g7'], par: 2, text: '상으로 별을 모으세요.' },
      { t: 'say', pos: 'Be5 Pe6 pg6', show: 'e5', text: '상은 지나가는 두 칸이 모두 비어 있어야 해요. 여기서는 바로 위 칸에 졸이 있어 위쪽 두 곳을 못 가요. 또 오른쪽으로 한 칸 간 뒤 비스듬히 올라가는 길 중간에 병이 있어 그쪽 한 곳도 못 가요. 그래서 다섯 곳만 남았어요.' },
      { t: 'all', at: 'e4', piece: 'B', extra: 'pf6', text: '이번에는 직접 해 보세요. 길 중간에 병이 하나 있어요. 이 상이 갈 수 있는 칸을 모두 누르세요.' },
    ] },
    { id: 'cannon', name: '포 — 하나를 뛰어넘어야', min: 4, steps: [
      { t: 'say', pos: 'Cb3 Pb5', show: 'b3', text: '포는 곧은 줄에서 기물 하나를 꼭 뛰어넘어야 움직여요. 넘는 기물을 ‘다리’라고 불러요. 다리가 없는 방향으로는 한 칸도 못 가요.' },
      { t: 'stars', at: 'b3', piece: 'C', extra: 'Pb5 Pe8', stars: ['b8', 'g8'], par: 2, text: '다리를 넘어 별을 모으세요.' },
      { t: 'say', pos: 'Cb3 cb5 Pe3 ch3', show: 'b3', text: '포에는 금지가 두 가지 있어요. 포는 포를 넘지 못해요(위쪽은 빨간 포라서 못 넘어요). 그리고 포는 포를 잡지 못해요(오른쪽 졸은 넘지만, 그 너머 빨간 포는 못 잡아요).' },
      { t: 'all', at: 'd4', piece: 'C', extra: 'Pd6 pd9 Ca4 Pf4 ci4', text: '갈 수 있는 칸을 모두 누르세요. 졸은 다리가 되지만 포는 다리가 못 돼요. 그리고 다리 너머에 있는 상대 포는 잡지 못해요.' },
      { t: 'tap', pos: 'Ce2 Pe5 ce8 Pb2 pa2', text: '이 포가 잡을 수 있는 상대 기물은 어느 것일까요?', ok: ['a2'], yes: '맞아요. 졸을 넘어 병을 잡아요. 위쪽은 포끼리라 잡지 못해요.', no: '포는 다리 하나를 넘어서 잡아요. 그리고 포는 포를 잡을 수 없어요.' },
    ] },
    { id: 'palace', name: '궁과 사 — 궁성 안의 길', min: 3, steps: [
      { t: 'say', pos: 'Ke2 Ad1 Af1', show: 'e2', text: 'X자 선이 있는 네모가 궁성이에요. 궁과 사는 이 안에서만, 선을 따라 한 칸씩 움직여요.' },
      { t: 'all', at: 'd1', piece: 'A', extra: 'Kd2', text: '이 사가 갈 수 있는 칸을 모두 누르세요. 대각선 길을 잊지 마세요.' },
      { t: 'all', at: 'e1', piece: 'K', extra: '', text: '이 궁이 갈 수 있는 칸을 모두 누르세요. 여기에는 대각선이 그어져 있지 않아요.' },
      { t: 'say', pos: 'Rd8 Ke2', show: 'd8', text: '궁성의 대각선은 차·포·졸도 탈 수 있어요. 차는 구석에서 맞은편 구석까지 한 번에 가요.' },
      { t: 'stars', at: 'd8', piece: 'R', stars: ['f10', 'e9'], par: 2, text: '대각선 길로 별을 모으세요.' },
    ] },
    { id: 'mix1', name: '확인: 섞어서 떠올리기', min: 4, check: true, steps: [
      { t: 'all', at: 'f5', piece: 'N', extra: 'pf6 Pg5', text: '이 마가 갈 수 있는 칸을 모두 누르세요.' },
      { t: 'all', at: 'c3', piece: 'C', extra: 'Pc5 pc8 pf3 Cc2', text: '이 포가 갈 수 있는 칸을 모두 누르세요.' },
      { t: 'all', at: 'e8', piece: 'P', extra: 'kf9', text: '상대 궁성에 들어간 졸이에요. 갈 수 있는 칸을 모두 누르세요.' },
      { t: 'all', at: 'g4', piece: 'B', extra: 'Pg5 ph4', text: '이 상이 갈 수 있는 칸을 모두 누르세요.' },
      { t: 'all', at: 'd3', piece: 'R', extra: 'Kd1 pd6 Pb3', text: '궁성 구석에 있는 차예요. 갈 수 있는 칸을 모두 누르세요.' },
    ] },
  ] },
  { id: 'c2', name: '잡고 지키기', sub: '공짜를 줍고, 공짜를 주지 않기', lessons: [
    { id: 'value', name: '기물의 값', min: 2, steps: [
      { t: 'say', pos: 'Ra5 Cb5 Nd5 Bf5 Ah5 Pi5', labels: { a5: 13, b5: 7, d5: 5, f5: 3, h5: 3, i5: 2 }, text: '기물마다 점수가 있어요. 차 13, 포 7, 마 5, 상 3, 사 3, 졸 2. 바꿔도 되는지 셈할 때 씁니다.' },
      { t: 'move', pos: 'Ke2 kd9 Rc4 pc8 ng4', text: '차로 둘 중 하나를 잡을 수 있어요. 더 비싼 쪽을 잡으세요.', ok: ['c4g4'], no: '병은 2점, 마는 5점이에요.' },
      { t: 'quiz', text: '내 마로 상대 포를 잡고, 그 마를 되잡혔어요. 손익은?', opts: ['2점 이득', '2점 손해', '똑같다'], ans: 0, why: '7점을 얻고 5점을 잃었으니 2점 이득이에요.' },
      { t: 'quiz', text: '내 차로 상대 마를 잡았는데 차가 되잡혔어요. 손익은?', opts: ['5점 이득', '똑같다', '8점 손해'], ans: 2, why: '5점을 얻고 13점을 잃었어요. 비싼 기물로 지켜진 싼 기물을 잡으면 손해예요.' },
    ] },
    { id: 'free', name: '공짜 기물 찾기', min: 3, steps: [
      { t: 'say', pos: 'Ke1 kd9 Rb4 nb8 bg4 pg7 rg8', arrows: ['b4b8', 'b4g4'], text: '차가 마도 상도 잡을 수 있어요. 그런데 상 뒤에는… 병이 있지만 뒤로 못 와요. 되잡을 수 있는 기물이 있는지 꼭 확인하세요.' , skip: true },
      { t: 'move', pos: 'Ke1 kd9 Rb4 nb8 rb10 bf4', text: '하나는 되잡히고, 하나는 공짜예요. 공짜 기물을 잡으세요.', ok: ['b4f4'], no: '그 마는 뒤의 차가 지키고 있어요. 13점짜리 차를 5점짜리 마와 바꾸게 돼요.' },
      { t: 'move', pos: 'Ke1 kd9 Ne4 pd6 pc6 cf6 af10', text: '마로 공짜 기물을 잡으세요. 옆에 있는 병도 지켜 줍니다.', ok: ['e4f6'], no: '그 병은 옆 병이 지키고 있어요. 붙어 있는 병끼리는 서로 지켜요.' },
      { t: 'move', pos: 'Ke1 kd9 Ch2 Ph5 nh8 Pc2 pa2', text: '포로 가장 큰 공짜를 잡으세요.', ok: ['h2h8'], no: '더 비싼 기물이 있어요. 다리를 넘어 위쪽을 보세요.' },
      { t: 'bank', types: ['free'], n: 3, text: '이제 실전 장면이에요. 공짜 기물을 찾아 잡으세요.' },
    ] },
    { id: 'escape', name: '노림받는 기물 구하기', min: 3, steps: [
      { t: 'tap', pos: 'Ke1 kd9 Re4 Nb3 Pg4 rb8 pe7', text: '상대 차가 다음 수에 내 기물 하나를 잡으려고 해요. 이렇게 잡으려고 겨누는 것을 ‘노림’이라고 해요. 무엇을 노릴까요?', ok: ['b3'], yes: '맞아요. 세로줄로 마를 겨누고 있어요.', no: '빨간 차에서 곧게 선을 그어 보세요.' },
      { t: 'say', pos: 'Ke1 kd9 Re4 Nb3 Pg4 rb8 pe7', arrows: ['b8b3!'], text: '구하는 방법은 세 가지예요. 피하기, 다른 기물로 지키기, 사이를 막기. 지키면 상대는 13점 차를 5점 마와 바꿔야 하니 못 잡아요.' },
      { t: 'move', pos: 'Ke1 kd9 Re4 Nb3 Pg4 rb8 pe7', arrows: ['b8b3!'], text: '차로 마를 지켜 주세요.', ok: ['e4b4', 'e4e3'], goalNote: 'guard', no: '차가 마와 같은 줄에 서면서 사이가 비어 있어야 지킬 수 있어요.' },
      { t: 'bank', types: ['def'], n: 2, text: '실전 장면이에요. 빨간 화살표가 상대의 노림이에요. 손해를 막는 가장 좋은 수를 찾으세요.', showThreat: true },
    ] },
    { id: 'mini1', name: '작은 대국: 차 대 병 셋', min: 3, steps: [
      { t: 'battle', pos: 'Ke1 Ae2 Rb3 kd10 pc6 pf6 ph7', goal: 'pawns', limit: 18, text: '차 하나로 병 셋을 모두 잡으세요. 18수 안에 해내면 성공! 차를 공짜로 주지 않게 조심하세요.' },
    ] },
  ] },
  { id: 'c3', name: '장군과 외통', sub: '이기는 마지막 한 수', lessons: [
    { id: 'check', name: '장군과 멍군', min: 3, steps: [
      { t: 'say', pos: 'Ke1 Re4 kf9 ab5', arrows: ['e4f4'], skip: true, text: '' },
      { t: 'move', pos: 'Ke1 Ra4 kf9 ce9', text: '다음에 궁을 잡겠다고 겨누는 것이 장군이에요. 차로 장군을 불러 보세요.', goal: 'check', no: '차가 궁과 같은 줄에 서거나 궁을 바로 겨눠야 해요.' },
      { t: 'say', pos: 'Ke1 Rc5 Af1 re8 kd9', arrows: ['e8e1!'], text: '반대로 내가 장군을 받으면 반드시 벗어나야 해요(멍군). 방법은 피하기, 막기, 장군 부른 기물 잡기예요.' },
      { t: 'move', pos: 'Ke1 Rc8 re8 kd10 Af1', arrows: ['e8e1!'], text: '장군이에요! 가장 좋은 멍군은 장군 부른 기물을 잡는 거예요.', ok: ['c8e8'], no: '막기는 했지만, 차를 공짜로 잡을 수 있는 기회였어요.' },
      { t: 'move', pos: 'Ke1 Nb2 re8 kd10 pd4 pf4', arrows: ['e8e1!'], text: '이번엔 잡을 수가 없어요. 장군을 벗어나 보세요.', goal: 'evade', no: '아직 장군이에요.' },
    ] },
    { id: 'mate1', name: '외통 — 도망갈 칸 없애기', min: 4, steps: [
      { t: 'say', pos: 'Ke2 Ra10 Rb9 kf10', arrows: ['a10f10'], sel: 'mate', text: '장군을 불렀는데 피할 곳도, 막을 곳도, 잡을 수도 없으면 외통. 게임 끝이에요. 여기서는 차 하나가 장군을 부르고, 다른 차가 옆줄을 막고 있어요.' },
      { t: 'move', pos: 'Ke2 Ra8 Rb9 kf10', text: '한 수로 외통을 만드세요.', goal: 'mate', no: '장군을 부르면서 궁이 내려올 줄도 막고 있어야 해요.' },
      { t: 'move', pos: 'Kf1 Ra5 Pd8 kd10', text: '졸이 궁성에 들어가 있어요. 한 수 외통을 찾으세요.', goal: 'mate', no: '궁이 갈 칸을 하나씩 손가락으로 짚어 보세요.' },
      { t: 'bank', types: ['m1'], n: 3, text: '실전 장면이에요. 한 수로 외통을 만드세요.' },
    ] },
    { id: 'mate1b', name: '외통 연습: 여러 기물로', min: 4, steps: [
      { t: 'bank', types: ['m1'], n: 5, skip: 3, text: '힌트 없이 도전! 한 수 외통을 찾으세요.' },
    ] },
    { id: 'rules', name: '빅장, 한수쉼, 점수', min: 2, steps: [
      { t: 'say', pos: 'Ke2 ke9 Ra4 rb7', arrows: ['e2e9'], text: '두 궁이 사이에 아무것도 없이 마주 보면 빅장이에요. 받은 쪽은 피할 수 있고, 피하지 않으면 그대로 비기거나 점수로 승부를 가려요.' },
      { t: 'say', pos: START, text: '장기는 둘 만한 수가 없을 때 한 수 쉴 수 있어요. 양쪽이 연달아 쉬면 남은 기물 점수로 승부를 정합니다. 한은 나중에 두는 대신 덤 1.5점을 받아요. (빅장과 점수 규정은 대회나 앱마다 조금씩 달라요.)' },
      { t: 'quiz', text: '양쪽이 연달아 쉬었어요. 초 30점, 한 29점이면 누가 이길까요?', opts: ['초', '한', '비김'], ans: 1, why: '한은 덤 1.5점을 더해 30.5점이에요.' },
    ] },
    { id: 'mini2', name: '작은 대국: 두 차로 외통', min: 4, steps: [
      { t: 'battle', pos: 'Ke1 Ae2 Ra3 Rh3 kd9 ad10 ae9', goal: 'mate', limit: 20, text: '두 차로 궁을 외통으로 몰아 보세요. 20수 안에 해내면 성공! 배운 모양(한 차는 장군, 한 차는 옆줄)을 떠올리세요.' },
    ] },
  ] },
  { id: 'c4', name: '이득 보는 기술', sub: '한 수로 두 가지 일을 하기', lessons: [
    { id: 'fork', name: '양걸이 — 한 번에 둘 노리기', min: 4, steps: [
      { t: 'say', pos: 'Ke1 kf10 Ne6 rd8 cf8', arrows: ['e6d8', 'e6f8'], text: '한 기물이 두 개를 동시에 노리면 상대는 하나밖에 못 구해요. 이것이 양걸이예요.' },
      { t: 'move', pos: 'Ke1 kf10 Ng5 rd8 cf8 pi7', text: '마로 차와 포를 동시에 노리세요.', ok: ['g5e6'], no: '마가 다음에 갈 수 있는 칸 두 곳에 상대 기물이 있어야 해요.' },
      { t: 'move', pos: 'Kd1 kd10 Ra4 na9 cg5', text: '차로 장군을 부르면서… 가 아니라, 이번엔 그냥 공짜를 찾으세요.', ok: ['a4a9'], skip: true },
      { t: 'bank', types: ['fork'], n: 3, text: '실전 장면이에요. 두 가지를 한꺼번에 노리는 수를 찾으세요.' },
    ] },
    { id: 'chk', name: '장군 부르며 잡기', min: 4, steps: [
      { t: 'say', pos: 'Ke1 kd9 Rh4 nh10 pa7', arrows: ['h4h9'], text: '장군을 부르면 상대는 장군부터 벗어나야 해요. 그래서 장군과 노림을 합치면 기물을 그냥 얻는 일이 많아요. 여기서 차가 올라가면 장군이면서 위쪽 마도 노려요.' },
      { t: 'move', pos: 'Ke1 kd9 Rh4 rd4 ad10 pa7', text: '장군이면서 상대 차를 잡는 수가 있어요.', ok: ['h4d4'], no: '차는 가로로도 달려요.' },
      { t: 'bank', types: ['chk'], n: 3, text: '실전 장면이에요. 장군을 이용해 이득을 보세요.' },
    ] },
    { id: 'mate2', name: '두 수 외통', min: 5, steps: [
      { t: 'say', pos: 'Ke2 Ra7 Rb6 kf10', arrows: ['a7a9'], text: '한 수 외통이 없다면, 먼저 도망갈 길을 막거나 장군으로 몰아 보세요. “장군 → 상대가 피함 → 외통” 순서로 머릿속에서 둬 봅니다.' },
      { t: 'bank', types: ['m2'], n: 3, text: '두 수 안에 외통을 만드세요. 첫 수를 두면 상대가 응수해요.' },
    ] },
  ] },
  { id: 'c5', name: '포진과 첫 열 수', sub: '시작을 자신 있게', lessons: [
    { id: 'setup', name: '상차림 네 가지', min: 4, steps: [
      { t: 'say', setup: ['masang', 'sangma'], text: '대국 전에 마와 상의 자리를 정해요. 이것이 상차림이에요. 내 쪽에서 볼 때 왼쪽부터 읽어 이름을 붙여요. 지금 아래쪽 초는 ‘마상마상’이에요.' },
      { t: 'say', setup: ['masang', 'sangma'], text: '마상마상과 상마상마는 ‘귀마’예요. 상이 어느 쪽 안쪽에 있느냐에 따라 마상마상을 ‘오른상’, 상마상마를 ‘왼상’이라고도 불러요. 안쪽 마가 궁성 모서리(귀)로 올라와 궁을 지키고, 바깥쪽 마는 싸우러 나가요. 지키는 힘과 싸우는 힘이 고르게 있어서 가장 많이 써요.' },
      { t: 'say', setup: ['an', 'sangma'], text: '마상상마는 ‘원앙마’예요(상이 안쪽에 모여 ‘안상’이라고도 해요). 바깥에서 출발한 두 마가 가운데로 모여 서로를 지켜요. 가운데가 단단한 대신, 궁 곁을 지키는 마가 없어서 사와 포로 궁을 따로 챙겨야 해요.' },
      { t: 'say', setup: ['ba', 'sangma'], text: '상마마상은 ‘양귀마’예요(상이 바깥에 있어 ‘바깥상’이라고도 해요). 두 마가 모두 궁성 모서리로 올라와 궁을 지켜요. 수비는 튼튼하지만 싸우러 나갈 기물이 적어서, AI 분석으로는 다른 차림보다 조금 불리하게 나와요.' },
      { t: 'say', setup: ['masang', 'masang'], text: '둘 다 귀마일 때는 상끼리의 위치도 봐요. 내 상과 상대 상이 같은 줄에서 마주 보면 ‘맞상’, 어긋나 있으면 ‘엇상’이에요. 지금은 같은 줄에서 마주 보니 맞상이에요. 맞상과 엇상은 초반 흐름이 달라서 정석도 따로 있어요.' },
      { t: 'quiz', setup: ['ba', 'sangma'], text: '아래쪽 초의 상차림 이름은?', opts: ['마상상마 (원앙마)', '상마마상 (양귀마)', '마상마상 (귀마)'], ans: 1, why: '왼쪽부터 상·마·마·상이에요. 두 마가 안쪽에 있어 둘 다 궁성 모서리로 올라가요.', no: '아래쪽 줄을 왼쪽부터 읽어 보세요.' },
      { t: 'quiz', setup: ['an', 'masang'], text: '이번 초의 상차림은?', opts: ['마상상마 (원앙마)', '상마상마 (귀마)', '상마마상 (양귀마)'], ans: 0, why: '왼쪽부터 마·상·상·마예요. 바깥의 두 마가 가운데로 모여요.', no: '아래쪽 줄을 왼쪽부터 읽어 보세요.' },
      { t: 'quiz', setup: ['sangma', 'masang'], text: '둘 다 귀마예요. 상끼리는 맞상일까요, 엇상일까요?', opts: ['맞상', '엇상'], ans: 1, why: '내 상은 왼쪽에서 둘째·일곱째 줄, 상대 상은 셋째·여덟째 줄이라 어긋나 있어요.', no: '내 상이 있는 줄을 따라 위로 올라가 보세요. 그 줄에 상대 상이 있나요?' },
      { t: 'say', setup: ['masang', 'masang'], text: '무엇을 고를까요? 처음에는 귀마 하나만 정해서 계속 두세요. 같은 차림을 되풀이해야 초반의 길이 몸에 익어요. 다음 수업부터 귀마의 정석을 배워요.' },
    ] },
    { id: 'plan', name: '첫 열 수에 할 일', min: 3, steps: [
      { t: 'move', setup: ['masang', 'sangma'], text: '할 일 하나, 차길 열기. 구석의 졸을 옆으로 비켜 차가 나갈 길을 만드세요.', ok: ['a4b4', 'i4h4'], no: '맨 가장자리 졸을 안쪽으로 한 칸 옮겨 보세요.' },
      { t: 'move', setup: ['masang', 'sangma'], text: '할 일 둘, 마를 내보내기. 마를 앞으로 꺼내 보세요.', ok: ['b1c3', 'g1f3', 'b1a3'], no: '첫 줄의 마를 눌러 갈 수 있는 칸을 보세요.' },
      { t: 'say', setup: ['masang', 'sangma'], arrows: ['e2e1'], text: '할 일 셋, 궁을 안전하게. 궁을 한 칸 내리고 사를 붙이면 단단해져요. 이 세 가지를 먼저 하고, 싸움은 그다음이에요.' },
      { t: 'quiz', text: '초반에 가장 나중에 해도 되는 일은?', opts: ['차가 나갈 길 만들기', '졸을 상대 진영까지 밀기', '마를 싸움터로 내보내기'], ans: 1, why: '졸은 뒤로 못 가요. 기물이 다 나온 뒤에 밀어도 늦지 않아요.' },
    ] },
    { id: 'lineA', name: '정석 A: 귀마 맞상', min: 5, steps: [
      { t: 'line', book: 'A', plies: 12, text: '귀마끼리 상이 마주 보는 맞상이에요. 양쪽 다 차길을 열고, 마를 내보내 포의 다리를 놓고, 궁을 내려 사를 붙이는 순서로 자리를 잡아요. 이 수순은 센 AI가 양쪽 모두에게 좋다고 본 진행에서 골랐어요. 전해 오는 책의 정석과는 다를 수 있으니, 수마다 무슨 일을 하는지에 눈을 두세요.' },
      { t: 'line', book: 'A', plies: 12, ask: true, text: '이번엔 화살표 없이 떠올려 보세요. 막히면 힌트를 누르면 돼요.' },
    ] },
    { id: 'lineB', name: '정석 B: 귀마 엇상', min: 5, steps: [
      { t: 'line', book: 'B', plies: 12, text: '상의 방향이 서로 어긋난 엇상이에요. 상이 일찍 나가 가운데에서 맞바꾸는 흐름이 나와요. 센 AI가 고른 진행이에요. 화살표대로 두며 수마다 무슨 일을 하는지 보세요.' },
      { t: 'line', book: 'B', plies: 12, ask: true, text: '화살표 없이 떠올려 보세요.' },
    ] },
    { id: 'lineC', name: '정석 C: 귀마 대 원앙마', min: 5, steps: [
      { t: 'line', book: 'C', plies: 12, text: '상대가 원앙마로 나왔어요. 원앙마는 가운데가 단단한 대신 궁 곁이 허전해요. 그래서 초는 궁성을 먼저 다듬고 면포로 가운데를 눌러요. 센 AI가 고른 진행이에요. 화살표대로 두며 수마다 이유를 읽으세요.' },
      { t: 'line', book: 'C', plies: 12, ask: true, text: '화살표 없이 떠올려 보세요.' },
    ] },
    { id: 'lineD', name: '정석 D: 원앙마 대 원앙마', min: 5, steps: [
      { t: 'line', book: 'D', plies: 12, text: '서로 원앙마로 단단한 포진이에요. 급한 싸움보다 차길과 면포, 궁성 정리를 누가 먼저 마치느냐가 중요해요. 센 AI가 고른 진행이에요. 화살표대로 두며 수마다 이유를 읽으세요.' },
      { t: 'line', book: 'D', plies: 12, ask: true, text: '화살표 없이 떠올려 보세요.' },
    ] },
  ] },
  { id: 'c6', name: '실전 감각', sub: '배운 것을 한 판에 쓰기', lessons: [
    { id: 'habit', name: '두기 전 세 가지 확인', min: 5, check: true, steps: [
      { t: 'say', pos: START, text: '두기 전에 세 가지만 물어보세요. ① 상대가 방금 무엇을 노렸나? ② 공짜나 장군이 있나? ③ 내가 두면 공짜로 잡히는 것은 없나? 실수의 대부분이 여기서 걸러져요.' },
      { t: 'bank', types: ['m1', 'free', 'def', 'fork', 'chk'], n: 6, mix: true, text: '이번엔 종류를 알려 주지 않아요. 세 가지를 확인하고 가장 좋은 수를 찾으세요.' },
    ] },
    { id: 'mate3', name: '깊이 읽기', min: 6, steps: [
      { t: 'bank', types: ['m2', 'm3'], n: 4, skip: 3, text: '두세 수 앞을 읽어 외통을 만드세요.' },
    ] },
  ] },
];

/* 원래 프로그램에 있던 교과서 정석 본선 (깊이 23) */
const BOOK = {
  A: { cho: 'RNBA1ANBR', han: 'rnba1anbr', name: '귀마 맞상', moves: 'i4h4 a7b7 b1c3 b10c8 e2e1 g10f8 f1e2 h8e8 e4d4 e7e6 d1d2 b8d8 b3d3 g7f7 e1d1 e9e10 d3f1 f10e9 h3a3 c10a7' },
  B: { cho: 'RBNA1ABNR', han: 'rnba1anbr', name: '귀마 엇상', moves: 'a4b4 g10f8 b1d4 h10f7 e4f4 f7d4 g1e4 e7d7 c4d4 h8e8 e2f2 g7h7 c1d3 e8e10 h3c3 c10e7 b4c4 c7b7 c3f3 i10g10' },
  C: { cho: 'RBNA1ABNR', han: 'rnba1abnr', name: '귀마 대 원앙마', moves: 'i4h4 b10c8 h1g3 h10g8 d1d2 e7d7 h3e3 b8e8 b1d4 e9e10 e4f4 c8e7 a4b4 h8f8 i1i5 g7g6 e2d1 i7i6 i5c5 a10a8' },
  D: { cho: 'RNBA1ABNR', han: 'rnba1abnr', name: '원앙마 대 원앙마', moves: 'a4b4 h10g8 h1g3 h8e8 h3e3 i7h7 b1c3 b10c8 e2e1 b8d8 d1e2 d8a8 a1b1 e9e10 f1f2 a7b7 b3d3 e7d7 c4c5 f10f9' },
};
for (const c of COURSE) for (const l of c.lessons) l.steps = l.steps.filter((s) => s.skip !== true);
