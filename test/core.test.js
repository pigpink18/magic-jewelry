// Chạy: node --test
const test = require('node:test');
const assert = require('node:assert');
const { Game, findMatches, COLS, ROWS, MAGIC } = require('../js/core.js');

const empty = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));
const settle = (g) => { for (let i = 0; g.state === 'flash' && i < 5000; i++) g.tick(); };

test('khớp ngang, dọc, hai đường chéo; 2 viên thì không', () => {
  for (const [dr, dc, c0] of [[0, 1, 0], [1, 0, 0], [1, 1, 0], [1, -1, 5]]) {
    const b = empty();
    for (let i = 0; i < 3; i++) b[10 + dr * i][c0 + dc * i] = 2;
    assert.equal(findMatches(b).size, 3);
    b[10][c0] = 0;
    assert.equal(findMatches(b).size, 0);
  }
});

test('xóa ngọc, tính điểm và phản ứng dây chuyền', () => {
  const g = new Game();
  const B = ROWS - 1;
  // cột 0 có [2,1,1,1] từ trên xuống: xóa số 1 thì 2 rơi xuống nối với hai viên 2 ở đáy
  g.board[B] = [0, 2, 2, 0, 0, 0];
  g.board[B - 0][0] = 1; g.board[B - 1][0] = 1;
  g.piece = { x: 0, y: B - 4, cells: [3, 2, 1] };
  g.hardDrop();
  assert.equal(g.state, 'flash');
  settle(g);
  assert.equal(g.maxChain, 2);
  assert.equal(g.jewels, 6);
  assert.equal(g.score, 30 + 60);
  assert.equal(g.board[B][0], 3);
});

test('ngọc phép xóa mọi viên cùng màu bên dưới', () => {
  const g = new Game();
  const B = ROWS - 1;
  g.board[B] = [4, 5, 4, 0, 5, 4];
  g.piece = { x: 0, y: B - 3, cells: [MAGIC, MAGIC, MAGIC] };
  g.hardDrop(); settle(g);
  assert.deepEqual(g.board[B], [0, 5, 0, 0, 5, 0]);
  assert.equal(g.jewels, 3);
});

test('50 viên thì lên màn và khối sau là ngọc phép', () => {
  const g = new Game();
  g.jewels = 48;
  g.piece = { x: 0, y: ROWS - 3, cells: [1, 1, 1] };
  g.hardDrop(); settle(g);
  assert.equal(g.level, 1);
  assert.equal(g.next[0], MAGIC);
});

test('chơi ngẫu nhiên 300 ván: không lỗi, luôn kết thúc, không có viên lơ lửng', () => {
  let s = 7;
  const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) {
    const g = new Game({ rng, level: n % 12 });
    let i = 0;
    for (; g.state !== 'over' && i < 400000; i++) {
      const a = rng();
      if (a < 0.1) g.move(-1); else if (a < 0.2) g.move(1); else if (a < 0.25) g.rotate(); else if (a < 0.27) g.hardDrop();
      g.tick(a > 0.8);
      if (g.state === 'play') {
        for (let c = 0; c < COLS; c++) for (let r = 1; r < ROWS; r++) assert.ok(!(g.board[r - 1][c] && !g.board[r][c]));
        assert.equal(findMatches(g.board).size, 0);
      }
    }
    assert.equal(g.state, 'over');
  }
});

test('nhạc: mọi ô nhịp đủ phách và có hợp âm', () => {
  const { SONGS, parse } = require('../js/songs.js');
  assert.equal(SONGS.length, 8);
  for (const s of SONGS) {
    const { bars, chords } = parse(s);
    assert.equal(bars.length, chords.length, s.title);
    bars.forEach((b, i) => {
      assert.equal(b.len, s.bar, `${s.title} ô nhịp ${i + 1}`);
      b.notes.forEach((n) => assert.ok(n.midi >= 55 && n.midi <= 90));
    });
  }
});
