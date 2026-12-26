// The first-person view: a rooftop panorama that turns with the kite, and everything drawn over it.
// The sky is one shared space of 400 x 800 units (WW x WH), the same for every phone. P() turns a point of it into a point on this screen.
const c = document.getElementById('c'), x = c.getContext('2d'), $ = id => document.getElementById(id);
const WW = 400, WH = 800, BASE = 730;             // BASE: height of the hands that hold the strings
const DEG = Math.PI / 180, SIDE = .17, RISE = .134, HORIZON = 446; // degrees per unit, and the height that is level with the eye
const COLS = [['#e53935', '#fdd835'], ['#1e88e5', '#ffffff'], ['#43a047', '#ff9800'], ['#8e24aa', '#f06292'], ['#212121', '#ffeb3b'], ['#fb8c00', '#3949ab']];
let W, H, R, night = false, wind = 12, T = 0;
const cam = { yaw: 0, pitch: 8, fov: 78, f: 1, sy: 0, cy: 1, sp: 0, cp: 1 };

function poly(g, col, ...p) { g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
function rect(g, col, a, b, w, h) { g.fillStyle = col; g.fillRect(a, b, w, h); }
function disc(g, col, a, b, r) { g.fillStyle = col; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
function pill(col, a, b, w, h, r = h / 2) { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, v * k | 0)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
const gu = n => String(n).replace(/\d/g, d => '૦૧૨૩૪૫૬૭૮૯'[d]);
function outline(s, a, b, font, col = '#fff', edge = '#000b') { x.font = font; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = edge; x.strokeText(s, a, b); x.fillStyle = col; x.fillText(s, a, b); }
const label = (s, a, b) => outline(s, a, b, 'bold 12px system-ui');

// ---- camera ----
function aim(yaw, pitch, fov) {
  Object.assign(cam, { yaw, pitch, fov });
  const tall = Math.tan(fov / 2 * DEG), half = Math.min(tall, 1 * H / W); // never wider than 90 degrees, on a phone held sideways
  cam.f = H / 2 / half; cam.half = half; cam.sy = Math.sin(yaw * DEG); cam.cy = Math.cos(yaw * DEG); cam.sp = Math.sin(pitch * DEG); cam.cp = Math.cos(pitch * DEG);
}
function look(az, el) { // a direction in degrees -> screen
  const ce = Math.cos(el * DEG), X = Math.sin(az * DEG) * ce, Y = Math.cos(az * DEG) * ce, Z = Math.sin(el * DEG);
  const r = X * cam.cy - Y * cam.sy, f = X * cam.sy + Y * cam.cy, d = Math.max(.05, f * cam.cp + Z * cam.sp), u = Z * cam.cp - f * cam.sp;
  return { x: W / 2 + r / d * cam.f, y: H / 2 - u / d * cam.f };
}
const P = (a, b) => look((a - WW / 2) * SIDE, (HORIZON - b) * RISE);
const unit = () => cam.f * SIDE * DEG;            // screen pixels per sky unit
const kiteSize = z => Math.max(7, 33 / Math.sqrt(z) * unit());
const tilt = a => Math.atan2(Math.sin(a) * SIDE, Math.cos(a) * RISE);
function follow(k, hx, dt) { // turn towards the kite, keep the string in the hand in view, and look closer when it is far away
  const far = Math.min(1, (k.z - 1) / 14), yaw = ((k.x - WW / 2) * .74 + (hx - WW / 2) * .26) * SIDE, pitch = 5 + ((HORIZON - Math.min(k.y, 460)) * RISE - 12) * .5, e = dt ? 1 - Math.exp(-3.2 * dt) : 1;
  cam.next = [cam.yaw + (yaw - cam.yaw) * e, cam.pitch + (pitch - cam.pitch) * e, cam.fov + (78 - 15 * far - cam.fov) * e]; // used from the next frame on, so everything in one frame agrees
}

// ---- the city: a picture of 180 x 115 degrees seen from the terrace ----
// It is read as raw pixels into WebGL, never as an <img>, because some phones darken page pictures in dark mode.
const gc = $('g'), gl = gc.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }), flat = gl ? null : gc.getContext('2d');
const SKY = { day: null, night: null }; let shown = '', uni = null;
function setupGL() {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a;varying highp vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision highp float;varying highp vec2 v;uniform sampler2D t;uniform vec2 h;uniform vec4 r;
void main(){vec3 d=vec3(v.x*h.x,1.,v.y*h.y);d=vec3(d.x,d.y*r.w-d.z*r.z,d.y*r.z+d.z*r.w);d=normalize(vec3(d.x*r.y+d.y*r.x,d.y*r.y-d.x*r.x,d.z));
gl_FragColor=vec4(texture2D(t,vec2(atan(d.x,d.y)/3.14159265+.5,(1.22173-asin(clamp(d.z,-1.,1.)))/2.007129)).rgb,1.);}`));
  gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  uni = { h: gl.getUniformLocation(p, 'h'), r: gl.getUniformLocation(p, 'r') }; gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  shown = '';
}
async function loadSky(name) {
  if (SKY[name]) return; SKY[name] = 'loading';
  for (let i = 0; i < 4; i++) try {
    const r = await fetch(name + '.webp'); if (!r.ok) throw 0; const b = await r.blob(), max = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096;
    let m = await createImageBitmap(b); if (m.width > max) m = await createImageBitmap(m, { resizeWidth: max, resizeHeight: Math.round(m.height * max / m.width) });
    SKY[name] = m; return;
  } catch { await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
  SKY[name] = null;
}
function city() {
  const name = night ? 'night' : 'day', m = SKY[name], ready = m && m !== 'loading'; if (!m) loadSky(name);
  if (gl && !gl.isContextLost()) {
    if (!ready) { const q = night ? [.05, .06, .13] : [.55, .7, .85]; gl.clearColor(...q, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (shown !== name) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m); shown = name; }
    gl.uniform2f(uni.h, cam.half * W / H, cam.half); gl.uniform4f(uni.r, cam.sy, cam.cy, cam.sp, cam.cp); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else if (flat) { // no WebGL: copy the matching part of the picture without bending it
    flat.fillStyle = night ? '#0d1021' : '#8cb3d9'; flat.fillRect(0, 0, W * R, H * R); if (!ready) return;
    const ppd = m.width / 180, h = 2 * Math.atan(cam.half) / DEG, w = 2 * Math.atan(cam.half * W / H) / DEG; flat.drawImage(m, (90 + cam.yaw - w / 2) * ppd, (70 - cam.pitch - h / 2) * ppd, w * ppd, h * ppd, 0, 0, W * R, H * R);
  }
}
function size() {
  R = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = gc.width = Math.round(W * R); c.height = gc.height = Math.round(H * R); x.setTransform(R, 0, 0, R, 0, 0);
  if (gl) gl.viewport(0, 0, gc.width, gc.height); aim(cam.yaw, cam.pitch, cam.fov);
}
if (gl) { setupGL(); gc.addEventListener('webglcontextlost', e => e.preventDefault()); gc.addEventListener('webglcontextrestored', setupGL); }
addEventListener('resize', size); size();

// ---- strings and kites ----
const sagPts = (a, b, s) => { const m = { x: (a.x + b.x) / 2 + s * .5, y: (a.y + b.y) / 2 + s }, o = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; o.push({ x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, y: u * u * a.y + 2 * u * t * m.y + t * t * b.y }); } return o; };
function trace(p) { x.beginPath(); x.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2); const l = p[p.length - 1]; x.lineTo(l.x, l.y); }
function string(p, col, w = 1) { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; trace(p); x.stroke(); x.lineCap = 'butt'; }
function kite(k, cols, s, t = 0) { // a paper patang: spine, bent bow, and a small fan at the bottom
  const [A_, B] = cols, m = -s * .1; x.save(); x.translate(k.x, k.y); x.rotate(k.a); x.scale(.93 + .05 * Math.sin(t * 2.3 + s), 1); x.lineJoin = 'round';
  x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .98, m); x.lineTo(0, s); x.lineTo(-s * .98, m); x.closePath(); x.fillStyle = A_; x.fill();
  if (s > 5) {
    x.save(); x.clip(); const kind = cols === COLS[1] || cols === COLS[4] ? 1 : cols === COLS[2] || cols === COLS[5] ? 2 : 0; x.fillStyle = B;
    if (kind === 1) { x.beginPath(); x.arc(0, m, s * .4, 0, 7); x.fill(); x.fillStyle = A_; x.beginPath(); x.arc(0, m - s * .13, s * .33, 0, 7); x.fill(); } // moon
    else if (kind === 2) { x.beginPath(); x.moveTo(-s, m); x.lineTo(0, -s * .42); x.lineTo(s, m); x.lineTo(0, s * .34); x.fill(); x.fillStyle = A_; x.beginPath(); x.moveTo(-s * .5, m); x.lineTo(0, -s * .22); x.lineTo(s * .5, m); x.lineTo(0, s * .1); x.fill(); } // eye
    else { x.fillRect(-s, m, s, s * 2); x.fillRect(0, -s, s, s + m); } // quarters
    const g = x.createLinearGradient(-s, -s, s, s); g.addColorStop(0, '#ffffff66'); g.addColorStop(.45, '#ffffff00'); g.addColorStop(1, '#00000055'); x.fillStyle = g; x.fillRect(-s, -s, 2 * s, 2 * s);
    if (night) { x.fillStyle = '#0a103d55'; x.fillRect(-s, -s, 2 * s, 2 * s); } x.restore();
  }
  poly(x, B, 0, s * .8, s * .34, s * 1.26, 0, s * 1.16, -s * .34, s * 1.26);
  x.strokeStyle = '#00000040'; x.lineWidth = Math.max(.5, s * .02); x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .98, m); x.lineTo(0, s); x.lineTo(-s * .98, m); x.closePath(); x.stroke();
  x.strokeStyle = '#6b4726'; x.lineWidth = Math.max(.8, s * .055); x.beginPath(); x.moveTo(0, -s); x.lineTo(0, s); x.moveTo(-s * .98, m); x.quadraticCurveTo(0, -s * 1.2, s * .98, m); x.stroke(); x.restore();
}
function drawKite(k, cols, name, t) { const q = P(k.x, k.y), s = kiteSize(k.z); q.a = tilt(k.a); kite(q, cols, s, t); if (name) { edge(q, cols, name); label(name, q.x, q.y + s * 1.35 + 13); } }
function edge(q, cols, name) { // a kite outside the picture gets an arrow at the side
  if (q.x > -8 && q.x < W + 8) return; const right = q.x > 0, a = right ? W - 12 : 12, d = right ? 1 : -1, b = Math.max(120, Math.min(H * .6, q.y));
  poly(x, '#fff', a + 9 * d, b, a - 7 * d, b - 11, a - 7 * d, b + 11); poly(x, cols[0], a + 6 * d, b, a - 5 * d, b - 8, a - 5 * d, b + 8); x.font = 'bold 12px system-ui'; const w = x.measureText(name).width / 2; label(name, right ? W - 24 - w : 24 + w, b + 4);
}
function tukkal(p) { for (let i = 3; i <= 6; i++) { const q = p[i]; disc(x, '#ffb34733', q.x, q.y + 7, 10); rect(x, ['#ff8a3d', '#ffd54f', '#ff5f8a', '#7be0ff'][i % 4], q.x - 3, q.y + 3, 6, 8); rect(x, '#fff8c9', q.x - 1.2, q.y + 5, 2.4, 4); } }

// ---- your own hand, holding the string ----
function limb(col, line, w, ...p) { // a rounded finger or arm with an edge line
  x.lineCap = x.lineJoin = 'round'; for (const [k, ww] of [[line, w + 2.4], [col, w]]) { x.strokeStyle = k; x.lineWidth = ww; x.beginPath(); x.moveTo(p[0], p[1]); if (p.length > 4) x.quadraticCurveTo(p[2], p[3], p[4], p[5]); else x.lineTo(p[2], p[3]); x.stroke(); }
}
function firki(a, b, reel, turn, col) { // the reel of string, lying on the wall
  x.save(); x.translate(a, b); x.rotate(-.12);
  const wood = x.createLinearGradient(0, -26, 0, 26); wood.addColorStop(0, night ? '#8a6a4c' : '#d9a566'); wood.addColorStop(1, night ? '#47301f' : '#7a4a22'); x.fillStyle = wood; for (const q of [[-62, -5, 124, 10, 5], [-34, -25, 8, 50, 4], [26, -25, 8, 50, 4]]) { x.beginPath(); x.roundRect(...q); x.fill(); }
  const r = 9 + 13 * reel / 100, th = x.createLinearGradient(0, -r, 0, r); th.addColorStop(0, shade(col, 1.35)); th.addColorStop(.45, col); th.addColorStop(1, shade(col, .5)); x.fillStyle = th; x.fillRect(-26, -r, 52, 2 * r);
  x.strokeStyle = '#ffffff38'; x.lineWidth = 1; for (let i = 0; i < 7; i++) { const u = -26 + ((i * 8 + turn * 9) % 52 + 52) % 52; x.beginPath(); x.moveTo(u, -r); x.lineTo(u - 3, r); x.stroke(); } x.restore();
}
let turn = 0;
function myHand(line, k, stick, mode, dt, t) { // line: the string in screen points, from the terrace up. Returns the string from the hand up
  const Y = H - Math.max(118, Math.min(172, H * .19)); let i = 1; while (i < line.length - 1 && line[i].y > Y) i++;
  const p = line[i - 1], q = line[i], u = Math.max(0, Math.min(1, (p.y - Y) / (p.y - q.y || 1))), tug = mode === 1 ? 9 + 7 * Math.sin(t * 17) : mode === 2 ? -9 : 0;
  const a = Math.max(70, Math.min(W - 118, p.x + (q.x - p.x) * u)) + stick.x * 20, b = Y + stick.y * 16 + tug + Math.sin(t * 1.7) * 1.5, s = Math.max(.6, Math.min(1.05, W / 400, H / 600));
  turn += dt * (mode === 2 ? 14 : mode === 1 ? -8 : 0); const fx = Math.min(W * .5, W - 190) + 8, fy = H - 20; firki(fx, fy, k.reel, turn, night ? '#97265b' : '#e0317c');
  const sk = night ? ['#7a5647', '#8d6654', '#3b2620'] : ['#c98a62', '#dba079', '#7a4a31']; // skin, lit skin, edge
  string([{ x: a, y: b + 20 }, { x: a + 6, y: (b + fy) / 2 + 26 }, { x: fx, y: fy - 14 }], '#ffffffcc', 1.5);
  x.save(); x.translate(a, b); x.scale(s, s);
  limb(sk[0], sk[2], 44, -210, 215, -110, 105, -34, 24); limb(sk[1] + '99', sk[1] + '00', 13, -196, 180, -110, 88, -44, 20); // arm from the lower left
  const cloth = night ? ['#5c6488', '#3c4263'] : ['#fbf3e2', '#cdbfa3']; limb(cloth[0], cloth[1], 62, -235, 245, -190, 185, -138, 128); limb(cloth[1], cloth[1], 5, -161, 101, -116, 152); // sleeve and cuff
  limb('#c62828', '#7f1d1d', 4, -86, 40, -66, 52, -60, 82); disc(x, '#ffc83d', -69, 54, 4.5); // red thread on the wrist
  limb(sk[0], sk[2], 52, -22, 2, -14, 8); // palm
  x.restore();
  const start = { x: a + 2 * s, y: b - 16 * s }, out = [start, ...line.slice(i)]; for (let j = 1; j < Math.min(3, out.length - 1); j++) out[j] = { x: out[j].x + stick.x * 10 / j, y: out[j].y };
  string(out, '#0003', 3.2); string(out, '#fff', 1.7); x.save(); x.translate(a, b); x.scale(s, s);
  for (const [y, l, w] of [[25, 9, 15], [10, 15, 17], [-6, 17, 18]]) { limb(sk[0], sk[2], w, -30, y - 2, l * .3, y - 5, l, y + 2); limb(sk[1], sk[1], w * .3, -22, y - 6, l * .5, y - 7); }
  limb(sk[0], sk[2], 17, -30, -20, -4, -34, 14, -20); limb(sk[1], sk[1], 5, -22, -26, 2, -28); // first finger
  limb(sk[0], sk[2], 17, -42, -8, -30, -36, -3, -33); limb(sk[1], sk[1], 5, -36, -18, -26, -33, -14, -35); limb(night ? '#a98a7e' : '#f0c6ab', night ? '#a98a7e' : '#f0c6ab', 6, -4, -36, 0, -35); // thumb and nail
  x.restore(); return out;
}

// ---- people on the roofs around, who catch falling kites ----
const ROOFS = [ // the open roofs in the picture: left and right end and height in degrees, distance in metres
  { y0: -34.3, y1: -19.5, e: -17.42, d: 27 },
  { y0: -14.3, y1: -3.7, e: -11.72, d: 36 },
  { y0: 2.3, y1: 17.6, e: -20.70, d: 24 },
  { y0: 18.7, y1: 29.2, e: -10.30, d: 40 },
  { y0: -2.3, y1: 5.3, e: -6.37, d: 58 }];
const SHIRT = ['#c2185b', '#1565c0', '#2e7d32', '#ef6c00', '#e8e8e8', '#6a1b9a', '#d32f2f', '#00838f', '#2c3440'];
const crowd = ROOFS.flatMap((r, i) => Array.from({ length: [6, 5, 6, 5, 3][i] || 4 }, (_, j, n = [6, 5, 6, 5, 3][i] || 4) => { const u = (j + .3 + Math.random() * .4) / n; return { r, u, home: u, col: SHIRT[(i * 4 + j) % 9], ph: Math.random() * 7, pole: j % 4 === 1, got: null, gt: 0, run: false }; })).sort((a, b) => b.r.d - a.r.d);
const roofAt = (r, u) => look(r.y0 + (r.y1 - r.y0) * u, r.e);
function man(p, t) {
  const at = roofAt(p.r, p.u), s = 1.75 / p.r.d * cam.f / 30, dark = night ? .42 : 1; if (at.x < -40 || at.x > W + 40) return;
  const step = p.run ? Math.sin(t * 14 + p.ph) * 4 * s : 0, a = at.x, b = at.y - (p.got ? Math.abs(Math.sin(t * 8)) * 5 * s : 0), skin = shade('#9a6844', dark);
  x.fillStyle = '#0003'; x.beginPath(); x.ellipse(a + 5 * s, at.y, 9 * s, 2 * s, 0, 0, 7); x.fill();
  x.lineCap = 'round'; x.strokeStyle = shade('#2b2b3a', dark); x.lineWidth = 3 * s; x.beginPath(); x.moveTo(a - 1.6 * s, b - 11 * s); x.lineTo(a - 2.5 * s + step, b); x.moveTo(a + 1.6 * s, b - 11 * s); x.lineTo(a + 2.5 * s - step, b); x.stroke();
  x.fillStyle = shade(p.col, dark); x.beginPath(); x.roundRect(a - 3.8 * s, b - 21.5 * s, 7.6 * s, 12 * s, 2.6 * s); x.fill(); rect(x, '#00000026', a + 1.2 * s, b - 21 * s, 2.6 * s, 11 * s);
  disc(x, skin, a, b - 25 * s, 2.9 * s); disc(x, shade('#1b110b', dark), a, b - 26.3 * s, 2.7 * s);
  const up = p.run || p.got || Math.sin(t * .4 + p.ph * 3) > .2; x.strokeStyle = skin; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(a - 3.6 * s, b - 20 * s); x.lineTo(a - 7 * s, b - (up ? 28 : 12) * s); x.moveTo(a + 3.6 * s, b - 20 * s); x.lineTo(a + 7 * s, b - (up && !p.pole ? 27 : 13) * s); x.stroke();
  if (p.pole && !p.got) { x.strokeStyle = shade('#7a5a2e', dark); x.lineWidth = 1.2 * s; x.beginPath(); x.moveTo(a + 7 * s, b - 8 * s); x.lineTo(a + 12 * s, b - 52 * s); for (let j = 0; j < 4; j++) { x.moveTo(a + 12 * s, b - 52 * s); x.lineTo(a + 12 * s + Math.cos(j * 1.7) * 6 * s, b - 52 * s + Math.sin(j * 1.7) * 5 * s); } x.stroke(); }
  x.lineCap = 'butt'; if (p.got) kite({ x: a, y: b - 40 * s, a: .25 }, p.got, 11 * s, t);
}
let loose = []; // cut kites, falling. x, y in sky units
function crowdStep(dt, t) {
  for (const p of crowd) p.run = false;
  for (let i = loose.length - 1; i >= 0; i--) {
    const l = loose[i]; if (!l.roof) { l.roof = ROOFS[Math.random() * ROOFS.length | 0]; l.t = 0; l.u = .15 + Math.random() * .7; l.z ||= 1; }
    const r = l.roof, gx = WW / 2 + (r.y0 + (r.y1 - r.y0) * l.u) / SIDE, gy = HORIZON - r.e / RISE, tall = 1.75 / r.d / DEG / RISE, fall = l.y < 360 ? 26 : 34, eta = Math.max(.5, (gy - l.y) / fall);
    l.t += dt; l.x += ((gx - l.x) / eta + Math.sin(l.t * 1.3) * 16 * Math.min(1, eta / 3)) * dt; l.y += fall * dt; l.a = Math.sin(l.t * 2.2) * .9; l.z += (Math.max(1, r.d / 5) - l.z) * dt * .25;
    const q = P(l.x, l.y), s = kiteSize(l.z), tail = []; for (let j = 0; j <= 10; j++) tail.push({ x: q.x - Math.sign(gx - l.x || 1) * j * s * .28 + Math.sin(j * .7 - l.t * 4) * j * .9, y: q.y + s * .4 + j * s * .42 }); string(tail, '#ffffffcc');
    let taken = false;
    if (eta < 6) crowd.filter(p => p.r === r && !p.got).sort((a, b) => Math.abs(a.u - l.u) - Math.abs(b.u - l.u)).slice(0, 4).forEach((p, n) => {
      const goal = Math.max(.02, Math.min(.98, l.u + (n - 1.5) * .06)), d = goal - p.u; p.run = Math.abs(d) > .01; p.u += Math.sign(d) * Math.min(Math.abs(d), (.2 - n * .02) * dt);
      if (!taken && l.y >= gy - tall * 1.5 && Math.abs(p.u - l.u) < .1) { p.got = l.cols; p.gt = 4; taken = true; say('લૂંટ્યો!'); tone(700, .25, 'triangle', .15, 1100); }
    });
    if (taken || l.y > gy) loose.splice(i, 1); else l.q = [q, s];
  }
  for (const p of crowd) { if (p.got) { p.gt -= dt; if (p.gt <= 0) p.got = null; } else if (!p.run) { const d = Math.max(.02, Math.min(.98, p.home + Math.sin(t * .35 + p.ph) * .07)) - p.u; p.u += Math.sign(d) * Math.min(Math.abs(d), .04 * dt); } man(p, t); }
  for (const l of loose) if (l.q) kite({ ...l.q[0], a: l.a }, l.cols, l.q[1], t);
}

// ---- the rest of the sky ----
const far = Array.from({ length: 34 }, (_, i) => ({ x: Math.random() * 760 - 180, y: 150 + Math.random() * 265, ph: Math.random() * 7, s: 1.6 + Math.random() * 3.2, col: COLS[i % 6] })); // other people's kites, far away
let lamps = [], fw = [], fwT = 1;
function skyLife(dt, t) {
  for (const k of far) { const q = P(k.x + Math.sin(t * .3 + k.ph) * 9, k.y + Math.sin(t * .5 + k.ph * 2) * 5), s = k.s * unit() / 1.4, a = Math.sin(t * .9 + k.ph) * .5; if (q.x < -9 || q.x > W + 9) continue; x.globalAlpha = night ? .5 : .82; x.save(); x.translate(q.x, q.y); x.rotate(a); poly(x, k.col[0], 0, -s, s, 0, 0, s, -s, 0); poly(x, k.col[1], 0, -s, 0, s, -s, 0); x.restore(); x.globalAlpha = 1; }
  if (!night) return;
  while (lamps.length < 22) lamps.push({ x: Math.random() * 560 - 80, y: 60 + Math.random() * 390, s: 2 + Math.random() * 4, v: 5 + Math.random() * 8, ph: Math.random() * 7 });
  for (const l of lamps) {
    l.y -= l.v * dt; l.ph += dt; l.x += (wind * .4 + Math.sin(l.ph) * 5) * dt; if (l.y < 30 || l.x < -100 || l.x > 500) { l.y = 450; l.x = Math.random() * 560 - 80; }
    const q = P(l.x, l.y), s = l.s; disc(x, '#ff9d3c2e', q.x, q.y, s * 2.4); poly(x, '#ff9f45', q.x - s * .7, q.y - s, q.x + s * .7, q.y - s, q.x + s, q.y + s, q.x - s, q.y + s); rect(x, '#fff3b0', q.x - s * .35, q.y + s * .4, s * .7, s * .6);
  }
  fwT -= dt; if (fwT < 0) { fwT = 1.2 + Math.random() * 2.5; const a = Math.random() * 480 - 40, b = 170 + Math.random() * 200, col = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#ff80ab'][Math.random() * 5 | 0]; for (let i = 0; i < 34; i++) { const an = i * .185, v = 14 + Math.random() * 34; fw.push({ x: a, y: b, vx: Math.cos(an) * v, vy: Math.sin(an) * v, l: 1.3, col }); } tone(160, .3, 'triangle', .1, 40); }
  for (let i = fw.length - 1; i >= 0; i--) { const p = fw[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 18 * dt; if (p.l < 0) { fw.splice(i, 1); continue; } const q = P(p.x, p.y); x.globalAlpha = Math.min(1, p.l); rect(x, p.col, q.x, q.y, 2.5, 2.5); x.globalAlpha = 1; }
}

// ---- buttons, score and messages, all painted on the canvas so dark mode leaves them alone ----
function drawPads(stick, reel) {
  for (const [id, on, col, word] of [['pl', hold, '#d23a1e', 'ખેંચ'], ['dh', dheel, '#1d5fbf', 'ઢીલ']]) {
    const b = $(id).getBoundingClientRect(), a = b.x + b.width / 2, y = b.y + b.height / 2, r = b.width / 2 - 4; if (!b.width) continue; const g = x.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, shade(col, on ? .8 : 1.25)); g.addColorStop(1, shade(col, on ? .6 : .85));
    disc(x, '#0005', a, y + 4, r + 3); disc(x, '#fff', a, y, r + 3); x.fillStyle = g; x.beginPath(); x.arc(a, y, on ? r - 3 : r, 0, 7); x.fill(); x.globalAlpha = id === 'dh' && reel <= 0 ? .4 : 1; x.fillStyle = '#fff'; x.font = '800 20px system-ui'; x.textAlign = 'center'; x.fillText(word, a, y + 3); poly(x, '#fff', ...(id === 'pl' ? [a - 8, y + 14, a + 8, y + 14, a, y + 24] : [a - 8, y + 24, a + 8, y + 24, a, y + 14])); x.globalAlpha = 1;
  }
  if (stick.on) { x.strokeStyle = '#ffffff88'; x.lineWidth = 2; x.beginPath(); x.arc(stick.ox, stick.oy, 52, 0, 7); x.stroke(); disc(x, '#ffffff77', stick.ox + stick.x * 52, stick.oy + stick.y * 52, 20); }
}
function hud(cut, k, left) {
  const sec = Math.max(0, Math.ceil(left)); pill('#0b1622b8', 8, 8, W - 16, 34, 12); x.font = 'bold 15px system-ui'; x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText('✂️ કાપ્યા ' + gu(cut), 18, 30); x.textAlign = 'center'; x.fillText('⏱ ' + gu((sec / 60 | 0) + ':' + String(sec % 60).padStart(2, '0')), W / 2 + 8, 30); x.textAlign = 'right'; x.fillText('પવન ' + (wind > 0 ? '→' : '←'), W - 18, 30);
  x.font = 'bold 13px system-ui'; const s = gu(k.z * 100 | 0) + ' મી'; pill('#0b1622a0', 8, 48, 146, 28, 10); x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText('🪁 ' + s, 16, 67); rect(x, '#ffffff40', 92, 59, 54, 6); rect(x, k.reel > 25 ? '#ff6fae' : '#ff453a', 92, 59, 54 * k.reel / 100, 6);
}
function fightMeter(q, name, m) { // green: you are winning
  for (let j = 0; j < 7; j++) rect(x, j % 2 ? '#fff' : '#ffd54f', q.x + Math.random() * 20 - 10, q.y + Math.random() * 20 - 10, 3, 3);
  const w = 164, a = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, q.x)), b = Math.max(100, Math.min(H - 292, q.y - 62)); pill('#0b1622d8', a - w / 2, b, w, 42, 10); x.fillStyle = '#fff'; x.font = 'bold 14px system-ui'; x.textAlign = 'center'; x.fillText('પેચ! ' + name, a, b + 18, w - 12);
  rect(x, '#ffffff30', a - w / 2 + 10, b + 26, w - 20, 8); rect(x, m > .5 ? '#4cd964' : '#ff453a', a - w / 2 + 10, b + 26, (w - 20) * Math.max(0, Math.min(1, m)), 8);
}
const needSlack = q => outline('ઢીલ આપો!', Math.max(50, Math.min(W - 50, q.x)), q.y - 10, 'bold 14px system-ui', '#ffe26b');
let msg = '', msgT = 0;
function say(s) { msg = s; msgT = 1.8; }
function drawMsg(dt) { if (msgT <= 0) return; msgT -= dt; let f = 29; x.font = `900 ${f}px system-ui`; f = Math.min(f, f * (W - 30) / x.measureText(msg).width); outline(msg, W / 2, H * .27, `900 ${f}px system-ui`, '#fff', '#8b1a10'); }
