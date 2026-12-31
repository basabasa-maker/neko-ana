// 見本ページを作る。node lab/build.mjs → dist/lab/(lab|book|show).html
import { build } from 'esbuild'; import { writeFileSync, mkdirSync, existsSync } from 'node:fs'; mkdirSync('dist/lab', { recursive: true });
for (const n of ['lab', 'book', 'show']) { if (!existsSync(`lab/${n}.js`)) continue; const o = await build({ entryPoints: [`lab/${n}.js`], bundle: true, write: false, format: 'iife', logLevel: 'error', define: { 'import.meta.url': '""' } });
  writeFileSync(`dist/lab/${n}.html`, '<!DOCTYPE html><meta charset=utf-8><style>body{margin:0;overflow:hidden;position:relative;height:100vh}</style><body><script>' + o.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>'); }
