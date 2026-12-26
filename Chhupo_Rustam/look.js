// The look, made the same way as Kachuful/look.js. Every surface (background, cards, buttons, faces) is painted on one canvas behind the page; the page itself holds only the words.
// Reason: some phone browsers, Samsung Internet for one, repaint a page's colours and pictures in dark mode, whatever the page asks for. They leave a canvas alone.
// They also turn dark words light. So words on the page are always light, and dark words on a light surface (class "ink") are painted on the canvas too.
const Look = (() => {
const LOOKS = {
  dusk:  { bg: ['#344a5a', '#1f2e3a'], panel: '#3b5263', field: '#22323e', edge: '#7f9bae', btn: '#4d687b', felt: ['#5fb0a4', '#33786f'], wood: ['#c08a56', '#7d5330'], go: ['#e0702f', '#bf5218'] },
  plum:  { bg: ['#4b3d57', '#2c2336'], panel: '#574866', field: '#33293e', edge: '#a28fb5', btn: '#6b5a7c', felt: ['#8f7fc4', '#5b4b91'], wood: ['#d1a06a', '#86592f'], go: ['#d8604f', '#b54236'] },
  cocoa: { bg: ['#54443a', '#30261f'], panel: '#624f43', field: '#382c24', edge: '#b59a85', btn: '#77614f', felt: ['#7fae7a', '#4b7a4d'], wood: ['#cf9d62', '#84592f'], go: ['#d2662c', '#ad4b17'] },
  ocean: { bg: ['#1f4f63', '#10303f'], panel: '#28606f', field: '#123543', edge: '#74aebc', btn: '#377687', felt: ['#5b9fd0', '#2f6a99'], wood: ['#d9b27a', '#8f6a3b'], go: ['#d9692b', '#b64d15'] },
};
const PAPER = ['#ffffff', '#f7f3ea'], DARK = '#262f38', RING = '#ffc65c', KEY = 'chhupoLook';
const WHO = ['#b0532f', '#2b7590', '#6d5fa8', '#3f7c45', '#a24a72', '#8a6a1d', '#436bab', '#22796c', '#8c4e97', '#66645f'];
let name = 'dusk', root, cv;
try { const k = localStorage.getItem(KEY); if (Object.hasOwn(LOOKS, k)) name = k; } catch {}

// ---- drawings: [path, fill, line colour, line width, opacity]. Drawn straight on the canvas, never as image files, because a phone may repaint those. ----
const HAT = ['#ffc52e', '#17867d', '#f26a2e', '#6b2a6e', '#f7efe0', '#2f6fb0'], SKIN = ['#c98350', '#a9643a', '#e0a672', '#8a4d2b', '#d39460'];
const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`, made = new Map();
function faceParts(id, mask) { // in a 100 x 112 square
  const h = HAT[id % 6], s = SKIN[id % 5], k = '#3a0716', x = mask ? 5 : 0, eye = mask ? 5 : 7.5, hats = [
    [['M14 42C8 12 40 2 56 8c26 2 34 18 30 34-22-12-50-12-72 0Z', h], ['M18 34C34 16 60 12 82 22M24 20C40 8 58 8 72 12', '', k, 4, .28], [oval(50, 25, 6), '#e2264f', '#ffffff', 2]],
    [['M18 40C16 16 32 8 50 8s34 8 32 32Z', h], ['M15 40c22-10 48-10 70 0v-8c-22-10-48-10-70 0Z', k, '', 0, .3]],
    [[oval(50, 10, 10), k], ['M15 56C8 20 30 14 50 14s42 6 35 42C80 38 66 30 50 30S20 38 15 56Z', k], [oval(68, 20, 6), h]],
    [['M15 50c-8-14 2-24 8-24 0-12 14-16 20-12 6-8 20-6 22 2 12-2 18 8 14 16 8 4 8 14 5 18-20-18-46-18-69 0Z', k]]];
  return [['M14 112c0-18 16-22 36-22s36 4 36 22Z', h], ['M48 80h4a8 8 0 0 1 8 8v2a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8v-2a8 8 0 0 1 8-8Z', s], [oval(50, 56, 34, 36), s], ['M70 27c22 20 16 58-14 65 18-14 24-40 14-65Z', k, '', 0, .14], ...hats[id % 4],
    ...(mask ? [['M12 50c14-8 28-4 38 2 10-6 24-10 38-2 0 20-24 26-38 10-14 16-38 10-38-10Z', k]] : []),
    [oval(36, 55, 7, eye), '#ffffff'], [oval(64, 55, 7, eye), '#ffffff'], [oval(36 + x * .7, 55, 3.6), k], [oval(64 + x * .7, 55, 3.6), k], [mask ? 'M40 78q12 6 22-5' : 'M38 74q12 11 24 0', '', k, 3.5],
    ...(id % 5 === 1 && !mask ? [['M34 71q8-7 16-1 8-6 16 1-8 3-16 2-8 1-16-2Z', k]] : [])];
}
const MASK = [['M4 24c20-16 42-10 56 2 14-12 36-18 56-2 0 34-36 50-56 20C40 74 4 58 4 24Z', '#2b2230', '#ffc65c', 2.5], ['M20 34q16-12 28 4-16 10-28-4ZM100 34q-16-12-28 4 16 10 28-4Z', '#fffdf7']];
function drawing(g, key, parts, x, y, scale) {
  if (!made.has(key)) made.set(key, parts().map(p => [new Path2D(p[0]), ...p.slice(1)]));
  g.save(); g.translate(x, y); g.scale(scale, scale); g.lineCap = 'round'; const base = g.globalAlpha;
  for (const [path, fill, edge, thick, see] of made.get(key)) { g.globalAlpha = base * (see || 1); if (fill) { g.fillStyle = fill; g.fill(path); } if (edge) { g.strokeStyle = edge; g.lineWidth = thick; g.stroke(path); } }
  g.restore();
}
const faceAt = (g, id, mask, x, y, w) => drawing(g, id + (mask ? 'm' : ''), () => faceParts(id, mask), x, y, w / 100);

// ---- the painter ----
function shape(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); if (g.roundRect) return g.roundRect(x, y, w, h, r);
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); // older phones
}
function shade(g, on, blur = 12, down = 4) { g.shadowColor = on ? 'rgba(0,0,0,.38)' : 'transparent'; g.shadowBlur = blur * g.scaleBy; g.shadowOffsetY = down * g.scaleBy; }
function blend(g, y, h, [a, b]) { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, a); f.addColorStop(1, b); return f; }
function slab(g, b, fill, r, edge, thick = 1.5) { // a raised surface
  shade(g, true); g.fillStyle = Array.isArray(fill) ? blend(g, b.y, b.h, fill) : fill; shape(g, b.x, b.y, b.w, b.h, r); g.fill(); shade(g, false);
  if (edge) { g.strokeStyle = edge; g.lineWidth = thick; shape(g, b.x + thick / 2, b.y + thick / 2, b.w - thick, b.h - thick, r - thick / 2); g.stroke(); }
}
function ring(g, b, r) { g.save(); g.shadowColor = RING; g.shadowBlur = 16 * g.scaleBy; g.strokeStyle = RING; g.lineWidth = 4; shape(g, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, r + 1.5); g.stroke(); g.restore(); }
function felt(g, b, r, L) {
  const f = g.createRadialGradient(b.x + b.w / 2, b.y + b.h * .45, 0, b.x + b.w / 2, b.y + b.h * .45, Math.max(b.w, b.h) * .62); f.addColorStop(0, L.felt[0]); f.addColorStop(1, L.felt[1]);
  g.fillStyle = f; shape(g, b.x, b.y, b.w, b.h, r); g.fill();
}
const inner = (b, n) => ({ x: b.x + n, y: b.y + n, w: b.w - 2 * n, h: b.h - 2 * n });
function line(g, b, r) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.5; shape(g, b.x, b.y, b.w, b.h, r); g.stroke(); }
function hero(g, b, e, L) { // the friends in a wooden frame, one of them is the Chhupo Rustam
  slab(g, b, L.wood, 38, L.wood[1]); const q = inner(b, 11); felt(g, q, 27, L); g.strokeStyle = L.wood[1]; g.lineWidth = 2; g.stroke(); line(g, inner(q, 8), 20);
  g.save(); shape(g, q.x, q.y, q.w, q.h, 27); g.clip();
  const w = Math.min(q.h * .74, q.w * .29), mid = q.x + q.w / 2;
  for (const [id, at, k] of [[4, -1.62, .9], [6, 1.62, .9], [1, -.86, 1], [3, .86, 1], [8, 0, 1.13]]) { const s = w * k; faceAt(g, id, !at, mid + at * w - s / 2, q.y + q.h - s * 1.1, s); }
  g.restore();
}
function secret(g, b, e, L) { // the card with the word: a patterned back, or light paper when it is held
  slab(g, b, PAPER, 26, '#cfc5b2', 2); if (e.classList.contains('open')) { g.strokeStyle = L.felt[1]; g.lineWidth = 2; const q = inner(b, 12); shape(g, q.x, q.y, q.w, q.h, 17); g.stroke(); return; }
  const q = inner(b, 11); felt(g, q, 18, L); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.11)'; g.lineWidth = 1.5; g.beginPath();
  for (let i = -q.h; i < q.w; i += 22) { g.moveTo(q.x + i, q.y); g.lineTo(q.x + i + q.h, q.y + q.h); g.moveTo(q.x + i + q.h, q.y); g.lineTo(q.x + i, q.y + q.h); }
  g.stroke(); g.restore(); line(g, inner(q, 8), 12);
}
function person(g, b, e) { // light tile with the face, and the name on a coloured strip
  const strip = e.lastElementChild.offsetHeight, on = e.getAttribute('aria-pressed') === 'true', id = Number(e.querySelector('.fc').dataset.f);
  slab(g, b, on ? ['#ffe9b8', '#ffd98c'] : PAPER, 16); g.save(); shape(g, b.x, b.y, b.w, b.h, 16); g.clip(); g.fillStyle = WHO[id % 10]; g.fillRect(b.x, b.y + b.h - strip, b.w, strip); g.restore();
  if (on) ring(g, b, 16);
}
function face(g, b, e) {
  const small = b.w < 45, id = Number(e.dataset.f);
  if (small) { slab(g, b, PAPER, 11); g.save(); shape(g, b.x, b.y, b.w, b.h, 11); g.clip(); }
  faceAt(g, id, !!e.dataset.m, b.x, b.y + (small ? 2 : 0), b.w); if (small) g.restore();
}
function swatch(g, b, e) {
  const S = LOOKS[e.dataset.v], x = b.x + b.w / 2, y = b.y + b.h / 2, on = e.getAttribute('aria-pressed') === 'true';
  for (const [q, c] of [[21, on ? RING : '#ffffff'], [on ? 17 : 19, S.bg[0]], [13, S.wood[0]], [10, S.felt[0]]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
}
function ink(g, b, e, L, o) { // dark words, line by line, in the same font and place as the hidden ones on the page
  const s = getComputedStyle(e), rg = document.createRange(), lines = []; g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = DARK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (const n of e.childNodes) if (n.nodeType === 3) for (const c of (typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter().segment(n.data)].map(q => [q.index, q.segment]) : [...n.data.matchAll(/\S+\s*/g)].map(m => [m.index, m[0]]))) {
    rg.setStart(n, c[0]); rg.setEnd(n, c[0] + c[1].length); const q = rg.getClientRects()[0]; if (!q) continue; const l = lines[lines.length - 1];
    if (l && Math.abs(l.y - q.top) < q.height / 2) { l.t += c[1]; l.b = Math.max(l.b, q.right); l.a = Math.min(l.a, q.left); } else lines.push({ t: c[1], y: q.top, h: q.height, a: q.left, b: q.right });
  }
  const m = g.measureText('x'), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
  for (const l of lines) g.fillText(l.t.trim(), (l.a + l.b) / 2 - o.x, l.y - o.y + (up ? (l.h - up - down) / 2 + up : l.h * .75));
}
const PAINTERS = [ // the first one that fits an element is used
  ['.ink', ink], ['.hero', hero], ['#card', secret], ['.fc', face], ['.looks button', swatch], ['.grid button,.who', person],
  ['.mask', (g, b) => drawing(g, 'mask', () => MASK, b.x, b.y, b.w / 120)],
  ['.go.two', (g, b) => slab(g, b, PAPER, 17)], ['.go', (g, b, e, L) => slab(g, b, L.go, 17, 'rgba(255,255,255,.35)')],
  ['button[aria-pressed=true],.order li:first-child', (g, b, e, L) => slab(g, b, L.go, 13, 'rgba(255,255,255,.35)', 1)],
  ['button,.order li', (g, b, e, L) => slab(g, b, L.btn, 13, 'rgba(255,255,255,.22)', 1)],
  ['input', (g, b, e, L) => { g.fillStyle = L.field; shape(g, b.x, b.y, b.w, b.h, 13); g.fill(); g.strokeStyle = L.edge; g.lineWidth = 1.5; g.stroke(); }],
  ['.panel', (g, b, e, L) => slab(g, b, L.panel, 20, 'rgba(255,255,255,.2)', 1)],
], PAINTED = PAINTERS.map(p => p[0]).join();
function now() {
  if (!root) return;
  const L = LOOKS[name], w = document.documentElement.clientWidth, h = Math.max(innerHeight, Math.ceil(root.getBoundingClientRect().height));
  const scale = Math.min(devicePixelRatio || 1, 3, Math.sqrt(9e6 / (w * h))), pw = Math.round(w * scale), ph = Math.round(h * scale);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const g = cv.getContext('2d'); if (!g) return; const o = cv.getBoundingClientRect(); g.setTransform(scale, 0, 0, scale, 0, 0); g.scaleBy = scale;
  const top = Math.min(h, innerHeight), f = g.createRadialGradient(w / 2, top * .3, 0, w / 2, top * .3, top * .85); f.addColorStop(0, L.bg[0]); f.addColorStop(1, L.bg[1]); g.fillStyle = f; g.fillRect(0, 0, w, h);
  for (const e of root.querySelectorAll(PAINTED)) {
    if (!e.offsetWidth) continue;
    const q = e.getBoundingClientRect(), b = { x: q.x - o.x, y: q.y - o.y, w: q.width, h: q.height };
    g.save(); if (e.closest(':disabled')) g.globalAlpha = .45; PAINTERS.find(p => e.matches(p[0]))[1](g, b, e, L, o); g.restore();
  }
  document.documentElement.classList.add('painted'); // only now are the page's own dark words hidden
}
let booked = 0;
function soon() { booked ||= requestAnimationFrame(() => { booked = 0; now(); }); } // once per frame at most
function wear(n) { if (!Object.hasOwn(LOOKS, n)) return; name = n; try { localStorage.setItem(KEY, n); } catch {} document.documentElement.style.background = document.querySelector('meta[name=theme-color]').content = LOOKS[n].bg[1]; soon(); }
function start(el) {
  root = el; cv = document.getElementById('paper'); wear(name);
  new MutationObserver(soon).observe(el, { childList: true, subtree: true, characterData: true, attributes: true });
  new ResizeObserver(soon).observe(el); addEventListener('resize', soon); document.addEventListener('toggle', soon, true);
  document.fonts.ready.then(soon); document.fonts.addEventListener('loadingdone', soon);
}
return { start, now, wear, names: Object.keys(LOOKS), get name() { return name; } };
})();
