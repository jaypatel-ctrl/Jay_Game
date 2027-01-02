// node build.mjs <out.html>: packs the game, its picture and shapes into one HTML file
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const version = fs.readFileSync('src/version.txt', 'utf8').trim(); // raise it with every change: phones use it to notice an old copy
const r = await build({ entryPoints: ['src/boot.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', loader: { '.bin': 'binary', '.webp': 'binary' }, legalComments: 'inline', define: { VERSION: JSON.stringify(version) } });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), out = process.argv[2] || 'index.html'; fs.writeFileSync(out, fs.readFileSync('src/page.html', 'utf8').replace('/*VER*/', version.replace(/\d/g, d => '૦૧૨૩૪૫૬૭૮૯'[d])).replace('/*GAME*/', () => js)); fs.writeFileSync(path.join(path.dirname(out), 'version.txt'), version + '\n'); console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
