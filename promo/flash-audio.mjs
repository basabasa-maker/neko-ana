// 派手版の音。曲と効果音をその場で合成して dist/flash.wav に書く(オリジナル)
import { writeFileSync } from 'node:fs';
const SR = 48000, N = SR * 30, L = new Float32Array(N), R = new Float32Array(N), hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const add = (t, d, f, pan = 0) => { const s = Math.round(t * SR); for (let i = 0; i < d * SR && s + i < N; i++) { const v = f(i / SR); L[s + i] += v * (1 - pan * 0.5); R[s + i] += v * (1 + pan * 0.5); } };
const note = (m, t, d, v, sq = 0) => { let ph = 0; add(t, d, (x) => { ph += hz(m) / SR; const w = 2 * Math.abs(2 * (ph % 1) - 1) - 1; return (w * (1 - sq) + (ph % 1 < 0.5 ? 0.6 : -0.6) * sq) * v * Math.min(1, x / 0.005) * Math.exp(-x * 4 / d); }); };
const hat = (t, v) => { let p = 0; add(t, 0.07, (x) => { const n = rnd() * 2 - 1, o = n - p; p = n; return o * v * Math.exp(-x * 60); }); };
const kick = (t, v) => { let ph = 0; add(t, 0.25, (x) => { ph += (45 + 110 * Math.exp(-x * 30)) / SR; return Math.sin(ph * 6.2832) * v * Math.exp(-x * 12); }); };
const snare = (t, v) => add(t, 0.16, (x) => (rnd() * 2 - 1) * v * Math.exp(-x * 24));
// 曲(1分128拍)
const B = 60 / 128, ch = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], mel = [[76, 0, 79, 76, 0, 72, 74, 76], [72, 0, 76, 72, 0, 69, 72, 0], [77, 0, 81, 77, 0, 76, 74, 72], [74, 0, 71, 74, 0, 79, 77, 74]];
for (let k = 0; k * B / 2 < 27; k++) { const t = k * B / 2, bar = Math.floor(k / 8) % 4, i = k % 8, c = ch[bar], up = t >= 18 ? 2 : 0, quiet = t >= 21.8 && t < 23;
  if (quiet) { snare(t, 0.1 + (t - 21.8) * 0.25); snare(t + B / 4, 0.1 + (t - 21.8) * 0.25); continue; }
  if (i % 2 === 0) kick(t, 0.5); if (i % 4 === 2) snare(t, 0.2); hat(t, i % 2 ? 0.16 : 0.08);
  if (i % 2) for (const m of c) note(m + up, t, 0.2, 0.05, 0.5); else note(c[0] - 24 + up + (i === 4 ? 7 : 0), t, 0.28, 0.22);
  if (mel[bar][i]) note(mel[bar][i] + up, t, 0.3, 0.12, 0.25); }
// 締め
[60, 64, 67, 72, 76, 84].forEach((m, i) => note(m, 27 + i * 0.07, 2.4, 0.12)); note(36, 27, 2.4, 0.3); kick(27, 0.7);
// 吸い込みの音: 面が進むほど細かく重ねる
const pops = (from, to, per, v) => { for (let t = from; t < to; t += 1 / per) { const f0 = 240 + rnd() * 260 + (t - from) * 90; let ph = 0; add(t + rnd() * 0.02, 0.09, (x) => { ph += f0 * (1 + x * 14) / SR; return Math.sin(ph * 6.2832) * v * Math.exp(-x * 38); }, rnd() - 0.5); } };
pops(0.2, 3, 7, 0.2); pops(3.6, 8, 11, 0.18); pops(8.6, 13, 13, 0.18); pops(13.6, 18, 15, 0.18); pops(18.6, 23, 12, 0.16); pops(23, 26.8, 40, 0.14);
// 切り替えの風切り音
for (const t of [2.75, 7.75, 12.75, 17.75, 26.75]) { let lp = 0; add(t, 0.55, (x) => { const k = x / 0.55; lp += (rnd() * 2 - 1 - lp) * (0.03 + 0.4 * Math.sin(Math.PI * k)); return lp * 0.55 * Math.sin(Math.PI * k) ** 2; }); }
// 大吸い込み: せり上がり → 爆発 → 渦
let ph = 0; add(21.4, 1.6, (x) => { ph += (120 + x * x * 420) / SR; return Math.sin(ph * 6.2832) * 0.18 * (x / 1.6) ** 2; });
let b = 0, q = 0; add(23, 2.4, (x) => { b += (38 + 90 * Math.exp(-x * 6)) / SR; q += (rnd() * 2 - 1 - q) * 0.06; return Math.sin(b * 6.2832) * 0.75 * Math.exp(-x * 2.2) + q * 1.6 * Math.exp(-x * 1.6) * (1 + 0.5 * Math.sin(x * 18)); });
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const d = Buffer.alloc(44 + N * 4); d.write('RIFF'); d.writeUInt32LE(36 + N * 4, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(2, 22); d.writeUInt32LE(SR, 24); d.writeUInt32LE(SR * 4, 28); d.writeUInt16LE(4, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { d.writeInt16LE(Math.round(L[i] / peak * 30000), 44 + i * 4); d.writeInt16LE(Math.round(R[i] / peak * 30000), 46 + i * 4); }
writeFileSync('dist/flash.wav', d);
