// 効果音もその場で合成(音源ファイルなし)
let ac = null, on = true, run = 0, last = 0;
export function unlock() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }
export const toggle = () => (on = !on);
function tone(f, t, d, type = 'sine', vol = 0.14, to = f) {
  if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
}
const P = [0, 2, 4, 7, 9];
export function eat(pts) { const n = performance.now(); run = n - last < 700 ? run + 1 : 0; if (n - last < 35) return; last = n;
  const k = Math.min(run >> 1, 14), f = (pts > 20 ? 170 : pts > 7 ? 300 : 440) * 2 ** ((P[k % 5] + 12 * (k / 5 | 0)) / 12); tone(f, 0, 0.12, 'triangle', 0.16, f * 1.5); if (pts > 20) tone(90, 0, 0.3, 'sine', 0.3, 40); }
export const grow = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle', 0.13));
export const clear = () => [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, [0, .12, .24, .36, .5, .64][i], i > 4 ? 0.8 : 0.22, 'triangle', 0.16));
export const lose = () => [440, 392, 330].forEach((f, i) => tone(f, i * 0.2, 0.35, 'triangle', 0.13));
export const tick = () => tone(900, 0, 0.05, 'square', 0.04);
export const bonus = () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * 0.06, 0.3, 'sine', 0.17));
