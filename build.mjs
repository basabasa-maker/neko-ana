// src を1枚の dist/index.html にまとめる
import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error', define: { 'import.meta.url': '""' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
mkdirSync('dist', { recursive: true }); const html = readFileSync('src/page.html', 'utf8').replace('/*APP*/', () => js);
writeFileSync('dist/index.html', html); console.log('dist/index.html', (html.length / 1e6).toFixed(1) + 'MB');

// PWA版。dist/pwa/ をそのまま置けばよい。中身が変わると版が変わり、遊ぶ人に更新ボタンが出る
const ver = JSON.parse(readFileSync('package.json', 'utf8')).version, head = `<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><meta name="theme-color" content="#e8443a"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="まるのみニャンコ"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`;
// 本体を別ファイルにして、読み込み中もすぐ準備画面を出す
const page = readFileSync('src/page.html', 'utf8').replace('<script>/*APP*/</script>', '<script defer src="app.js"></script>').replace('<!--PWA-->', () => head).replace('</body>', () => `<script>${readFileSync('src/pwa/register.js', 'utf8')}</script></body>`);
mkdirSync('dist/pwa', { recursive: true }); writeFileSync('dist/pwa/index.html', page); writeFileSync('dist/pwa/app.js', r.outputFiles[0].text);
const sw = readFileSync('src/pwa/sw.js', 'utf8'), man = readFileSync('src/pwa/manifest.webmanifest', 'utf8');
const id = ver + '-' + createHash('sha256').update(page + js + sw + man).digest('hex').slice(0, 8);
writeFileSync('dist/pwa/sw.js', sw.replace(/ __VERSION__ は.*/, '').replaceAll('__VERSION__', id)); writeFileSync('dist/pwa/manifest.webmanifest', man);
for (const n of [180, 192, 512]) copyFileSync(`src/pwa/icon-${n}.png`, `dist/pwa/icon-${n}.png`);
console.log('dist/pwa', id);
