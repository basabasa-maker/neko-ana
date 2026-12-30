// 宣伝動画の撮影用。時計を手動で進め、本物のゲームを自動で遊ばせて1コマずつ撮る。音も同じ時計で合成する
(() => {
  let now = 0, q = [], timers = [], tid = 1; const born = new Map();
  performance.now = () => now;
  window.requestAnimationFrame = (f) => { q.push(f); return q.length; };
  window.setTimeout = (f, ms = 0) => { timers.push({ id: tid, at: now + ms, f }); return tid++; };
  window.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
  const SEC = 21, off = new OfflineAudioContext(2, 48000 * SEC, 48000), bus = off.createGain(); bus.connect(off.destination);
  let rec = -1; const base = () => (rec < 0 ? SEC + 5 : (now - rec) / 1000 + film.at);
  window.AudioContext = function () { return { resume() {}, get currentTime() { return base(); }, get destination() { return bus; }, createOscillator: () => off.createOscillator(), createGain: () => off.createGain() }; };
  const film = window.film = { at: 0, log: [], step(dt) {
    now += dt * 1000 + 0.0007; /* 端数で物理の回数が変わらないように */ const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); due.forEach((t) => t.f());
    drive(); const r = q; q = []; r.forEach((f) => f(now));
    for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, now); a.pause(); } const t = now - born.get(a), end = a.effect.getComputedTiming().endTime; if (t >= end && a instanceof CSSTransition) a.finish(); else a.currentTime = t; }
  }, rec(at) { film.at = at; rec = now; }, stop() { rec = -1; }, get now() { return now; } };
  // 指の動き。近い物をなめらかに追う
  let px = 0, pz = 0, down = false, tgt = null; const C = { x: 318, y: 484 };
  const ev = (t, x, y) => document.getElementById('view').dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true }));
  film.auto = true;
  function drive() {
    const n = window.__neko; if (!n || n.mode !== 'play' || !film.auto) { down = false; return; }
    if (!down) { ev('pointerdown', C.x, C.y); down = true; px = pz = 0; tgt = null; }
    const s = n.sim, h = s.hole; let tx = 0, tz = 0;
    if (film.want) { const b = s.items.find((i) => i.state === 0 && i.d.bonus === film.want); if (b) tgt = b; }
    if (!tgt || tgt.state) { const c = s.items.filter((i) => i.state === 0 && !i.d.bonus && i.d.need <= h.r); let bd = 1e9; tgt = null;
      for (const i of c) { const p = i.body.translation(), dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz), turn = 1 - (dx * px + dz * pz) / ((d || 1) * (Math.hypot(px, pz) || 1)), v = d * (1 + turn * 0.35) - i.d.need * 1.6; if (v < bd) { bd = v; tgt = i; } } }
    if (tgt) { const p = tgt.body.translation(), dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 1.4 + 0.15); tx = dx / d * k; tz = dz / d * k; }
    px += (tx - px) * 0.3; pz += (tz - pz) * 0.3; ev('pointermove', C.x + px * 51, C.y + pz * 51);
  }
  film.click = (n) => document.querySelectorAll('#list button')[n].click();
  // 早回し(撮らない)。cond が真になるまで
  film.skip = (cond, max = 200) => { const t0 = now; while (!cond(window.__neko) && now - t0 < max * 1000) film.step(1 / 30); return (now - t0) / 1000; };
  film.say = (html, cls = '') => { const e = document.getElementById('say'); e.className = cls; e.innerHTML = html; e.hidden = !html; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; };
  // 伴奏。オリジナルの短い曲(1分120拍、20秒)
  film.music = () => {
    const g = off.createGain(); g.gain.value = 0.5; g.connect(off.destination); const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    const n = (m, t, d, v, type = 'triangle') => { const o = off.createOscillator(), a = off.createGain(); o.type = type; o.frequency.value = hz(m); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(a).connect(g); o.start(t); o.stop(t + d + 0.02); };
    const nb = off.createBuffer(1, 4800, 48000), nd = nb.getChannelData(0); let r = 7; for (let i = 0; i < 4800; i++) { r = (r * 16807) % 2147483647; nd[i] = (r / 1073741823 - 1) * (1 - i / 4800) ** 4; }
    const sh = (t, v) => { const s = off.createBufferSource(), f = off.createBiquadFilter(), a = off.createGain(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = 6500; a.gain.value = v; s.connect(f).connect(a).connect(g); s.start(t); };
    const ch = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], mel = [[76, 0, 79, 76, 0, 72, 74, 76], [72, 0, 76, 72, 0, 69, 72, 0], [77, 0, 81, 77, 0, 76, 74, 72], [74, 0, 71, 74, 0, 79, 77, 74]];
    for (let b = 0; b < 9; b++) { const t = b * 2, c = ch[b % 4]; for (let k = 0; k < 8; k++) { const u = t + k * 0.25; if (k % 2) for (const m of c) n(m, u, 0.16, 0.05); else n(c[0] - 24 + (k === 4 ? 7 : 0), u, 0.3, 0.26, 'sine'); sh(u, k % 2 ? 0.16 : 0.07); const m = mel[b % 4][k]; if (m) n(m, u, 0.34, 0.12); } }
    [60, 64, 67, 72, 76].forEach((m, i) => n(m, 18 + i * 0.05, 1.6, 0.15)); n(36, 18, 1.6, 0.3, 'sine');
  };
  film.wav = async () => { const b = await off.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), N = 48000 * 20, d = new DataView(new ArrayBuffer(44 + N * 4)); const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); d.setUint32(4, 36 + N * 4, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, 48000, true); d.setUint32(28, 192000, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, N * 4, true);
    for (let i = 0; i < N; i++) { d.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); d.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' })); a.download = 'film.wav'; a.click(); };
})();
