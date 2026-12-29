// Nhạc nền, theo thứ tự ưu tiên:
//  1. File của bạn: music/level0.mp3 ... music/level7.mp3 (có file nào thì màn đó tự dùng).
//  2. Nhạc chip NES game tự phát (songs.js), không cần mạng.
// Người chơi có thể chuyển sang nhạc gốc trên YouTube bằng nút "Nguồn nhạc".
(function () {
  const { SONGS, parse } = Songs;
  const YT_TRACKS = [
    ['JNRysJ9sYI8', 'All Kinds of Everything'], ['GrvDXk5q62M', 'Happy Chinese Festival'],
    ['iRyV_PuMARE', 'Descendants of the Dragon'], ['QZYKMer_kV8', 'Rise from your Grave'],
    ['5lnp9vqQcHA', 'Jägerchor'], ['T2QPQmTf8iw', 'Moonlight on the Colorado'],
    ['sCgT0VHIBVI', 'Greensleeves'], ['DdIvKnOmrDw', 'Speak Softly Love'],
  ];
  const $ = (id) => document.getElementById(id);
  const parsed = SONGS.map(parse);
  const files = {};            // n -> đường dẫn hoặc null
  const audio = new Audio();
  audio.loop = true;
  let source = 'game', index = 0, playing = false, volume = 60, muted = false;
  const status = (m) => { $('music-status').textContent = m; };

  // ---- Chip âm thanh kiểu NES: 2 kênh xung, 1 kênh tam giác, 1 kênh nhiễu ----
  let ac = null, out = null, noise = null, bus = null, waves = null;
  let timer = null, barNo = 0, barAt = 0, synthIndex = -1;
  function context() {
    if (ac) return ac;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    setup(ac);
    return ac;
  }
  function setup(c) {
    out = c.createGain();
    out.connect(c.destination);
    // Nhiễu lấy mẫu thô, nghe rè như NES
    noise = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0, v = 0; i < d.length; i++) { if (i % 5 === 0) v = Math.random() < 0.5 ? -1 : 1; d[i] = v; }
    waves = [0.5, 0.25, 0.125].map((duty) => {
      const n = 48, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) { re[k] = Math.sin(2 * Math.PI * k * duty) / (k * Math.PI); im[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (k * Math.PI); }
      return c.createPeriodicWave(re, im, { disableNormalization: true });
    });
    newBus(c);
  }
  // Mỗi lần dừng thì bỏ bus cũ, nên các nốt đã xếp lịch cũng tắt theo.
  function newBus(c) {
    if (bus) bus.disconnect();
    bus = c.createGain();
    bus.connect(out);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // duty: 0..2 là xung 50/25/12.5%, -1 là tam giác. Âm lượng giảm theo nấc như chip thật.
  function tone(c, duty, m, t, len, vol, vibrato) {
    const o = c.createOscillator(), g = c.createGain();
    if (duty < 0) o.type = 'triangle'; else o.setPeriodicWave(waves[duty]);
    o.frequency.setValueAtTime(hz(m), t);
    if (vibrato && len > 0.3) for (let x = 0.2, i = 0; x < len; x += 0.045, i++) o.frequency.setValueAtTime(hz(m + (i % 2 ? 0.14 : -0.14)), t + x);
    if (duty < 0) g.gain.setValueAtTime(vol, t);
    else for (let i = 0; i < 6; i++) g.gain.setValueAtTime(vol * (1 - i * 0.12), t + len * i / 6);
    o.connect(g).connect(bus); o.start(t); o.stop(t + len);
  }
  function hit(c, t, len, vol, rate) {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = noise; s.playbackRate.value = rate;
    for (let i = 0; i < 4; i++) g.gain.setValueAtTime(vol * (1 - i / 4), t + len * i / 4);
    s.connect(g).connect(bus); s.start(t, Math.random() * 0.1); s.stop(t + len);
  }
  function playBar(c, n, b, t) {
    const song = SONGS[n], u = 60 / song.bpm, { bars, chords } = parsed[n];
    const chord = chords[b], len = song.bar, triple = len === 6;
    for (const x of bars[b].notes) tone(c, 1, x.midi, t + x.at * u, x.len * u * 0.92, 0.2, true);
    for (let i = 0; i < len; i++) {
      const at = t + i * u;
      for (let k = 0; k < 2; k++) tone(c, 2, 60 + chord.root + chord.tones[(i * 2 + k) % 3], at + k * u / 2, u * 0.42, 0.09);
      tone(c, -1, 36 + chord.root + (i % 2 ? 12 : 0), at, u * 0.8, 0.3);
      if (triple ? i === 0 : i % 4 === 0) hit(c, at, 0.07, 0.12, 0.25);
      if (triple ? i === 3 : i % 4 === 2) hit(c, at, 0.1, 0.12, 0.9);
      else if (i % 2) hit(c, at, 0.025, 0.05, 2);
    }
    return len * u;
  }
  function pump() {
    while (barAt < ac.currentTime + 0.4) {
      barAt += playBar(ac, synthIndex, barNo, barAt);
      barNo = (barNo + 1) % parsed[synthIndex].bars.length;
    }
  }
  function synth(on) {
    if (!on) {
      if (timer) { clearInterval(timer); timer = null; newBus(ac); }
      return;
    }
    context();
    if (timer && synthIndex === index) return;
    synth(false);
    if (synthIndex !== index) { synthIndex = index; barNo = 0; }
    barAt = ac.currentTime + 0.06;
    pump();
    timer = setInterval(pump, 100);
  }

  // ---- YouTube (chỉ nạp khi người chơi chọn) ----
  let player = null, ready = false, asked = false, loaded = -1;
  function askYouTube() {
    if (asked) return;
    asked = true;
    if (location.protocol === 'file:') return status('Hãy mở game bằng start.command để nghe YouTube.');
    window.onYouTubeIframeAPIReady = () => {
      player = new YT.Player('yt', {
        width: '100%', height: '100%', videoId: YT_TRACKS[index][0],
        playerVars: { playsinline: 1, rel: 0, disablekb: 1, origin: location.origin },
        events: {
          onReady: () => { ready = true; sync(); },
          onStateChange: (e) => {
            if (e.data === 1) status('');
            if (source !== 'youtube' || !playing) return;
            if (e.data === 5) player.playVideo();
            if (e.data === 0) { player.seekTo(0); player.playVideo(); }
          },
          onError: (e) => status(`YouTube không phát được bài này (lỗi ${e.data}).`),
          onAutoplayBlocked: () => status('Trình duyệt chặn tự phát, hãy bấm ▶ trên video.'),
        },
      });
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { asked = false; status('Không kết nối được YouTube.'); };
    document.head.appendChild(s);
  }
  function youtube(on) {
    if (on) askYouTube();
    if (!ready) return;
    player.setVolume(volume);
    if (muted) player.mute(); else player.unMute();
    if (!on) { if (loaded >= 0) player.pauseVideo(); }
    else if (loaded !== index) { loaded = index; player.loadVideoById(YT_TRACKS[index][0]); }
    else player.playVideo();
  }

  // ---- Điều phối ----
  function probe(n) {
    if (n in files || location.protocol === 'file:') return;
    files[n] = null;
    const url = `music/level${n}.mp3`;
    fetch(url, { method: 'HEAD' }).then((r) => { if (r.ok) { files[n] = url; if (n === index) sync(); } }).catch(() => {});
  }
  function sync() {
    probe(index);
    const file = source === 'game' && files[index];
    if (ac) out.gain.value = muted ? 0 : volume / 100;
    audio.volume = volume / 100; audio.muted = muted;
    if (file && !audio.src.endsWith(file)) audio.src = file;
    if (file && playing) audio.play().catch(() => status('Không mở được ' + file)); else audio.pause();
    synth(playing && source === 'game' && !file);
    youtube(playing && source === 'youtube');
    const s = SONGS[index];
    $('track-title').textContent = source === 'youtube' ? `♪ ${YT_TRACKS[index][1]}` : file ? `♪ ${file}` : `♪ ${s.title} (${s.by})`;
    $('video').hidden = source !== 'youtube';
    document.body.classList.toggle('video-on', source === 'youtube');
    $('source').textContent = source === 'youtube' ? 'Nhạc: YouTube' : 'Nhạc: game';
  }

  window.Music = {
    level(n) { index = n % SONGS.length; sync(); },
    play() { playing = true; sync(); },
    pause() { playing = false; sync(); },
    setVolume(v) { volume = v; sync(); },
    toggleMute() { muted = !muted; sync(); return muted; },
    toggleSource() { source = source === 'game' ? 'youtube' : 'game'; status(''); if (source === 'youtube') askYouTube(); sync(); },
    context,
    unlock() {
      if (ac && ac.state !== 'running') ac.resume();
      if (playing && source === 'game' && files[index] && audio.paused) sync();
    },
    // Dựng sẵn một bài ra bộ đệm để kiểm tra âm lượng.
    async render(n, bars) {
      const u = 60 / SONGS[n].bpm * SONGS[n].bar;
      const c = new OfflineAudioContext(1, Math.ceil(44100 * u * bars), 44100);
      const keep = [out, noise, bus, waves];
      bus = null; setup(c);
      for (let b = 0; b < bars; b++) playBar(c, n, b, b * u);
      [out, noise, bus, waves] = keep;
      return c.startRendering();
    },
    get volume() { return volume; },
    get state() { return { source, index, playing, synth: !!timer, file: files[index] || null, yt: ready ? player.getPlayerState() : null }; },
  };
  $('source').addEventListener('click', () => { Music.toggleSource(); $('source').blur(); });
})();
