// Luật chơi Magic Jewelry (không phụ thuộc DOM, chạy được cả trong Node để test).
(function (root) {
  const COLS = 6;
  const HIDDEN = 3;            // 3 hàng ẩn phía trên miệng giếng
  const ROWS = 13 + HIDDEN;
  const COLORS = 6;            // ô: 0 = trống, 1..6 = màu ngọc
  const MAGIC = 7;             // ngọc phép
  const JEWELS_PER_LEVEL = 50;
  const FLASH_FRAMES = 34;
  const SPAWN_COL = 3;
  const MIN_LOCK_FRAMES = 18;

  // Số khung hình (60fps) cho mỗi lần rơi 1 ô.
  function gravityFrames(level) {
    const table = [46, 38, 31, 25, 20, 16, 13, 10, 8, 7, 6, 5];
    return table[Math.min(level, table.length - 1)];
  }

  function findMatches(board) {
    const hit = new Set();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = board[r][c];
        if (!v || v === MAGIC) continue;
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const cells = [];
          let y = r, x = c;
          while (y < ROWS && x >= 0 && x < COLS && board[y][x] === v) {
            cells.push(y * COLS + x);
            y += dr; x += dc;
          }
          if (cells.length >= 3) cells.forEach((k) => hit.add(k));
        }
      }
    }
    return hit;
  }

  function collapse(board) {
    for (let c = 0; c < COLS; c++) {
      let w = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        const v = board[r][c];
        if (!v) continue;
        board[r][c] = 0;
        board[w--][c] = v;
      }
    }
  }

  class Game {
    constructor({ level = 0, rng = Math.random } = {}) {
      this.rng = rng;
      this.startLevel = level;
      this.level = level;
      this.score = 0;
      this.jewels = 0;
      this.maxChain = 0;
      this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
      this.state = 'play';     // play | flash | over
      this.marked = new Set();
      this.chain = 0;
      this.timer = 0;
      this.magicDue = false;
      this.events = [];
      this.next = this.makeCells();
      this.spawn();
    }

    makeCells() {
      if (this.magicDue) {
        this.magicDue = false;
        return [MAGIC, MAGIC, MAGIC];
      }
      return [0, 0, 0].map(() => 1 + Math.floor(this.rng() * COLORS));
    }

    spawn() {
      this.piece = { x: SPAWN_COL, y: 0, cells: this.next };
      if (this.fits(SPAWN_COL, 1)) this.piece.y = 1;
      this.next = this.makeCells();
      this.chain = 0;
      this.timer = 0;
      this.state = 'play';
    }

    fits(x, y) {
      if (x < 0 || x >= COLS || y + 2 >= ROWS) return false;
      for (let i = 0; i < 3; i++) if (this.board[y + i][x]) return false;
      return true;
    }

    move(dx) {
      if (this.state !== 'play' || !this.fits(this.piece.x + dx, this.piece.y)) return false;
      this.piece.x += dx;
      this.events.push({ type: 'move' });
      return true;
    }

    rotate() {
      if (this.state !== 'play') return;
      const c = this.piece.cells;
      this.piece.cells = [c[2], c[0], c[1]];
      this.events.push({ type: 'rotate' });
    }

    landingRow() {
      let y = this.piece.y;
      while (this.fits(this.piece.x, y + 1)) y++;
      return y;
    }

    hardDrop() {
      if (this.state !== 'play') return;
      const y = this.landingRow();
      this.score += y - this.piece.y;
      this.piece.y = y;
      this.lock();
    }

    // Tiến 1 khung hình; down = đang giữ phím xuống.
    tick(down = false) {
      if (this.state === 'over') return;
      if (this.state === 'flash') {
        if (++this.timer >= FLASH_FRAMES) this.clearMarked();
        return;
      }
      this.timer++;
      const g = gravityFrames(this.level);
      if (this.fits(this.piece.x, this.piece.y + 1)) {
        if (this.timer >= (down ? Math.min(3, g) : g)) {
          this.piece.y++;
          this.timer = 0;
          if (down) this.score++;
        }
      } else if (this.timer >= (down ? 6 : Math.max(MIN_LOCK_FRAMES, g))) {
        this.lock();
      }
    }

    lock() {
      const { x, y, cells } = this.piece;
      cells.forEach((v, i) => { this.board[y + i][x] = v; });
      this.piece = null;
      this.events.push({ type: 'land' });
      if (cells[0] === MAGIC) {
        const target = y + 3 < ROWS ? this.board[y + 3][x] : 0;
        const hit = new Set();
        this.board.forEach((row, r) => row.forEach((v, c) => {
          if (v === MAGIC || (target && v === target)) hit.add(r * COLS + c);
        }));
        this.mark(hit, true);
      } else {
        this.resolve();
      }
    }

    resolve() {
      const hit = findMatches(this.board);
      if (hit.size) return this.mark(hit, false);
      if (this.board.slice(0, HIDDEN).some((row) => row.some(Boolean))) {
        this.state = 'over';
        this.events.push({ type: 'over' });
        return;
      }
      this.spawn();
    }

    mark(hit, magic) {
      this.marked = hit;
      this.chain++;
      this.maxChain = Math.max(this.maxChain, this.chain);
      this.state = 'flash';
      this.timer = 0;
      this.events.push({ type: magic ? 'magic' : 'match', chain: this.chain });
    }

    clearMarked() {
      let n = 0;
      for (const k of this.marked) {
        const r = Math.floor(k / COLS), c = k % COLS;
        if (this.board[r][c] !== MAGIC) n++;
        this.board[r][c] = 0;
      }
      this.marked = new Set();
      this.score += n * 10 * this.chain * (this.level + 1);
      this.jewels += n;
      const lv = this.startLevel + Math.floor(this.jewels / JEWELS_PER_LEVEL);
      if (lv > this.level) {
        this.level = lv;
        this.magicDue = true;  // thưởng một khối ngọc phép mỗi khi lên màn
        this.events.push({ type: 'level', level: lv });
      }
      collapse(this.board);
      this.resolve();
    }

    takeEvents() {
      const e = this.events;
      this.events = [];
      return e;
    }
  }

  const api = { Game, findMatches, collapse, gravityFrames, COLS, ROWS, HIDDEN, MAGIC, JEWELS_PER_LEVEL };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
