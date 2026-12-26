// node build.mjs <out.html>: packs the game, its picture and shapes into one HTML file
import { build } from 'esbuild'; import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', loader: { '.bin': 'binary', '.webp': 'binary' }, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), out = process.argv[2] || 'index.html'; fs.writeFileSync(out, fs.readFileSync('src/page.html', 'utf8').replace('/*GAME*/', () => js)); console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
