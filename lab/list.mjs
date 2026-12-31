// 面ごとの量・種類・おやつ・読み込みの速さの一覧。node lab/list.mjs [前の指紋.json]
import { readFileSync } from 'node:fs'; import { LEVELS, layout, print } from '../src/levels.js'; import { ITEMS } from '../src/items.js';
if (process.argv[2]) { const bad = JSON.parse(readFileSync(process.argv[2])).filter(([n, p]) => n <= 20 && print(LEVELS[n - 1]) !== p).map((x) => x[0]); console.log('1〜20面で変わった面:', bad.join() || 'なし'); }
for (const L of LEVELS) { const t = performance.now(), o = layout(L), ms = Math.round(performance.now() - t), c = {}; for (const q of o) c[q.id] = (c[q.id] ?? 0) + 1; const b = o.filter((q) => ITEMS[q.id].bonus).length, top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => ITEMS[k].name + v).join(' ');
  console.log(`${L.n + 1} ${L.name} ${o.length}個 ${Object.keys(c).filter((k) => !ITEMS[k].bonus).length}種 高さ${Math.max(...o.map((q) => q.y + ITEMS[q.id].half)).toFixed(0)}${b === (L.n ? 2 : 1) ? '' : ' おやつ不足'}${c.kujira ? ` くじら${c.kujira}` : ''} ${ms}ms | ${top}`); }
