// 面ごとの量・広さ・高さの一覧
import * as m from '../src/levels.js'; for (const L of m.LEVELS) { const o = m.layout(L), k = {}; o.forEach((x) => k[x.id] = (k[x.id] ?? 0) + 1); console.log(L.n + 1, L.name, L.W.toFixed(0) + 'x' + L.H.toFixed(0), o.length + '個', '高さ' + Math.max(...o.map((x) => x.y)).toFixed(0), Object.entries(k).map((a) => a.join('')).join(' ')); }
