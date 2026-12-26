import * as THREE from 'three';
import cityBytes from '../day.webp'; import nearPos from '../near_pos.bin'; import nearIdx from '../near_idx.bin'; import ROOFS from '../roofs.json';
import rp from '../right_pos.bin'; import rn from '../right_nor.bin'; import rc from '../right_col.bin'; import ri from '../right_idx.bin';
import lp from '../left_pos.bin'; import ln from '../left_nor.bin'; import lc from '../left_col.bin'; import li from '../left_idx.bin';
import { Sound } from './sound.js'; import { PATTERNS, drawPattern } from './patang.js';

const $ = id => document.getElementById(id), DEG = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const gu = n => String(n).replace(/\d/g, d => '૦૧૨૩૪૫૬૭૮૯'[d]), as = (T, b) => new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
THREE.ColorManagement.enabled = false; // colours are used exactly as painted
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(), hands = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 2, .15, 6000), handCam = new THREE.PerspectiveCamera(58, 2, .05, 5);
const SUN = V(-.62, .52, .59).normalize(); // over your left shoulder, as in the picture of the city

// ---- the city: a picture seen from the terrace, laid over the real 3D shapes of the nearby houses ----
const picture = { t: { value: null } };
const pictureMat = o => new THREE.ShaderMaterial({ uniforms: picture, side: THREE.DoubleSide, ...o,
  vertexShader: 'varying vec3 d;void main(){vec4 w=modelMatrix*vec4(position,1.);d=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'uniform sampler2D t;varying vec3 d;void main(){vec3 n=normalize(d);gl_FragColor=vec4(texture2D(t,vec2(atan(n.x,-n.z)/3.4906585+.5,(1.2217305-asin(clamp(n.y,-1.,1.)))/2.0071286)).rgb,1.);}' });
async function loadCity() {
  let m = await createImageBitmap(new Blob([cityBytes], { type: 'image/webp' })); const max = renderer.capabilities.maxTextureSize; if (m.width > max) m = await createImageBitmap(m, { resizeWidth: max, resizeHeight: Math.round(m.height * max / m.width) });
  const t = new THREE.Texture(m); t.flipY = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; picture.t.value = t;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), pictureMat({ depthWrite: false, depthTest: false })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(as(Int16Array, nearPos), 3)); g.setIndex(new THREE.BufferAttribute(as(Uint16Array, nearIdx), 1));
  const near = new THREE.Mesh(g, pictureMat({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); near.scale.setScalar(1 / 200); near.frustumCulled = false; near.renderOrder = -5; scene.add(near);
}

// ---- people on the open terraces ----
const PEOPLE = 30, crowdU = { t: { value: 0 }, joy: { value: 0 } };
function people() {
  const pos = [], nor = [], part = [], arm = [], idx = []; let o = 0;
  const add = (g, m, p, a) => { g.applyMatrix4(m); const q = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < q.count; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); part.push(p); arm.push(a); } for (const i of g.index.array) idx.push(i + o); o += q.count; };
  const T = (x, y, z, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1)), C = (r, h, s = 7) => new THREE.CapsuleGeometry(r, h, 3, s);
  for (const s of [-1, 1]) { add(C(.075, .66), T(s * .1, .42, 0), 2, 0); add(C(.05, .24), T(s * .235, 1.27, 0, 0, s * .12), 1, s); add(C(.042, .24), T(s * .262, 1.0, .03, -.15), 0, s); }
  add(new THREE.CylinderGeometry(.19, .23, .55, 10), T(0, 1.02, 0), 1, 0); add(C(.15, .22, 9), T(0, 1.27, 0), 1, 0); add(new THREE.SphereGeometry(.118, 10, 8), T(0, 1.63, .01), 0, 0); add(new THREE.SphereGeometry(.126, 10, 7, 0, 7, 0, 1.75), T(0, 1.655, -.018), 3, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1)); g.setAttribute('arm', new THREE.Float32BufferAttribute(arm, 1)); g.setIndex(idx);
  const shirts = ['#d3222f', '#f2a81d', '#1c63c4', '#eee9df', '#2c8a43', '#b3206b', '#e56a1c', '#127f88', '#6f3aa6'].map(c => new THREE.Color(c)), a = new Float32Array(PEOPLE * 4), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { ...crowdU, sun: { value: SUN } },
    vertexShader: `attribute float part,arm;attribute vec4 who;uniform float t,joy;varying vec3 c;uniform vec3 sun;void main(){vec3 p=position,n=normal;float busy=max(step(.45,fract(who.w*7.3)),joy);
if(arm!=0.){float r=busy*(2.45+.35*sin(t*(2.+who.w*2.)+who.w*20.+arm));vec3 s=vec3(arm*.2,1.4,0.);p-=s;float k=cos(r),q=sin(r);p=vec3(p.x,p.y*k-p.z*q*-1.,-p.y*q*-1.+p.z*k);p=vec3(p.x,p.y,-p.z);p+=s;n=vec3(n.x,n.y*k,n.z);}
p.y+=joy*abs(sin(t*7.+who.w*9.))*.22;p.x+=sin(t*.8+who.w*30.)*.03*p.y;vec3 w=normalize(mat3(modelMatrix*instanceMatrix)*n);float l=.52+.62*max(0.,dot(w,sun))+.12*w.y;
vec3 b=part<.5?vec3(.66,.44,.31):part<1.5?who.rgb:part<2.5?vec3(.2,.21,.27):vec3(.09,.06,.05);c=b*l*vec3(1.05,1.,.92);gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}' }), PEOPLE);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < PEOPLE; i++) { const r = ROOFS.roofs[i % 5], n = Math.floor(i / 5), u = ((n + .5) / 6 - .5) * (r.w - 1.4) + (Math.random() - .5) * .5, v = (Math.random() - .5) * (r.d - 2.4), ca = Math.cos(r.a), sa = Math.sin(r.a), s = .92 + Math.random() * .14; q.setFromEuler(new THREE.Euler(0, Math.random() * 6.3, 0)); M.compose(V(r.x + u * ca - v * sa, r.h - 18.7, -(r.y + u * sa + v * ca)), q, V(s, s, s)); m.setMatrixAt(i, M); a.set([...shirts[(i * 5 + n) % 9], Math.random()], i * 4); }
  g.setAttribute('who', new THREE.InstancedBufferAttribute(a, 4)); m.frustumCulled = false; scene.add(m);
}

// ---- kites: painted paper on a bent sheet ----
const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; { const g = cv.getContext('2d'); for (let i = 0; i < 8; i++) { g.save(); g.translate((i % 4) * 256, (i >> 2) * 256); drawPattern(g, 256, PATTERNS[i]); g.restore(); } }
const big = document.createElement('canvas'); big.width = big.height = 512; drawPattern(big.getContext('2d'), 512, PATTERNS[0]);
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = true; return t; };
const paper = (map, tiles) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, sun: { value: SUN }, t: crowdU.t }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `${tiles ? 'attribute float kind;' : ''}uniform float t;uniform vec3 sun;varying vec2 v;varying float l;void main(){vec3 p=position;mat4 m=modelMatrix${tiles ? '*instanceMatrix' : ''};float f=t*9.+m[3][0];p.z-=.24*p.x*p.x+.05*p.y*p.y;p.z+=.035*sin(f+p.x*5.)*abs(p.x)+.03*sin(f*1.3+p.y*4.);
v=${tiles ? '(uv+vec2(mod(kind,4.),1.-floor(kind/4.)))/vec2(4.,2.)' : 'uv'};vec3 n=normalize(mat3(m)*normalize(vec3(.48*p.x,.1*p.y,1.)));l=.80+.34*abs(dot(n,sun));gl_Position=projectionMatrix*viewMatrix*m*vec4(p,1.);}`,
  fragmentShader: 'uniform sampler2D map;varying vec2 v;varying float l;void main(){vec4 c=texture2D(map,v);if(c.a<.02)discard;gl_FragColor=vec4(min(c.rgb*l,vec3(c.a)),c.a);}' });
const sheet = new THREE.PlaneGeometry(2.4, 2.4, 10, 10), mine = new THREE.Mesh(sheet, paper(tex(big), false)); mine.frustumCulled = false; mine.renderOrder = 5; scene.add(mine);
const OTHERS = 46, SEG = 10, others = [], flock = new THREE.InstancedMesh(sheet.clone(), paper(tex(cv), true), OTHERS), dors = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf4eee6, transparent: true, opacity: .3 }));
{ const kind = new Float32Array(OTHERS); for (let i = 0; i < OTHERS; i++) { kind[i] = i * 3 % 8; const far = Math.pow(Math.random(), 1.3), d = 45 + far * 420, az = (Math.random() * 170 - 85) * DEG; others.push({ a: V(Math.sin(az) * d, -5 - Math.random() * 4, -Math.cos(az) * d), h: d * (.22 + Math.random() * .5), s: .9 + d * .006, dx: (Math.random() - .2) * d * .35, ph: Math.random() * 60, v: .25 + Math.random() * .4, p: V(0, 0, 0) }); }
  flock.geometry.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 1)); flock.frustumCulled = dors.frustumCulled = false; flock.renderOrder = 2; dors.renderOrder = 1; dors.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(OTHERS * SEG * 6), 3)); scene.add(flock, dors); }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Z = V(0, 0, 1), S = V(1, 1, 1), tmp = V(0, 0, 0), EYE = V(0, 0, 0);
function moveOthers(t) {
  const L = dors.geometry.attributes.position.array; let n = 0;
  others.forEach((k, i) => {
    const w = Math.sin(t * k.v + k.ph), w2 = Math.sin(t * k.v * 1.7 + k.ph * 2), s = k.h * .16; k.p.set(k.a.x + k.dx + w * s + state.windX * k.h * .1, k.a.y + k.h + w2 * s * .6, k.a.z - k.h * .3);
    M4.lookAt(EYE, k.p, V(0, 1, 0)); Q.setFromRotationMatrix(M4); Q2.setFromAxisAngle(Z, Math.cos(t * k.v + k.ph) * -.5); Q.multiply(Q2); S.setScalar(k.s); M4.compose(k.p, Q, S); flock.setMatrixAt(i, M4);
    for (let j = 0; j < SEG; j++) for (const u of [j / SEG, (j + 1) / SEG]) { L[n++] = mix(k.a.x, k.p.x, u); L[n++] = mix(k.a.y, k.p.y, u) - k.h * .5 * u * (1 - u); L[n++] = mix(k.a.z, k.p.z, u); }
  }); flock.instanceMatrix.needsUpdate = true; dors.geometry.attributes.position.needsUpdate = true;
}

// ---- the dor: a ribbon that always faces you ----
class Ribbon {
  constructor(n, color, where, order) { this.n = n; this.pts = Array.from({ length: n + 1 }, () => V(0, 0, 0)); this.g = new THREE.BufferGeometry(); this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); const ix = []; for (let i = 0; i < n; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); this.g.setIndex(ix); this.m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.renderOrder = order; where.add(this.m); }
  draw(eye, width) { const a = this.g.attributes.position.array, d = V(0, 0, 0), e = V(0, 0, 0); for (let i = 0; i <= this.n; i++) { const p = this.pts[i], q = this.pts[Math.min(this.n, i + 1)], o = this.pts[Math.max(0, i - 1)]; d.subVectors(q, o); e.subVectors(eye, p); const r = e.length() * width(i / this.n); d.cross(e).normalize().multiplyScalar(r); a.set([p.x + d.x, p.y + d.y, p.z + d.z, p.x - d.x, p.y - d.y, p.z - d.z], i * 6); } this.g.attributes.position.needsUpdate = true; }
}
const dor = new Ribbon(56, 0xfff4f8, scene, 4), loop = new Ribbon(18, 0xfff0f6, hands, 0);

// ---- your hands and the firki ----
hands.add(new THREE.HemisphereLight(0xdfeaff, 0xb08a6a, 1.75)); { const s = new THREE.DirectionalLight(0xffe2b8, 2.1); s.position.copy(SUN); hands.add(s); }
function hand(p, n, c, i) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(as(Int16Array, p), v => v / 60000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(as(Int8Array, n), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(c), 3, true)); g.setIndex(new THREE.BufferAttribute(as(Uint16Array, i), 1)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), o = new THREE.Group(); o.add(m); hands.add(o); return o; }
const right = hand(rp, rn, rc, ri), left = hand(lp, ln, lc, li), PINCH = V(-.03, .056, -.052), FALL = V(-.03, -.045, -.036);
const reel = new THREE.Group(); let thread; { // turned wood and coloured manja
  const wood = new THREE.MeshLambertMaterial({ color: 0xc98d4e }), dark = new THREE.MeshLambertMaterial({ color: 0x8d5527 }), lathe = (p, m, y = 0) => { const q = new THREE.Mesh(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(a[0], a[1])), 28), m); q.position.y = y; reel.add(q); return q; };
  lathe([[0, -.085], [.010, -.085], [.013, -.078], [.010, -.066], [.0105, .05], [.015, .058], [.010, .066], [.010, .20], [.014, .21], [.0105, .22], [.011, .275], [.014, .283], [.010, .292], [0, .292]], wood);
  const disc = [[.01, -.006], [.052, -.005], [.058, -.002], [.058, .003], [.05, .006], [.01, .007]]; lathe(disc, dark, .076); lathe(disc, dark, .19);
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 128; i++) { g.fillStyle = ['#ff2f86', '#ff5aa3', '#e01468', '#ff7ab8'][i * 7 % 4]; g.save(); g.translate(0, i * 2); g.transform(1, .05 * (i % 2 ? 1 : -1), 0, 1, 0, 0); g.fillRect(0, -2, 64, 2.4); g.restore(); } const tx = new THREE.CanvasTexture(c); tx.wrapS = THREE.RepeatWrapping; tx.repeat.x = 6;
  thread = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .104, 28, 1, true), new THREE.MeshLambertMaterial({ map: tx })); thread.position.y = .133; reel.add(thread);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.0045, 8, 6), new THREE.MeshLambertMaterial({ color: 0xf5c542 })); b.position.set(Math.cos(i * 1.047) * .04, .198, Math.sin(i * 1.047) * .04); reel.add(b); }
}
const axle = new THREE.Group(); axle.position.set(.03, 0, -.036); axle.add(reel); left.add(axle);

// ---- flying ----
const MIN = 28, MAX = 2400;
const state = { on: false, az: 0, el: 6, L: 14, up: 0, nose: 0, va: 0, ve: 0, ten: .5, wind: .6, windX: .3, rate: 0, sinceTap: 9, tug: 0, spin: 0, lean: V(0, 0, 0) };
const input = { pull: 0, slack: 0, tap: 0 };
const gust = t => .62 + .2 * Math.sin(t * .31) + .12 * Math.sin(t * .83 + 1) + .06 * Math.sin(t * 2.1);
function fly(dt, t) {
  const k = state; k.wind = gust(t); k.windX = Math.sin(t * .09) * .8 + Math.sin(t * .37) * .2; const before = k.L, heavy = Math.pow(Math.max(1, k.L / 45), .28);
  if (k.up < 1) { // the kite climbs by itself, faster when you pull
    k.up = Math.min(1, k.up + dt * (input.pull > 0 ? .5 : .13)); const u = k.up * k.up * (3 - 2 * k.up); k.el = mix(-4, 28, u); k.az = Math.sin(t * 2.2) * 5 * (1 - u) + k.windX * 6 * u; k.L = mix(12, 46, u); k.nose = Math.cos(t * 2.2) * .45 * (1 - u); k.ten = .8; if (input.pull > 0) k.tug = 1;
  } else {
    if (input.tap) { k.nose += input.tap * 1.15; k.ve -= 9 / heavy; k.va += input.tap * 6 / heavy; k.sinceTap = 0; } k.sinceTap += dt; // a tap: a dip and a turn
    if (input.pull > 0) { const p = Math.min(input.pull, .5); k.va += Math.sin(k.nose) * p * 78 / heavy; k.ve += Math.cos(k.nose) * p * 78 / heavy; k.L -= p * (7 + k.L * .06); k.ten = Math.min(1, k.ten + p * 6); k.tug = Math.min(1, k.tug + p * 5); }
    if (input.slack > 0) k.L += input.slack * (12 + k.L * .055) * (.7 + k.wind * .5) * dt;
    k.L = clamp(k.L, MIN, MAX); k.ten += ((input.slack > 0 ? .06 : .32 + k.wind * .35) - k.ten) * Math.min(1, dt * (input.slack > 0 ? 4 : 1.8));
    const rest = 21 + k.wind * 12 - input.slack * 9 - Math.min(9, k.L / 260); k.ve += (rest - k.el) * .42 * dt; k.va += (k.windX * 20 - k.az) * .16 * dt; k.va += Math.sin(t * 1.3) * 2.2 * k.wind * dt;
    const drag = Math.exp(-1.7 * dt); k.va *= drag; k.ve *= drag; k.az += k.va * dt; k.el += k.ve * dt;
    if (k.az < -40 || k.az > 40) { k.az = clamp(k.az, -40, 40); k.va *= -.3; } if (k.el < 5 || k.el > 54) { k.el = clamp(k.el, 5, 54); k.ve *= -.2; }
    k.nose = Math.atan2(Math.sin(k.nose), Math.cos(k.nose)); if (k.sinceTap > 1.1) k.nose -= k.nose * Math.min(1, dt * 1.1); // with a steady dor the nose comes back up
  }
  k.rate = (k.L - before) / Math.max(dt, .001); k.tug = Math.max(0, k.tug - dt * 3.2); input.pull = 0; input.tap = 0;
}
const dirOf = (az, el) => V(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
let yaw = 0, pitch = .12; const kitePos = V(0, 10, -30), A3 = V(0, 0, 0);
function place(dt, t) {
  const k = state, e = 1 - Math.exp(-2.6 * dt), idle = !k.on, ty = idle ? Math.sin(t * .09) * 26 : k.az * .86, tp = idle ? 3 + Math.sin(t * .13) * 3 : 3 + (k.el - 8) * .62; yaw += (ty * DEG - yaw) * e; pitch += (tp * DEG - pitch) * e;
  k.lean.lerp(V(Math.sin(yaw) * .3 + Math.sin(t * .7) * .02, -k.tug * .035 + Math.sin(t * 1.5) * .008, -Math.cos(yaw) * .12 + k.tug * .08), Math.min(1, dt * 5)); cam.position.copy(k.lean); cam.rotation.set(pitch, -yaw, Math.sin(t * .6) * .004, 'YXZ'); cam.updateMatrixWorld();
  // hands sway, pull down with a kheench, and rise when the dor runs out
  const run = clamp(k.rate / 60, 0, 1) * .5 + input.slack * .5, sx = (k.az * DEG - yaw) * .16; right.position.set(.105 + sx + Math.sin(t * 1.1) * .003, -.125 - k.tug * .085 + run * .035 + Math.sin(t * 1.9) * .003, -.46 + k.tug * .05); right.rotation.set(.18 + k.tug * .45 - run * .15, .22 - sx, -.1 - sx * 2);
  left.position.set(-.235 + Math.sin(t * .9) * .003, -.205 + k.tug * .02 + Math.sin(t * 1.6 + 1) * .003, -.47); left.rotation.set(.35, -.12, -1.0 - k.tug * .06); k.spin += clamp(k.rate * .5, -22, 30) * dt; reel.rotation.y = k.spin; const r = .046 - .024 * Math.sqrt(k.L / MAX); thread.scale.set(r, 1, r);
  right.visible = left.visible = loop.m.visible = dor.m.visible = mine.visible = !idle; hands.updateMatrixWorld();
  if (idle) return;
  // the kite, a little larger than life so it stays visible far away
  const d = dirOf(k.az, k.el); kitePos.copy(d).multiplyScalar(k.L); const size = k.L * Math.tan(4 * DEG / Math.pow(Math.max(.6, k.L / 80), .36)); M4.lookAt(EYE, kitePos, V(0, 1, 0)); Q.setFromRotationMatrix(M4); Q2.setFromEuler(new THREE.Euler(-.3 - k.ten * .15 + (1 - k.ten) * .35, Math.sin(t * 2.3) * .16 + k.va * .006, -k.nose + Math.sin(t * 3.1) * .05 * (1.3 - k.ten), 'ZXY')); mine.position.copy(kitePos); mine.quaternion.copy(Q).multiply(Q2); mine.scale.setScalar(size); mine.updateMatrixWorld();
  // the dor hangs lower when it is loose, and the wind bends it sideways
  A3.copy(PINCH); right.localToWorld(A3); cam.localToWorld(A3); tmp.set(0, .1, .02); mine.localToWorld(tmp); const span = tmp.distanceTo(A3), sag = Math.min(span * (.008 + .085 * Math.pow(1 - k.ten, 1.6)), 190), bow = span * .05 * (1 - k.ten) * k.windX;
  for (let i = 0; i <= dor.n; i++) { const u = Math.pow(i / dor.n, 1.8), h = 4 * u * (1 - u), p = dor.pts[i].lerpVectors(A3, tmp, u); p.y -= sag * h; p.x += bow * h + Math.sin(t * 13 + u * 9) * span * .0009 * k.ten * h; } dor.draw(cam.position, u => mix(.00125, .00075, Math.min(1, u * 3)));
  const a = right.localToWorld(FALL.clone()), b = axle.localToWorld(V(.0, .133, thread.scale.x)), hang = .055 + .03 * run - .03 * k.tug; for (let i = 0; i <= loop.n; i++) { const u = i / loop.n, p = loop.pts[i].lerpVectors(a, b, u); p.y -= hang * 4 * u * (1 - u); } loop.draw(EYE, () => .0013);
}

// ---- touch: swipe down = pull, hold and move up = let out, tap = dip and turn ----
const root = $('root'); let W = 1, H = 1, turned = false, touch = null;
const at = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
root.addEventListener('pointerdown', e => { if (!state.on || touch || e.target.closest('button')) return; const [x, y] = at(e); try { root.setPointerCapture(e.pointerId); } catch {} touch = { id: e.pointerId, x0: x, y, y0: y, t: performance.now(), far: 0 }; });
root.addEventListener('pointermove', e => {
  if (!touch || e.pointerId !== touch.id) return; const [x, y] = at(e), dy = y - touch.y; touch.far = Math.max(touch.far, Math.hypot(x - touch.x0, y - touch.y0));
  if (dy > 0) { input.pull += dy / H; touch.y0 = Math.max(touch.y0, y - H * .05); if (touch.far > 14) done('pull', dy / H); } // moving down pulls straight away, and the finger's new place is the new start
  touch.y = y; input.slack = clamp((touch.y0 - y - H * .035) / (H * .3), 0, 1);
});
const end = e => { if (!touch || e.pointerId !== touch.id) return; const [x] = at(e); if (e.type === 'pointerup' && touch.far < 14 && performance.now() - touch.t < 350) { input.tap = x < W / 2 ? -1 : 1; sound.flap(); done('tap', 1); } touch = null; input.slack = 0; };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, end); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!state.on) return; if (e.key === 'ArrowDown') { input.pull += .09; done('pull', .1); } else if (e.key === 'ArrowUp') { input.slack = 1; } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.repeat) { input.tap = e.key === 'ArrowLeft' ? -1 : 1; done('tap', 1); } }); addEventListener('keyup', e => { if (e.key === 'ArrowUp') input.slack = 0; });
addEventListener('blur', () => { touch = null; input.slack = 0; });

// ---- three short lessons ----
const LESSONS = [['pull', '👇 આંગળી નીચે ખસેડો = <b>ખેંચ</b>', .9], ['slack', '👆 દબાવી રાખીને આંગળી ઉપર = <b>ઢીલ</b>', 1.5], ['tap', '👈 ડાબે કે જમણે 👉 ટેપ કરો = <b>પતંગ વળે</b>', 2]]; let lesson = 0, got = 0;
function teach() { const l = LESSONS[lesson]; $('tip').innerHTML = l ? l[1] : 'વાહ! હવે ઢીલ આપીને પતંગ દૂર લઈ જાઓ'; $('tip').hidden = false; got = 0; if (!l) setTimeout(() => $('tip').hidden = true, 5000); }
function done(what, much) { if (state.up < 1 || LESSONS[lesson]?.[0] !== what) return; got += much; if (got >= LESSONS[lesson][2]) { lesson++; teach(); } }

// ---- screen ----
const sound = new Sound(); let scale = Math.min(devicePixelRatio || 1, 2);
function size() {
  turned = innerHeight > innerWidth; W = turned ? innerHeight : innerWidth; H = turned ? innerWidth : innerHeight; root.style.width = W + 'px'; root.style.height = H + 'px'; root.style.transform = turned ? `translateX(${H}px) rotate(90deg)` : ''; // a phone with rotation locked still gets the wide view
  renderer.setPixelRatio(scale); renderer.setSize(W, H); for (const c of [cam, handCam]) { c.aspect = W / H; c.fov = W / H > 1.5 ? 61 : 68; c.updateProjectionMatrix(); }
}
addEventListener('resize', size); size();
$('go').onclick = () => {
  sound.start(); $('menu').hidden = true; $('hud').hidden = false; Object.assign(state, { on: true, up: 0, L: 12, el: -4, az: 0, va: 0, ve: 0, nose: 0 }); lesson = 0; $('tip').hidden = false; $('tip').innerHTML = 'પતંગ ચગે છે…'; $('song').textContent = '🎵 ' + sound.name;
  try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch {} navigator.wakeLock?.request('screen').catch(() => {});
};
$('song').onclick = () => { $('song').textContent = '🎵 ' + sound.next(); }; $('mute').onclick = () => { const m = sound.mute(); $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', m); };
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); last = 0; });
let last = 0, slowT = 0, frames = 0, risen = false, hudT = 0;
function step(dt, t) {
  crowdU.t.value = t; if (state.on) { if (input.slack > .15) done('slack', dt); fly(dt, t); sound.play(state, dt); if (state.up >= 1 && !risen) { risen = true; teach(); } if (state.up < 1) risen = false; }
  place(dt, t); moveOthers(t); hudT -= dt; if (state.on && hudT < 0) { hudT = .1; $('far').textContent = gu(Math.round(state.L)) + ' મી'; $('ten').style.transform = `scaleX(${clamp(state.ten, .02, 1)})`; $('wind').textContent = state.windX > 0 ? '→' : '←'; }
}
function draw() { renderer.clear(); renderer.render(scene, cam); renderer.clearDepth(); renderer.render(hands, handCam); }
function loopFrame(now) {
  requestAnimationFrame(loopFrame); if (window.PAUSE) return; const raw = last ? (now - last) / 1000 : .016; last = now; step(Math.min(.05, raw), now / 1000); draw();
  if (raw < .2) { slowT += raw; if (++frames === 90) { if (slowT / 90 > .024 && scale > .8) { scale = Math.max(.8, scale * .82); size(); } frames = slowT = 0; } } // a slow phone gets a lighter picture
}
people(); loadCity().then(() => { $('go').disabled = false; $('go').textContent = 'પતંગ ચગાવો!'; requestAnimationFrame(loopFrame); }).catch(e => { $('go').textContent = 'ફોટો ખૂલ્યો નહીં. પેજ ફરી ખોલો.'; console.error(e); });
window.GAME = { state, input, step, draw, renderer, picture };
