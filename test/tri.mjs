// 面ごとの描画量(三角形の数)
import { foodGeometry } from '../src/foods.js'; import { LEVELS, layout } from '../src/levels.js';
const t = {}; for (const L of LEVELS) { let n = 0; const by = {}; for (const o of layout(L)) { t[o.id] ??= foodGeometry(o.id).attributes.position.count / 3; n += t[o.id]; by[o.id] = (by[o.id] ?? 0) + t[o.id]; } console.log(L.n + 1, Math.round(n / 1000) + 'k', Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => k + ':' + Math.round(v / 1000) + 'k').join(' ')); }
