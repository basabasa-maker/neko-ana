// icon.svg から iPhone・Android 用の画像を作る
import { Resvg } from '@resvg/resvg-js'; import { readFileSync, writeFileSync } from 'node:fs';
const svg = readFileSync('src/pwa/icon.svg'); for (const n of [180, 192, 512]) writeFileSync(`src/pwa/icon-${n}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: n } }).render().asPng());
