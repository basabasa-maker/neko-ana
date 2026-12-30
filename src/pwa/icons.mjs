// 原本 icon.png から iPhone・Android 用の大きさの画像を作る
import { Resvg } from '@resvg/resvg-js'; import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('src/pwa/icon.png').toString('base64');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="1024"><image width="1024" height="1024" xlink:href="data:image/png;base64,${src}"/></svg>`;
for (const n of [180, 192, 512]) writeFileSync(`src/pwa/icon-${n}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: n } }).render().asPng());
