// Nhạc trong game: giai điệu cổ điển đã hết bản quyền + một bài tự viết, phối chip 8-bit.
// "nốt:độ dài" (đơn vị do bpm quy định), "-" là nghỉ, "|" ngăn ô nhịp. chords: mỗi ô nhịp một hợp âm.
(function (root) {
  const SONGS = [
    { title: 'Neon Skyline', by: 'bản phối riêng của game', bpm: 216, bar: 8,
      chords: 'Am F C G Am F G Am F G Em Am F G Am Am',
      lead: `A4:3 C5:1 E5:3 D5:1 | C5:3 A4:1 F4:4 | G4:3 C5:1 E5:3 G5:1 | D5:6 B4:2 | A4:3 C5:1 E5:3 G5:1 | A5:3 G5:1 F5:2 C5:2 | D5:3 E5:1 D5:2 B4:2 | A4:8 |
        F5:3 E5:1 C5:2 A4:2 | G5:3 F5:1 D5:2 B4:2 | E5:3 D5:1 B4:2 G4:2 | A4:2 C5:2 E5:4 | F5:2 A5:2 C6:3 A5:1 | B5:3 A5:1 G5:2 D5:2 | E5:3 C5:1 A4:4 | -:8` },
    { title: 'Hoa Nhài (Mo Li Hua)', by: 'dân ca Trung Hoa', bpm: 200, bar: 8,
      chords: 'C C C C C F Am C G C G Am G G',
      lead: `E5:2 E5:1 G5:1 A5:1 C6:1 C6:1 A5:1 | G5:2 G5:1 A5:1 G5:4 | E5:2 E5:1 G5:1 A5:1 C6:1 C6:1 A5:1 | G5:2 G5:1 A5:1 G5:4 | G5:2 G5:2 G5:2 E5:1 G5:1 | A5:2 A5:2 G5:4 |
        E5:2 D5:1 E5:1 G5:2 E5:1 D5:1 | C5:2 C5:1 D5:1 C5:4 | E5:1 D5:1 C5:1 E5:1 D5:3 E5:1 | G5:2 A5:1 C6:1 G5:4 | D5:2 E5:1 G5:1 D5:1 E5:1 C5:1 A4:1 | G4:4 A4:2 C5:2 | D5:3 E5:1 C5:1 D5:1 C5:1 A4:1 | G4:8` },
    { title: 'Canon in D', by: 'Pachelbel', bpm: 176, bar: 4,
      chords: 'D A Bm F#m G D G A D A Bm F#m G D G A D A Bm F#m G D G A',
      lead: `F#5:4 | E5:4 | D5:4 | C#5:4 | B4:4 | A4:4 | B4:4 | C#5:4 | D5:2 F#5:2 | A5:2 G5:2 | F#5:2 D5:2 | F#5:2 E5:2 | D5:2 B4:2 | D5:2 A5:2 | G5:2 B5:2 | A5:2 G5:2 |
        A5:1 F#5:.5 G5:.5 A5:1 F#5:.5 G5:.5 | A5:.5 A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 | F#5:1 D5:.5 E5:.5 F#5:1 F#4:.5 G4:.5 | A4:.5 B4:.5 A4:.5 G4:.5 A4:.5 F#4:.5 G4:.5 A4:.5 |
        G4:1 B4:.5 A4:.5 G4:1 F#4:.5 E4:.5 | F#4:.5 E4:.5 D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 B4:.5 | G4:1 B4:.5 A4:.5 B4:1 C#5:.5 D5:.5 | A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 A5:.5` },
    { title: 'In the Hall of the Mountain King', by: 'Grieg', bpm: 250, bar: 8,
      chords: 'Am Am Am C Am Am Am C Em Em Em G Am Am Am C',
      lead: `A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:2 | D#5:1 B4:1 D#5:2 D5:1 A#4:1 D5:2 | A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:1 A5:1 | G5:1 E5:1 C5:1 E5:1 G5:4 |
        A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:2 | D#5:1 B4:1 D#5:2 D5:1 A#4:1 D5:2 | A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:1 A5:1 | G5:1 E5:1 C5:1 E5:1 G5:4 |
        E5:1 F#5:1 G5:1 A5:1 B5:1 G5:1 B5:2 | A#5:1 F#5:1 A#5:2 A5:1 F5:1 A5:2 | E5:1 F#5:1 G5:1 A5:1 B5:1 G5:1 B5:1 E6:1 | D6:1 B5:1 G5:1 B5:1 D6:4 |
        A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:2 | D#5:1 B4:1 D#5:2 D5:1 A#4:1 D5:2 | A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:1 A5:1 | G5:1 E5:1 C5:1 E5:1 G5:4` },
    { title: 'Ode to Joy', by: 'Beethoven', bpm: 260, bar: 8,
      chords: 'C G C G C G C C G C G G C G C C',
      lead: `E5:2 E5:2 F5:2 G5:2 | G5:2 F5:2 E5:2 D5:2 | C5:2 C5:2 D5:2 E5:2 | E5:3 D5:1 D5:4 | E5:2 E5:2 F5:2 G5:2 | G5:2 F5:2 E5:2 D5:2 | C5:2 C5:2 D5:2 E5:2 | D5:3 C5:1 C5:4 |
        D5:2 D5:2 E5:2 C5:2 | D5:2 E5:1 F5:1 E5:2 C5:2 | D5:2 E5:1 F5:1 E5:2 D5:2 | C5:2 D5:2 G4:4 | E5:2 E5:2 F5:2 G5:2 | G5:2 F5:2 E5:2 D5:2 | C5:2 C5:2 D5:2 E5:2 | D5:3 C5:1 C5:4` },
    { title: 'Für Elise', by: 'Beethoven', bpm: 300, bar: 6,
      chords: 'Am Am Am E Am Am Am E Am C G Am E Am Am E Am',
      lead: `-:4 E5:1 D#5:1 | E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 | A4:2 -:1 C4:1 E4:1 A4:1 | B4:2 -:1 E4:1 G#4:1 B4:1 | C5:2 -:1 E4:1 E5:1 D#5:1 | E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 | A4:2 -:1 C4:1 E4:1 A4:1 | B4:2 -:1 E4:1 C5:1 B4:1 |
        A4:2 -:1 B4:1 C5:1 D5:1 | E5:3 G4:1 F5:1 E5:1 | D5:3 F4:1 E5:1 D5:1 | C5:3 E4:1 D5:1 C5:1 | B4:2 -:2 E5:1 D#5:1 | E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 | A4:2 -:1 C4:1 E4:1 A4:1 | B4:2 -:1 E4:1 C5:1 B4:1 | A4:6` },
    { title: 'Greensleeves', by: 'dân ca Anh', bpm: 230, bar: 6,
      chords: 'Am Am G Am E Am G E Am C G Am E C G E Am',
      lead: `-:5 A4:1 | C5:2 D5:1 E5:1.5 F5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:2 A4:1 A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 E4:2 A4:1 | C5:2 D5:1 E5:1.5 F5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 | A4:6 |
        G5:3 G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:2 A4:1 A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 E4:3 | G5:3 G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 | A4:6` },
    { title: 'Hồ Thiên Nga', by: 'Tchaikovsky', bpm: 210, bar: 8,
      chords: 'Bm Bm G Bm Bm Bm G Bm',
      lead: `F#5:4 B4:1 C#5:1 D5:1 E5:1 | F#5:3 D5:1 F#5:3 D5:1 | F#5:3 B4:1 D5:1 B4:1 G4:1 D5:1 | B4:8 | F#5:4 B4:1 C#5:1 D5:1 E5:1 | F#5:3 D5:1 F#5:3 D5:1 | F#5:3 B4:1 D5:1 B4:1 G4:1 D5:1 | B4:8` },
  ];

  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (s) => 12 * (Number(s.at(-1)) + 1) + N[s[0]] + (s[1] === '#' ? 1 : 0);
  function parse(song) {
    const bars = song.lead.split('|').map((b) => {
      let at = 0;
      const notes = [];
      for (const tok of b.trim().split(/\s+/)) {
        const [n, l] = tok.split(':');
        if (n !== '-') notes.push({ at, len: Number(l), midi: midi(n) });
        at += Number(l);
      }
      return { notes, len: at };
    });
    const chords = song.chords.split(' ').map((c) => {
      const minor = c.endsWith('m'), root = N[c[0]] + (c[1] === '#' ? 1 : 0);
      return { root, tones: [0, minor ? 3 : 4, 7] };
    });
    return { bars, chords };
  }
  const api = { SONGS, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.Songs = api;
})(typeof window !== 'undefined' ? window : globalThis);
