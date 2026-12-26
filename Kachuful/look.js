// The look. Every surface (background, table, cards, buttons, panels) is painted on one canvas behind the page, and the page itself holds only the words.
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
let look = kept(localStorage, 'kachufulLook'); if (!Object.hasOwn(LOOKS, look)) look = 'dusk';
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], INK = ['#2b3440', '#c0453b'];
const SUITS = [ // drawn in a 24 x 24 square
  'M12 2C9 6.500 3 9.500 3 14.500a4.500 4.500 0 0 0 8 2.800C10.900 19.500 10 21 8.500 22h7c-1.500-1-2.400-2.500-2.500-4.700a4.500 4.500 0 0 0 8-2.800C21 9.500 15 6.500 12 2Z',
  'M12 1.500c2 4 4.500 7.500 7.500 10.500-3 3-5.500 6.500-7.500 10.500-2-4-4.500-7.500-7.500-10.500 3-3 5.500-6.500 7.500-10.500Z',
  'M12 2a4.700 4.700 0 0 0-3.900 7.300A4.700 4.700 0 1 0 11 16.900C10.900 19.400 10 21 8.500 22h7c-1.500-1-2.400-2.600-2.500-5.100a4.700 4.700 0 1 0 2.900-7.600A4.700 4.700 0 0 0 12 2Z',
  'M12 22C9.500 17.500 2.500 13.500 2.500 8A5 5 0 0 1 12 5.800 5 5 0 0 1 21.500 8c0 5.500-7 9.500-9.500 14Z'];
const HEADS = { // jack: a turban with a feather, queen: a tiara, king: a crown. Drawn in a 48 x 34 square: gold shapes, white lines, white dots
  J: { gold: 'M7 30c-3-10 5-18 17-18s20 8 17 18ZM27 13c-2-7 2-12 8-13 1 6-2 11-8 13Z', line: 'M8 25c10-1 20-5 27-12M12 30c11-1 21-5 28-11', dots: [] },
  Q: { gold: 'M4 30c0-6 2-11 4-15l8 8 8-17 8 17 8-8c2 4 4 9 4 15ZM21 4a3 3 0 1 0 6 0a3 3 0 1 0-6 0ZM4.500 12a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0ZM38.500 12a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0Z', line: '', dots: [24, 23, 3] },
  K: { gold: 'M5 30 2 9l11 8L24 3l11 14 11-8-3 21Z', line: 'M6 25h36', dots: [24, 18, 2.5] } };
const shapes = new Map(), path = d => shapes.get(d) || shapes.set(d, new Path2D(d)).get(d);
function suitAt(g, s, x, y, size) { g.save(); g.translate(x, y); g.scale(size / 24, size / 24); g.fillStyle = INK[s % 2]; g.fill(path(SUITS[s])); g.restore(); }
// The marks on a card, drawn straight on the canvas in a 132 x 196 space. An SVG picture here could be darkened by a phone's dark mode before it reaches the canvas.
function cardMarks(g, c, small) { // small: on the table, with a bigger corner
  const s = suitOf(c), r = RANKS[rankOf(c)], red = s % 2, faint = g.globalAlpha;
  g.fillStyle = INK[red]; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `700 ${small ? 62 : 46}px Georgia,'Noto Serif',serif`;
  const wide = small ? 64 : 46, squeeze = r === '10' ? wide / g.measureText(r).width : 1;
  g.save(); g.translate(small ? 12 : 10, small ? 62 : 48); g.scale(squeeze, 1); g.fillText(r, 0, 0); g.restore();
  if (small) return suitAt(g, s, 52, 108, 72);
  suitAt(g, s, 12, 56, 30);
  if (HEADS[r]) {
    const H = HEADS[r];
    g.fillStyle = red ? '#fbe6dc' : '#e3e9f0'; shape(g, 52, 74, 70, 112, 10); g.fill();
    g.globalAlpha = faint * .35; g.strokeStyle = INK[red]; g.lineWidth = 1.5; shape(g, 57, 79, 60, 102, 7); g.stroke(); g.globalAlpha = faint;
    g.save(); g.translate(63, 88); g.fillStyle = red ? '#d9983a' : '#b98b35'; g.fill(path(H.gold)); g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 2; g.stroke(path(H.line));
    if (H.dots.length) { g.beginPath(); g.arc(...H.dots, 0, 7); g.fill(); } g.restore(); suitAt(g, s, 65, 128, 44);
  } else if (r === 'A') {
    g.save(); g.globalAlpha = faint * .3; g.strokeStyle = INK[red]; g.lineWidth = 2; g.lineCap = 'round';
    for (const [q, dash] of [[40, []], [45, [2, 7]]]) { g.setLineDash(dash); g.beginPath(); g.arc(84, 132, q, 0, 2 * Math.PI); g.stroke(); } g.restore(); suitAt(g, s, 56, 104, 56);
  } else suitAt(g, s, 54, 116, 64);
}

// ---- the painter ----
const landing = { card: -1, at: 0 }; // the card that was just played slides in
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function shape(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function shade(g, on, blur = 12, down = 4) { g.shadowColor = on ? 'rgba(0,0,0,.38)' : 'transparent'; g.shadowBlur = blur * g.scaleBy; g.shadowOffsetY = down * g.scaleBy; }
function blend(g, y, h, [a, b]) { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, a); f.addColorStop(1, b); return f; }
function slab(g, b, fill, r, edge, thick = 1.5) { // a raised surface
  shade(g, true); g.fillStyle = Array.isArray(fill) ? blend(g, b.y, b.h, fill) : fill; shape(g, b.x, b.y, b.w, b.h, r); g.fill(); shade(g, false);
  if (edge) { g.strokeStyle = edge; g.lineWidth = thick; shape(g, b.x + thick / 2, b.y + thick / 2, b.w - thick, b.h - thick, r - thick / 2); g.stroke(); }
}
function ring(g, b, r, glow) { g.save(); if (glow) { g.shadowColor = RING; g.shadowBlur = 18 * g.scaleBy; } g.strokeStyle = RING; g.lineWidth = 3.5; shape(g, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, r + 1.5); g.stroke(); g.restore(); }
function tableTop(g, b, e, L) {
  const W = 13, r = 130; slab(g, b, L.wood, r, L.wood[1], 1.5);
  const f = g.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 0, b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) * .6); f.addColorStop(0, L.felt[0]); f.addColorStop(1, L.felt[1]);
  g.fillStyle = f; shape(g, b.x + W, b.y + W, b.w - 2 * W, b.h - 2 * W, r - W); g.fill(); g.strokeStyle = L.wood[1]; g.lineWidth = 2; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.5; shape(g, b.x + W + 11, b.y + W + 11, b.w - 2 * W - 22, b.h - 2 * W - 22, r - W - 11); g.stroke();
}
function playingCard(g, b, e) {
  const c = Number(e.dataset.c), small = !!e.dataset.small, r = b.w * (small ? .136 : .114);
  let dx = 0, dy = 0, turn = Number(e.dataset.turn || 0);
  if (small && c === landing.card) { const k = (1 - Math.min(1, (performance.now() - landing.at) / 280)) ** 3; dx = (e.dataset.x - .5) * 90 * k; dy = (e.dataset.y - .5) * 150 * k; turn += 14 * k; }
  g.save(); g.translate(b.x + b.w / 2 + dx, b.y + b.h / 2 + dy); g.rotate(turn * Math.PI / 180); const q = { x: -b.w / 2, y: -b.h / 2, w: b.w, h: b.h };
  shade(g, true, 7, 2); g.fillStyle = PAPER[0]; shape(g, q.x, q.y, q.w, q.h, r); g.fill(); shade(g, false);
  g.strokeStyle = '#c3c8cd'; g.lineWidth = 1; shape(g, q.x + .5, q.y + .5, q.w - 1, q.h - 1, r); g.stroke();
  g.save(); g.translate(q.x, q.y); g.scale(q.w / 132, q.h / 196); if (e.classList.contains('no')) g.globalAlpha *= .42; cardMarks(g, c, small); g.restore(); // a card that cannot be played now stays white, with pale marks
  if (e.classList.contains('best') || e.classList.contains('sel')) ring(g, q, r);
  g.restore();
}
function seat(g, b, e) {
  const has = c => e.classList.contains(c), strip = e.firstChild.offsetHeight, r = 13; if (has('off')) g.globalAlpha = .55;
  slab(g, b, has('turn') ? ['#ffe9b8', '#ffd98c'] : PAPER, r); g.save(); shape(g, b.x, b.y, b.w, b.h, r); g.clip(); g.fillStyle = WHO[e.dataset.who % 10]; g.fillRect(b.x, b.y, b.w, strip); g.restore();
  if (has('turn') || has('win')) ring(g, b, r, has('turn'));
}
function chip(g, b, e, L) { // a counter to say your number with
  const x = b.x + b.w / 2, y = b.y + b.h / 2, r = Math.min(b.w, b.h) / 2, disc = (q, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  shade(g, true, 7, 3); disc(r, L.go[1]); shade(g, false);
  g.fillStyle = PAPER[0]; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - .17, a + .17); g.fill(); }
  disc(r * .76, PAPER[0]); g.strokeStyle = L.go[0]; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * .68, 0, 7); g.stroke();
}
function swatch(g, b, e) {
  const S = LOOKS[e.dataset.look], x = b.x + b.w / 2, y = b.y + b.h / 2, on = e.getAttribute('aria-pressed') === 'true';
  for (const [q, c] of [[23, on ? RING : '#ffffff'], [on ? 19 : 21, S.bg[0]], [14, S.wood[0]], [10.5, S.felt[0]]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
}
function ink(g, b, e) { // dark words, in the same font and place as the hidden ones on the page
  const s = getComputedStyle(e); let words = e.textContent; g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = DARK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  if (g.measureText(words).width > b.w + 1) { const parts = [...new Intl.Segmenter().segment(words)].map(q => q.segment); while (parts.length && g.measureText(parts.join('') + '…').width > b.w) parts.pop(); words = parts.join('') + '…'; }
  const m = g.measureText('0'); g.fillText(words, b.x + b.w / 2, b.y + b.h / 2 + m.actualBoundingBoxAscent / 2);
}
const PAINTERS = [ // the first one that fits an element is used
  ['.ink', ink], ['.card', playingCard], ['.seat', seat], ['.felt,.fan', tableTop],
  ['.suit', (g, b, e) => { slab(g, b, PAPER[0], 10); suitAt(g, Number(e.dataset.s), b.x + b.w * .175, b.y + b.h * .175, b.w * .65); }],
  ['.face', (g, b, e) => slab(g, b, WHO[e.dataset.who % 10], 99, '#ffffff', 2)],
  ['.looks button', swatch], ['.nums button', chip],
  ['.go.two', (g, b) => slab(g, b, PAPER, 17)], ['.red,.warn', (g, b) => slab(g, b, RED, 14)],
  ['.go', (g, b, e, L) => slab(g, b, L.go, 17, 'rgba(255,255,255,.35)')], ['.gold,button[aria-pressed=true]', (g, b, e, L) => slab(g, b, L.go, 13)],
  ['button', (g, b, e, L) => slab(g, b, L.btn, 13, 'rgba(255,255,255,.22)', 1)], ['input,select', (g, b, e, L) => { g.fillStyle = L.field; shape(g, b.x, b.y, b.w, b.h, 13); g.fill(); g.strokeStyle = L.edge; g.lineWidth = 1.5; g.stroke(); }],
  ['.rk.me', (g, b, e, L) => { g.fillStyle = 'rgba(255,255,255,.13)'; shape(g, b.x, b.y, b.w, b.h, 13); g.fill(); g.strokeStyle = RING; g.lineWidth = 2; g.stroke(); }],
  ['.box,.trump', (g, b, e, L) => slab(g, b, L.panel, 18, 'rgba(255,255,255,.2)', 1)],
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
    g.save(); if (e.closest(':disabled')) g.globalAlpha = .4; if (e.closest('.off')) g.globalAlpha = .55; PAINTERS.find(p => e.matches(p[0]))[1](g, b, e, L); g.restore();
  }
}
let booked = 0;
function paint() { // once per frame at most
  booked ||= requestAnimationFrame(() => {
    booked = 0; paintOn(document.getElementById('paper'), app, document.documentElement.clientWidth, Math.max(innerHeight, Math.ceil(app.getBoundingClientRect().height)));
    if (dlg.open) paintOn(dlg.querySelector('canvas'), dlg, dlg.clientWidth, Math.max(dlg.clientHeight, dlg.querySelector('.stack').offsetHeight + 36));
    if (landing.card >= 0) { if (performance.now() - landing.at < 300) paint(); else landing.card = -1; }
  });
}
function wear(name) { look = name; document.documentElement.style.background = document.querySelector('meta[name=theme-color]').content = LOOKS[name].bg[1]; paint(); }
