(function () {
  const { Game, COLS, ROWS, HIDDEN } = Core;
  const { text, gem, backdrop } = Art;
  const canvas = document.getElementById('screen');
  const ctx = canvas.getContext('2d');
  const WY = 16, CELL = 16;            // giếng 6x13 ô, cao 208 trên màn hình 240
  let touch = false, tall = false, WX = 64;   // tall: khung dọc 160x240 cho điện thoại
  const DAS = 11, ARR = 3;             // trễ / nhịp lặp khi giữ trái phải (khung hình)
  // Viền giếng (sáng, chính, tối) cho từng màn
  const BORDERS = [['#ffd0f8', '#f848c0', '#b83018'], ['#ffe8b0', '#f88820', '#a01800'], ['#c8fff8', '#20c0d0', '#085080'], ['#ffd0d0', '#e83848', '#600020'],
    ['#e0ffb0', '#40c840', '#005818'], ['#d8e8ff', '#4878f8', '#201090'], ['#fff8c0', '#e8b020', '#804000'], ['#f0d8ff', '#a050f0', '#480080']];

  let mode = 'title';           // title | play | pause | over
  let game = null, startLevel = 0, frame = 0;
  let banner = null, overAt = 0;
  let hi = 0;
  try { hi = Number(localStorage.getItem('mj-hi')) || 0; } catch { /* bị chặn lưu trữ */ }
  const held = { left: 0, right: 0, down: 0 };

  // ---- Hiệu ứng âm thanh 8-bit ----
  let ac = null, sfxOn = true;   // dùng chung AudioContext với nhạc
  function beep(freq, len, delay = 0, type = 'square', vol = 0.05) {
    if (!ac || !sfxOn) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    vol = Math.max(0.0005, vol * Music.volume / 60);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + len);
  }
  // Tiếng nhảy cao độ theo nấc như kênh xung của NES: một nốt liền, đổi tần số tức thì.
  function blip(freqs, step, vol) {
    if (!ac || !sfxOn) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), end = t + freqs.length * step;
    o.type = 'square';
    freqs.forEach((f, i) => o.frequency.setValueAtTime(f, t + i * step));
    vol *= Music.volume / 60;
    g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(vol * 0.6, end - step);
    g.gain.setValueAtTime(0, end);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(end + 0.01);
  }
  const seq = (notes, step, len) => notes.forEach((n, i) => beep(n, len, i * step, 'square', 0.16));
  function onEvent(e) {
    const th = game.level;
    switch (e.type) {
      case 'move': blip([330, 294], 0.018, 0.12); break;
      case 'rotate': blip([784, 1175, 1568], 0.028, 0.2); break;   // ngọc đổi chỗ
      case 'land': beep(90, 0.1, 0, 'triangle', 0.18); break;
      case 'match': {
        const k = Math.pow(2, Math.min(e.chain - 1, 6) * 2 / 12);
        seq([523 * k, 659 * k, 784 * k, 1047 * k], 0.06, 0.12);
        if (e.chain > 1) banner = { msg: `CHAIN ${e.chain}!`, until: frame + 50 };
        break;
      }
      case 'magic': seq([392, 523, 659, 784, 1047, 1319, 1568], 0.045, 0.15); banner = { msg: 'MAGIC!', until: frame + 50 }; break;
      case 'level':
        seq([523, 523, 784, 1047], 0.1, 0.18);
        banner = { msg: `LEVEL ${th}`, until: frame + 100 };
        Music.level(th);
        break;
      case 'over': gameOver(); break;
    }
  }

  // ---- Chuyển trạng thái ----
  function start() {
    game = new Game({ level: startLevel });
    mode = 'play';
    banner = null;
    Music.level(startLevel);
    Music.play();
  }
  function gameOver() {
    mode = 'over';
    overAt = frame;
    if (game.score > hi) {
      hi = game.score;
      try { localStorage.setItem('mj-hi', hi); } catch { /* bị chặn lưu trữ */ }
    }
    Music.pause();
    seq([392, 330, 262, 196], 0.18, 0.3);
  }
  function togglePause() {
    if (mode === 'play') { mode = 'pause'; Music.pause(); beep(660, 0.1); }
    else if (mode === 'pause') { mode = 'play'; Music.play(); beep(880, 0.1); }
  }

  function press(a) {
    ac = Music.context();
    if (ac.state === 'suspended') ac.resume();
    if (a === 'mute') {
      const m = Music.toggleMute();
      sfxOn = !m;
      document.getElementById('mute').textContent = m ? 'Bật tiếng' : 'Tắt tiếng';
      return;
    }
    if (mode === 'title') {
      if (a === 'left' || a === 'right') {
        startLevel = (startLevel + (a === 'left' ? 7 : 1)) % 8;
        beep(440, 0.05);
      } else if (a !== 'down') start();
      return;
    }
    if (mode === 'over') {
      if (frame - overAt > 40 && (a === 'start' || a === 'rotate' || a === 'drop')) { mode = 'title'; Music.level(startLevel); refresh(); }
      return;
    }
    if (a === 'start') return togglePause();
    if (mode !== 'play') return;
    if (a === 'left' || a === 'right') { held.left = held.right = 0; held[a] = 1; game.move(a === 'left' ? -1 : 1); }
    if (a === 'down') held.down = 1;
    if (a === 'rotate') game.rotate();
    if (a === 'drop') game.hardDrop();
  }
  function release(a) { if (a in held) held[a] = 0; }

  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down',
    ArrowUp: 'rotate', KeyW: 'rotate', KeyZ: 'rotate', KeyX: 'rotate', Space: 'drop',
    Enter: 'start', KeyP: 'start', Escape: 'start', KeyM: 'mute',
  };
  addEventListener('keydown', (e) => {
    const a = KEYS[e.code];
    if (!a || e.metaKey || e.ctrlKey || e.altKey) return;
    // Để Enter/Space/mũi tên hoạt động bình thường khi đang chọn nút, link, thanh âm lượng.
    if (e.target.closest && e.target.closest('button, a, input') && e.code !== 'KeyM') return;
    e.preventDefault();
    if (!e.repeat) press(a);
  });
  addEventListener('keyup', (e) => release(KEYS[e.code]));
  addEventListener('blur', () => {
    held.left = held.right = held.down = 0;
    // Bấm vào video làm game mất phím: trả focus lại cho game.
    setTimeout(() => {
      const f = document.activeElement;
      if (f && f.tagName === 'IFRAME') { f.blur(); window.focus(); }
    }, 200);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') togglePause(); });
  document.querySelectorAll('[data-act]').forEach((b) => {
    const a = b.dataset.act;
    b.addEventListener('click', (e) => { if (e.detail === 0) { press(a); release(a); } }); // kích hoạt bằng bàn phím
    if (b.closest('.dpad')) return;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(a); });
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => release(a));
  });
  // Phím chữ thập: tính hướng theo vị trí ngón tay nên có thể trượt từ hướng này sang hướng khác.
  const dpad = document.querySelector('.dpad');
  let dpadId = null, dir = null;
  function steer(d) {
    if (d === dir) return;
    if (dir) release(dir);
    dir = d;
    dpad.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.act === d));
    if (d) press(d);
  }
  function aim(e) {
    const r = dpad.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.12) return;
    // giữ hướng cũ khi ngón tay chỉ hơi chéo, tránh bấm nhầm
    const bias = dir === 'left' || dir === 'right' ? 1.4 : dir ? 1 / 1.4 : 1;
    steer(Math.abs(x) * bias > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'rotate' : 'down'));
  }
  dpad.addEventListener('pointerdown', (e) => {
    if (dpadId !== null) return;
    e.preventDefault(); dpadId = e.pointerId; dpad.setPointerCapture(dpadId); aim(e);
  });
  dpad.addEventListener('pointermove', (e) => { if (e.pointerId === dpadId) aim(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(n, (e) => { if (e.pointerId === dpadId) { dpadId = null; steer(null); } });
  canvas.addEventListener('pointerdown', () => { if (mode !== 'play') press('start'); });
  // iOS chỉ cho mở tiếng khi nhấc tay ra khỏi màn hình, không phải lúc chạm xuống.
  for (const n of ['pointerup', 'touchend', 'click']) addEventListener(n, () => Music.unlock());
  // iOS: chạm nhanh hai lần hoặc chụm hai ngón sẽ phóng to trang. Chặn trên toàn thân máy,
  // rồi tự bấm hộ các nút dùng sự kiện click (vì preventDefault cũng huỷ click).
  const body = document.querySelector('main');
  // Chặn ngay lúc chạm xuống: iOS mở kính lúp chọn chữ khi chạm hai lần rồi giữ, kể cả khi đã tắt user-select.
  body.addEventListener('touchstart', (e) => {
    if (!touch || !e.cancelable) return;
    if (document.body.classList.contains('video-on') && e.target.closest('#stage')) return; // còn cuộn xuống xem video
    e.preventDefault();
  }, { passive: false });
  body.addEventListener('touchend', (e) => {
    if (!touch || !e.cancelable) return;
    e.preventDefault();
    const b = e.target.closest('#source, #shell'), t = e.changedTouches[0];
    if (b && b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click();
  }, { passive: false });
  for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'selectstart']) document.addEventListener(n, (e) => { if (touch) e.preventDefault(); }, { passive: false });
  addEventListener('contextmenu', (e) => { if (touch) e.preventDefault(); });
  // Kiểu vỏ máy trên điện thoại
  const SHELLS = [['tim', 'tím'], ['xanh', 'xanh'], ['khoi', 'khói'], ['trong', 'trong'], ['xam', 'xám']];
  const shellBtn = document.getElementById('shell');
  function setShell(n) {
    const [id, name] = SHELLS[n];
    document.body.dataset.shell = id;
    document.body.classList.toggle('clear', id !== 'xam');
    shellBtn.textContent = 'Vỏ: ' + name;
    try { localStorage.setItem('mj-shell', id); } catch { /* bị chặn lưu trữ */ }
  }
  let shell = 0;
  try { shell = Math.max(0, SHELLS.findIndex((s) => s[0] === localStorage.getItem('mj-shell'))); } catch { /* bị chặn lưu trữ */ }
  setShell(shell);
  shellBtn.addEventListener('click', () => { shell = (shell + 1) % SHELLS.length; setShell(shell); shellBtn.blur(); });
  const vol = document.getElementById('volume');
  vol.addEventListener('input', () => Music.setVolume(Number(vol.value)));
  vol.addEventListener('change', () => vol.blur());

  // ---- Cập nhật ----
  function update() {
    frame++;
    if (mode !== 'play') return;
    for (const d of ['left', 'right']) {
      if (held[d] && ++held[d] > DAS && (held[d] - DAS) % ARR === 0) game.move(d === 'left' ? -1 : 1);
    }
    game.tick(!!held.down);
    game.takeEvents().forEach(onEvent);
  }

  // ---- Vẽ ----
  // Điện thoại: CSS tự co khung hình (object-fit), ở đây chỉ chọn khung dọc hay ngang.
  const mqTouch = matchMedia('(pointer: coarse), (max-width: 699px)');
  const mqTall = matchMedia('(orientation: portrait)');
  function resize() {
    touch = mqTouch.matches;
    tall = touch && mqTall.matches;
    document.body.classList.toggle('touch', touch);
    document.body.classList.toggle('tall', tall);
    const vw = tall ? 160 : 256;
    if (canvas.width !== vw) canvas.width = vw;
    WX = tall ? 8 : 64;
    if (touch) return;
    // máy tính: bội số nguyên để pixel vuông đều
    const dpr = devicePixelRatio || 1, el = document.documentElement;
    const k = Math.max(1, Math.floor(Math.min((el.clientWidth - 16) / 256, (innerHeight - 84) / 240) * dpr));
    el.style.setProperty('--w', k * 256 / dpr + 'px');
  }
  mqTouch.addEventListener('change', resize);
  mqTall.addEventListener('change', resize);
  addEventListener('resize', resize);
  const pad = (n, k) => String(n).padStart(k, '0');
  const go = () => (touch ? 'TAP START' : 'PRESS ENTER');
  const blink = () => frame % 60 < 40;
  const chrome = (r) => ['#ffffff', '#ffd0f8', '#ff90e0', '#981868', '#f848c0', '#ff90e0', '#ffffff'][r];
  function plate(x, y, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#000'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  }

  function drawTitle() {
    backdrop(ctx, startLevel, true, tall);
    const lines = tall ? [['MAGIC', 37, 6], ['JEWELRY', 19, 29]] : [['MAGIC JEWELRY', 12, 12]];
    for (const [s, x, y] of lines) { text(ctx, s, x + 2, y + 2, '#300048', 3); text(ctx, s, x, y, chrome, 3); }
    if (!tall) for (let i = 1; i <= 6; i++) gem(ctx, i, 12 + (i - 1) * 17, 42, frame);
    const cx = tall ? 80 : 62;
    plate(cx - 54, 206, 108, 28, BORDERS[startLevel][1]);
    text(ctx, `LEVEL < ${startLevel} >`, cx, 211, '#f8d878', 1, 'center');
    if (blink()) text(ctx, go(), cx, 222, '#ffffff', 1, 'center');
    if (hi) text(ctx, `HI ${pad(hi, 6)}`, cx, tall ? 196 : 64, '#ffffff', 1, 'center');
  }

  function drawGame() {
    const [light, main, dark] = BORDERS[game.level % BORDERS.length];
    backdrop(ctx, game.level, false, tall);
    const W = COLS * CELL, H = 13 * CELL;
    [[7, main], [5, light], [4, main], [2, dark], [0, '#000']].forEach(([k, c]) => {
      ctx.fillStyle = c; ctx.fillRect(WX - k, WY - k, W + 2 * k, H + 2 * k);
    });
    ctx.fillStyle = '#80401c';
    for (let r = 1; r <= 13; r++) for (let c = 0; c < COLS; c++) ctx.fillRect(WX + c * CELL + 1, WY + r * CELL - 1, 14, 1);

    if (mode !== 'pause') {
      for (let r = HIDDEN; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const v = game.board[r][c];
        if (!v) continue;
        const on = game.marked.has(r * COLS + c);
        if (on && game.timer > 28) continue;
        gem(ctx, v, WX + c * CELL, WY + (r - HIDDEN) * CELL, frame, on && (game.timer >> 2) % 2 === 0);
      }
      if (game.piece) {
        const { x, y, cells } = game.piece;
        cells.forEach((v, i) => { if (y + i >= HIDDEN) gem(ctx, v, WX + x * CELL, WY + (y + i - HIDDEN) * CELL, frame); });
      }
    }
    // khối kế tiếp
    const nx = tall ? 136 : 28;
    text(ctx, 'NEXT', nx, 8, '#ffffff', 1, 'center');
    plate(nx - 10, 18, 20, 52, main);
    game.next.forEach((v, i) => gem(ctx, v, nx - 8, 20 + i * 16, frame));
    const right = tall ? 154 : 248, top = tall ? 76 : 8, step = tall ? 21 : 22;
    [['SCORE', pad(game.score, 6)], ['HI', pad(Math.max(hi, game.score), 6)], ['LEVEL', pad(game.level, 3)], ['JEWELS', pad(game.jewels, 4)]].forEach(([k, v], i) => {
      text(ctx, k, right, top + i * step, main, 1, 'right');
      text(ctx, v, right, top + 9 + i * step, '#ffffff', 1, 'right');
    });

    const cx = WX + W / 2;
    if (mode === 'pause') {
      text(ctx, 'PAUSE', cx, 100, '#ffffff', 2, 'center');
      if (blink()) text(ctx, go(), cx, 124, '#f8d878', 1, 'center');
    } else if (mode === 'over') {
      plate(WX + 4, 80, W - 8, 68, main);
      text(ctx, 'GAME OVER', cx, 89, '#f83858', 1, 'center');
      text(ctx, String(game.score), cx, 104, '#ffffff', 1, 'center');
      text(ctx, `MAX CHAIN ${game.maxChain}`, cx, 118, '#f8d878', 1, 'center');
      if (blink()) text(ctx, go(), cx, 133, '#ffffff', 1, 'center');
    } else if (banner && frame < banner.until) {
      plate(WX + 8, 46, W - 16, 19, main);
      text(ctx, banner.msg, cx, 52, frame % 8 < 4 ? '#ffffff' : '#f8d878', 1, 'center');
    }
  }

  let last = performance.now(), acc = 0;
  function loop(now) {
    acc += Math.min(now - last, 100);
    last = now;
    while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
    if (mode === 'title') drawTitle(); else drawGame();
    requestAnimationFrame(loop);
  }
  resize();
  Music.level(0);
  requestAnimationFrame(loop);
  // Có bản mới thì tự tải lại, nhưng không cắt ngang ván đang chơi: chờ về màn hình đầu.
  let stale = false;
  function refresh() { if (stale && mode === 'title') { stale = false; location.reload(); } }
  if ('serviceWorker' in navigator && isSecureContext) {
    const sw = navigator.serviceWorker, had = !!sw.controller;
    sw.addEventListener('controllerchange', () => { stale = had; refresh(); });
    sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
      // iPhone thường mở lại app mà không tải lại trang, nên hỏi bản mới mỗi khi quay lại
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    }).catch(() => {});
  }
  window.MJ = { get game() { return game; }, get mode() { return mode; } }; // tiện gỡ lỗi
})();
