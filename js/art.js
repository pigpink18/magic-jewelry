// Hình pixel kiểu NES: chữ 5x7, ngọc 12x12 trong ô 16x16, nền 13 màu.
(function () {
  const FONT = {
    0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10',
    5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E',
    A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941',
    F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01',
    K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E',
    P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101',
    U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807',
    Z: '6151494543', '-': '0808080808', '.': '0060600000', '!': '00005F0000', '<': '0814224100', '>': '0041221408',
  };
  // color: chuỗi màu hoặc hàm (hàng 0..6) => màu
  function text(g, str, x, y, color, scale = 1, align = 'left') {
    const w = str.length * 6 * scale - scale;
    if (align === 'center') x = Math.round(x - w / 2);
    if (align === 'right') x -= w;
    for (const ch of str.toUpperCase()) {
      const f = FONT[ch];
      if (f) for (let c = 0; c < 5; c++) {
        const bits = parseInt(f.substr(c * 2, 2), 16);
        for (let r = 0; r < 7; r++) if (bits >> r & 1) {
          g.fillStyle = typeof color === 'function' ? color(r) : color;
          g.fillRect(x + c * scale, y + r * scale, scale, scale);
        }
      }
      x += 6 * scale;
    }
  }

  // . trống, 1 màu chính, 2 sáng, 3 tối
  const SHAPES = [null,
    // đỏ: viên bi
    '....1111.... ..221111.... .22211111113 .2221111111. 122111111113 111111111113 111111111113 111111111133 .11211112133 .1112222113. ..11111133.. ....3333....',
    // lục: tròn nhiều mặt
    '...111111... ..11122111.. .1111221111. 111111111111 112111111211 112211111211 111221112111 111121112111 111111111113 .1111221113. ..11222233.. ...111133...',
    // lam: khối vuông
    '.1111111111. 111111111111 121111111121 121111111121 121111121121 121111121121 121121111121 121121121121 121111121121 121111111121 111111111113 .1111111133.',
    // tím: đa diện
    '...122221... ..11122111.. .1111221111. 211111111211 211121111211 221121121111 221111121111 221111111111 122111112211 .1221121211. ..12211211.. ...111113...',
    // vàng: đồng bát giác
    '..11111111.. .1111111111. 111211111111 111111111111 111111131111 111111111111 111131111111 111111111111 111111112111 111111111113 .1111111133. ..11111133..',
    // cam: hình thoi
    '.....22..... ....2211.... ...221111... ..22111111.. .2211111111. 221111111113 111111111133 .1111111133. ..11111133.. ...111133... ....1133.... .....33.....',
  ].map((s) => s && s.split(' '));
  const PAL = [null,
    ['#d8004c', '#ffc4ea', '#8c0030'], ['#10d020', '#c8ffa0', '#007c10'], ['#2090f0', '#b8f4ff', '#1050b0'],
    ['#a848f0', '#ffb0f8', '#6018b0'], ['#f8d020', '#fff4a0', '#c88800'], ['#f86820', '#ffd098', '#a83000'],
  ];
  const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function cell(rows, pal, frame) {
    const c = canvasOf(16, 16), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = frame;
    g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1);
    rows.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '.') { g.fillStyle = pal[v - 1]; g.fillRect(x + 2, y + 2, 1, 1); } }));
    return c;
  }
  const gems = SHAPES.map((s, i) => s && cell(s, PAL[i], PAL[i][0]));
  const white = SHAPES.map((s) => s && cell(s, ['#fff', '#fff', '#fff'], '#fff'));
  const CROSS = '....1221.... ....1221.... ....1221.... ....1221.... 111112211111 222222222222 222222222222 111112211111 ....1221.... ....1221.... ....1221.... ....1221....'.split(' ');
  const magic = [1, 5, 2, 3, 4, 6].map((i) => cell(CROSS, [PAL[i][0], '#fff'], PAL[i][0]));
  function gem(g, kind, x, y, t, lit) {
    g.drawImage(kind === 7 ? magic[(t >> 2) % 6] : (lit ? white : gems)[kind], x, y);
  }

  const sheet = new Image();
  sheet.src = 'assets/backgrounds.png';
  // tall: khung dọc 160x240 cho điện thoại, cắt lấy phần tượng
  function backdrop(g, level, title, tall) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 240);
    if (!sheet.complete || !sheet.naturalWidth) return;
    const x = level % 8 * 256;
    if (!tall) g.drawImage(sheet, x, title ? 0 : 240, 256, 240, 0, 0, 256, 240);
    else if (title) g.drawImage(sheet, x + 96, 0, 160, 240, 0, 0, 160, 240);
    else g.drawImage(sheet, x + 184, 240 + 134, 50, 80, 110, 160, 50, 80);
  }
  window.Art = { text, gem, backdrop };
})();
