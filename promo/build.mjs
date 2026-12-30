// 撮影用のページ dist/film.html を作る(npm run build のあとに実行)
import { readFileSync, writeFileSync } from 'node:fs';
const css = `<style>
#hud{padding-top:92px!important}#say{position:fixed;left:50%;top:574px;transform:translate(-50%,-50%);z-index:9;width:max-content;max-width:400px;padding:11px 20px 12px;border-radius:18px;background:#2a2533;color:#fff7ea;font-size:25px;line-height:1.3;text-align:center;animation:sayin .35s ease-out both}
#say b{font-weight:400;color:#ffc534}@keyframes sayin{0%{opacity:0;margin-top:22px}100%{opacity:1;margin-top:0}}#hint{display:none!important}</style>`;
let h = readFileSync('dist/index.html', 'utf8');
h = h.replace('</head>', () => css + `<script>${readFileSync('promo/film.js', 'utf8')}</script></head>`).replace('<body>', '<body><div id="say" hidden></div>');
if (!h.includes('id="say" hidden')) h = h.replace(/<\/style>\s*<\/head>[^]*?(?=<canvas)/, (m) => m + '<div id="say" hidden></div>');
h = h.replace(/Math\.min\(devicePixelRatio,\s*2\)/g, 'devicePixelRatio').replace(/Math\.min\(devicePixelRatio,[^;]{0,60}?\?\s*1\.75\s*:\s*2\)/g, 'devicePixelRatio');
h = h.replace(/[\w$]+>\.024&&/, "!1&&"); writeFileSync('dist/film.html', h); console.log(h.includes('id="say" hidden'), (h.match(/Math\.min\(devicePixelRatio/g) || []).length);
