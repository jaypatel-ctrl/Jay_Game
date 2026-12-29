// The look. Every surface (background, bubbles, buttons, panels) is painted on one canvas behind the page, and the page itself holds only the words.
// Reason: some phone browsers, Samsung Internet for one, repaint a page's colours, gradients and pictures in dark mode, whatever the page asks for. They leave shapes drawn on a canvas alone.
// They also turn dark words light. So words on the page are always light, and dark words on a light surface (class "ink") are painted on the canvas too.
const LOOKS = {
  dusk:  { bg: ['#344a5a', '#1f2e3a'], panel: '#3b5263', field: '#22323e', edge: '#7f9bae', btn: '#4d687b', felt: ['#5fb0a4', '#33786f'], wood: ['#c08a56', '#7d5330'], go: ['#e0702f', '#bf5218'] },
  plum:  { bg: ['#4b3d57', '#2c2336'], panel: '#574866', field: '#33293e', edge: '#a28fb5', btn: '#6b5a7c', felt: ['#8f7fc4', '#5b4b91'], wood: ['#d1a06a', '#86592f'], go: ['#d8604f', '#b54236'] },
  cocoa: { bg: ['#54443a', '#30261f'], panel: '#624f43', field: '#382c24', edge: '#b59a85', btn: '#77614f', felt: ['#7fae7a', '#4b7a4d'], wood: ['#cf9d62', '#84592f'], go: ['#d2662c', '#ad4b17'] },
  ocean: { bg: ['#1f4f63', '#10303f'], panel: '#28606f', field: '#123543', edge: '#74aebc', btn: '#377687', felt: ['#5b9fd0', '#2f6a99'], wood: ['#d9b27a', '#8f6a3b'], go: ['#d9692b', '#b64d15'] },
};
const PAPER = ['#ffffff', '#f3eee4'], DARK = '#262f38', RING = '#ffc65c', RED = '#b8433a';
const WHO = ['#b0532f', '#2b7590', '#6d5fa8', '#3f7c45', '#a24a72', '#8a6a1d', '#436bab', '#22796c', '#8c4e97', '#66645f'];
let look = kept(localStorage, 'vaatLook'); if (!Object.hasOwn(LOOKS, look)) look = 'plum';

// ---- the painter ----
function shape(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function shade(g, on, blur = 12, down = 4) { g.shadowColor = on ? 'rgba(0,0,0,.38)' : 'transparent'; g.shadowBlur = blur * g.scaleBy; g.shadowOffsetY = down * g.scaleBy; }
function blend(g, y, h, [a, b]) { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, a); f.addColorStop(1, b); return f; }
function slab(g, b, fill, r, edge, thick = 1.5) { // a raised surface
  shade(g, true); g.fillStyle = Array.isArray(fill) ? blend(g, b.y, b.h, fill) : fill; shape(g, b.x, b.y, b.w, b.h, r); g.fill(); shade(g, false);
  if (edge) { g.strokeStyle = edge; g.lineWidth = thick; shape(g, b.x + thick / 2, b.y + thick / 2, b.w - thick, b.h - thick, r - thick / 2); g.stroke(); }
}
function ring(g, b, r, glow) { g.save(); if (glow) { g.shadowColor = RING; g.shadowBlur = 18 * g.scaleBy; } g.strokeStyle = RING; g.lineWidth = 3.5; shape(g, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, r + 1.5); g.stroke(); g.restore(); }
function bubble(g, b, e) { // a thought: a white cloud-like panel with two small bubbles going down to the head that thinks it
  const r = Math.min(34, b.h / 2), side = e.dataset.side === 'right' ? -1 : 1, x = side > 0 ? b.x + (e.closest('.own') ? 62 : 34) : b.x + b.w - 34;
  slab(g, b, PAPER, r); shade(g, true, 6, 2); g.fillStyle = PAPER[1];
  for (const [dx, dy, q] of [[0, 11, 7], [-13, 23, 4.5]]) { g.beginPath(); g.arc(x + dx * side, b.y + b.h + dy, q, 0, 7); g.fill(); } shade(g, false);
  if (e.classList.contains('right')) ring(g, b, r);
}
function swatch(g, b, e) {
  const S = LOOKS[e.dataset.look], x = b.x + b.w / 2, y = b.y + b.h / 2, on = e.getAttribute('aria-pressed') === 'true';
  for (const [q, c] of [[23, on ? RING : '#ffffff'], [on ? 19 : 21, S.bg[0]], [14, S.wood[0]], [10.5, S.felt[0]]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
}
const segs = s => [...new Intl.Segmenter().segment(s)].map(q => q.segment);
function ink(g, b, e) { // dark words, in the same font and place as the hidden ones on the page; long ones get smaller, then are cut
  const s = getComputedStyle(e); let words = e.textContent, size = parseFloat(s.fontSize); const font = () => g.font = `${s.fontWeight} ${size}px ${s.fontFamily}`;
  font(); g.fillStyle = DARK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  while (size > 15 && g.measureText(words).width > b.w) { size--; font(); }
  if (g.measureText(words).width > b.w + 1) { const p = segs(words); while (p.length && g.measureText(p.join('') + '…').width > b.w) p.pop(); words = p.join('') + '…'; }
  const m = g.measureText('0'); g.fillText(words, b.x + b.w / 2, b.y + b.h / 2 + m.actualBoundingBoxAscent / 2);
}
const PAINTERS = [ // the first one that fits an element is used
  ['.ink', ink], ['.think', bubble],
  ['.face', (g, b, e) => slab(g, b, WHO[e.dataset.who % 10], 99, '#ffffff', 2)],
  ['.looks button', swatch], ['.ans', (g, b, e, L) => slab(g, b, e.dataset.a === '1' ? '#2f7a58' : e.dataset.a === '0' ? '#5a6472' : e.dataset.a === '3' ? '#2b6f8a' : L.btn, 15, 'rgba(255,255,255,.35)', 1)],
  ['.go.two', (g, b) => slab(g, b, PAPER, 17)], ['.red,.warn,.lie', (g, b) => slab(g, b, RED, 14)],
  ['.go', (g, b, e, L) => slab(g, b, L.go, 17, 'rgba(255,255,255,.35)')], ['.gold,button[aria-pressed=true]', (g, b, e, L) => slab(g, b, L.go, 13)],
  ['button', (g, b, e, L) => slab(g, b, L.btn, 13, 'rgba(255,255,255,.22)', 1)], ['input,select', (g, b, e, L) => { g.fillStyle = L.field; shape(g, b.x, b.y, b.w, b.h, 13); g.fill(); g.strokeStyle = L.edge; g.lineWidth = 1.5; g.stroke(); }],
  ['.box', (g, b, e, L) => slab(g, b, L.panel, 18, 'rgba(255,255,255,.2)', 1)],
], PAINTED = PAINTERS.map(p => p[0]).join();
function paintOn(cv, root, w, h) {
  const L = LOOKS[look], scale = Math.min(devicePixelRatio || 1, 3, Math.sqrt(9e6 / (w * h))), pw = Math.round(w * scale), ph = Math.round(h * scale);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const g = cv.getContext('2d'), o = cv.getBoundingClientRect(); g.setTransform(scale, 0, 0, scale, 0, 0); g.scaleBy = scale;
  if (root === dlg) { g.fillStyle = L.panel; g.fillRect(0, 0, w, h); }
  else { const top = Math.min(h, innerHeight), f = g.createRadialGradient(w / 2, top * .3, 0, w / 2, top * .3, top * .85); f.addColorStop(0, L.bg[0]); f.addColorStop(1, L.bg[1]); g.fillStyle = f; g.fillRect(0, 0, w, h); }
  for (const e of root.querySelectorAll(PAINTED)) {
    if (!e.offsetWidth) continue;
    const q = e.getBoundingClientRect(), b = { w: e.offsetWidth, h: e.offsetHeight }; b.x = q.x - o.x + (q.width - b.w) / 2; b.y = q.y - o.y + (q.height - b.h) / 2;
    g.save(); if (e.closest(':disabled')) g.globalAlpha = .4; if (e.closest('.off')) g.globalAlpha = .5; PAINTERS.find(p => e.matches(p[0]))[1](g, b, e, L); g.restore();
  }
}
let booked = 0;
function paint() { // once per frame at most
  booked ||= requestAnimationFrame(() => {
    booked = 0; paintOn(document.getElementById('paper'), app, document.documentElement.clientWidth, Math.max(innerHeight, Math.ceil(app.getBoundingClientRect().height)));
    if (dlg.open) paintOn(dlg.querySelector('canvas'), dlg, dlg.clientWidth, Math.max(dlg.clientHeight, dlg.querySelector('.stack').offsetHeight + 36));
  });
}
function wear(name) { look = name; document.documentElement.style.background = document.querySelector('meta[name=theme-color]').content = LOOKS[name].bg[1]; paint(); }
