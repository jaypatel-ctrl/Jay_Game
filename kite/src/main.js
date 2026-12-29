import * as THREE from 'three';
import dayBytes from '../day.webp'; import nightBytes from '../night.webp'; import nearPos from '../near_pos.bin'; import nearIdx from '../near_idx.bin'; import ROOFS from '../roofs.json';
import rp from '../right_pos.bin'; import rn from '../right_nor.bin'; import rc from '../right_col.bin'; import ri from '../right_idx.bin';
import op from '../open_pos.bin'; import on from '../open_nor.bin'; import oc from '../open_col.bin'; import oi from '../open_idx.bin';
import hp from '../half_pos.bin'; import hn from '../half_nor.bin'; import hc from '../half_col.bin'; import hi from '../half_idx.bin';
import { Sound } from './sound.js'; import { reach, STRONG, WEAK, windy, Match, newInput, newKite, gust, MIN, MAX , look } from './rules.js'; import { PATTERNS, drawPattern } from './patang.js'; import * as online from './online.js';

const $ = id => document.getElementById(id), DEG = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const gu = n => String(n).replace(/\d/g, d => '૦૧૨૩૪૫૬૭૮૯'[d]), as = (T, b) => new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
THREE.ColorManagement.enabled = false; // colours are used exactly as painted
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(), hands = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 2, .15, 6000), handCam = new THREE.PerspectiveCamera(58, 2, .05, 5);
const SUN = V(.34, .72, .52).normalize(); // over your right shoulder, as in the picture of the city

// ---- the city: a picture seen from the terrace, laid over the real 3D shapes of the nearby houses ----
const picture = { t: { value: null } };
const pictureMat = o => new THREE.ShaderMaterial({ uniforms: picture, side: THREE.DoubleSide, ...o,
  vertexShader: 'varying vec3 d;void main(){vec4 w=modelMatrix*vec4(position,1.);d=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'uniform sampler2D t;varying vec3 d;void main(){vec3 n=normalize(d);gl_FragColor=vec4(texture2D(t,vec2(atan(n.x,-n.z)/3.4906585+.5,(1.2217305-asin(clamp(n.y,-1.,1.)))/2.0071286)).rgb,1.);}' });
const skies = {};
async function sky(night) {
  if (skies[night]) return skies[night]; let m = await createImageBitmap(new Blob([night ? nightBytes : dayBytes], { type: 'image/webp' })); const max = renderer.capabilities.maxTextureSize; if (m.width > max) m = await createImageBitmap(m, { resizeWidth: max, resizeHeight: Math.round(m.height * max / m.width) });
  const t = new THREE.Texture(m); t.flipY = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return skies[night] = t;
}
async function loadCity() {
  picture.t.value = await sky(false);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), pictureMat({ depthWrite: false, depthTest: false })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(as(Int16Array, nearPos), 3)); g.setIndex(new THREE.BufferAttribute(as(Uint16Array, nearIdx), 1));
  const near = new THREE.Mesh(g, pictureMat({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); near.scale.setScalar(1 / 200); near.frustumCulled = false; near.renderOrder = -5; scene.add(near);
}

// ---- people on the open terraces ----
const PEOPLE = 30, crowdU = { t: { value: 0 }, joy: { value: 0 }, dim: { value: new THREE.Color(1, 1, 1) } }; // dim: the colour of the light, dark blue at night
function people() {
  const pos = [], nor = [], part = [], arm = [], idx = []; let o = 0;
  const add = (g, m, p, a) => { g.applyMatrix4(m); const q = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < q.count; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); part.push(p); arm.push(a); } for (const i of g.index.array) idx.push(i + o); o += q.count; };
  const T = (x, y, z, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1)), C = (r, h, s = 7) => new THREE.CapsuleGeometry(r, h, 3, s);
  for (const s of [-1, 1]) { add(C(.075, .66), T(s * .1, .42, 0), 2, 0); add(C(.05, .24), T(s * .235, 1.27, 0, 0, s * .12), 1, s); add(C(.042, .24), T(s * .262, 1.0, .03, -.15), 0, s); }
  add(new THREE.CylinderGeometry(.19, .23, .55, 10), T(0, 1.02, 0), 1, 0); add(C(.15, .22, 9), T(0, 1.27, 0), 1, 0); add(new THREE.SphereGeometry(.118, 10, 8), T(0, 1.63, .01), 0, 0); add(new THREE.SphereGeometry(.126, 10, 7, 0, 7, 0, 1.75), T(0, 1.655, -.018), 3, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1)); g.setAttribute('arm', new THREE.Float32BufferAttribute(arm, 1)); g.setIndex(idx);
  const shirts = ['#9d3a3a', '#c1933f', '#41628c', '#d6d1c6', '#4f7355', '#86405f', '#b0683f', '#3f7678', '#5d6470'].map(c => new THREE.Color(c)), a = new Float32Array(PEOPLE * 4), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { ...crowdU, sun: { value: SUN } },
    vertexShader: `attribute float part,arm;attribute vec4 who;uniform float t,joy;varying vec3 c;uniform vec3 sun,dim;void main(){vec3 p=position,n=normal;float busy=max(step(.45,fract(who.w*7.3)),joy);
if(arm!=0.){float r=busy*(2.45+.35*sin(t*(2.+who.w*2.)+who.w*20.+arm));vec3 s=vec3(arm*.2,1.4,0.);p-=s;float k=cos(r),q=sin(r);p=vec3(p.x,p.y*k-p.z*q*-1.,-p.y*q*-1.+p.z*k);p=vec3(p.x,p.y,-p.z);p+=s;n=vec3(n.x,n.y*k,n.z);}
p.y+=joy*abs(sin(t*7.+who.w*9.))*.22;p.x+=sin(t*.8+who.w*30.)*.03*p.y;vec3 w=normalize(mat3(modelMatrix*instanceMatrix)*n);float l=.52+.62*max(0.,dot(w,sun))+.12*w.y;
vec3 b=part<.5?vec3(.66,.44,.31):part<1.5?who.rgb:part<2.5?vec3(.2,.21,.27):vec3(.09,.06,.05);c=b*l*vec3(1.05,1.,.92)*dim;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}' }), PEOPLE);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < PEOPLE; i++) { const r = ROOFS.roofs[i % 5], n = Math.floor(i / 5), u = ((n + .5) / 6 - .5) * (r.w - 1.4) + (Math.random() - .5) * .5, v = (Math.random() - .5) * (r.d - 2.4), ca = Math.cos(r.a), sa = Math.sin(r.a), s = .92 + Math.random() * .14; q.setFromEuler(new THREE.Euler(0, Math.random() * 6.3, 0)); M.compose(V(r.x + u * ca - v * sa, r.h - 18.7, -(r.y + u * sa + v * ca)), q, V(s, s, s)); m.setMatrixAt(i, M); a.set([...shirts[(i * 5 + n) % 9], Math.random()], i * 4); }
  g.setAttribute('who', new THREE.InstancedBufferAttribute(a, 4)); m.frustumCulled = false; scene.add(m);
}

// ---- kites: painted paper on a bent sheet ----
const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; { const g = cv.getContext('2d'); for (let i = 0; i < 8; i++) { g.save(); g.translate((i % 4) * 256, (i >> 2) * 256); drawPattern(g, 256, PATTERNS[i]); g.restore(); } }
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = true; return t; };
const paper = (map, tiles) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, sun: { value: SUN }, t: crowdU.t, dim: crowdU.dim }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `${tiles ? 'attribute float kind;' : ''}uniform float t;uniform vec3 sun;varying vec2 v;varying float l,far;void main(){vec3 p=position;mat4 m=modelMatrix${tiles ? '*instanceMatrix' : ''};float f=t*9.+m[3][0];p.z-=.24*p.x*p.x+.05*p.y*p.y;p.z+=.035*sin(f+p.x*5.)*abs(p.x)+.03*sin(f*1.3+p.y*4.);
v=${tiles ? '(uv+vec2(mod(kind,4.),1.-floor(kind/4.)))/vec2(4.,2.)' : 'uv'};vec3 n=normalize(mat3(m)*normalize(vec3(.48*p.x,.1*p.y,1.)));l=.80+.34*abs(dot(n,sun));far=1.-exp(-length(m[3].xyz)/4200.);gl_Position=projectionMatrix*viewMatrix*m*vec4(p,1.);}`,
  fragmentShader: 'uniform sampler2D map;uniform vec3 dim;varying vec2 v;varying float l,far;void main(){vec4 c=texture2D(map,v);if(c.a<.02)discard;vec2 q=v*vec2(620.,90.);float fb=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5),cr=abs(sin(v.x*41.+sin(v.y*17.)*2.6))*abs(sin(v.y*33.+sin(v.x*23.)*2.2));c.rgb*=.94+.05*fb+.06*cr;float g=dot(c.rgb,vec3(.3,.5,.2));c.rgb=mix(vec3(g),c.rgb,.9);vec3 k=mix(c.rgb*l*mix(dim,vec3(1.),.8),vec3(.72,.76,.82)*dim*c.a,far);gl_FragColor=vec4(min(k,vec3(c.a)),c.a);}' });
const sheet = new THREE.PlaneGeometry(2.4, 2.4, 10, 10), papers = PATTERNS.map(p => { const c = document.createElement('canvas'); c.width = c.height = 384; drawPattern(c.getContext('2d'), 384, p); return paper(tex(c), false); });
const bigKite = order => { const m = new THREE.Mesh(sheet, papers[0]); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; }, mine = bigKite(8);
// The nearest NEAR of them can be cut, and only their dor are drawn: every dor you see can be cut. The rest are specks far away.
const NEAR = 12, OTHERS = 24, KIND = new Float32Array(24), others = [], flock = new THREE.InstancedMesh(sheet.clone(), paper(tex(cv), true), OTHERS);
{ const kind = KIND; for (let i = 0; i < OTHERS; i++) { kind[i] = i * 3 % 8; const far = Math.pow(Math.random(), 1.3), d = 260 + far * 320, az = (Math.random() * 170 - 85) * DEG; const near = i < NEAR, side = i % 2 ? 1 : -1; others.push(near ? (() => { const d = 60 + (i * 37 % 100) * 1.5, az = (-70 + i * 140 / (NEAR - 1)) * DEG; return { a: V(Math.sin(az) * d, -6, -Math.cos(az) * d), h: d * (.2 + (i * 5 % 7) * .035), s: 1.1 + d * .006, dx: side * d * (.55 + (i * 3 % 5) * .13), ph: i * 5.3, v: .25 + (i % 4) * .06, p: V(0, 0, 0) }; })() : { a: V(Math.sin(az) * d, -5 - Math.random() * 4, -Math.cos(az) * d), h: d * (.22 + Math.random() * .5), s: .9 + d * .006, dx: (Math.random() - .2) * d * .35, ph: Math.random() * 60, v: .25 + Math.random() * .4, p: V(0, 0, 0) }); }
  flock.geometry.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 1)); flock.frustumCulled = false; flock.renderOrder = 2; scene.add(flock); }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Z = V(0, 0, 1), S = V(1, 1, 1), tmp = V(0, 0, 0), EYE = V(0, 0, 0);
const seen = p => { const d = p.distanceTo(cam.position); return [Math.atan2(p.x - cam.position.x, cam.position.z - p.z) / DEG, Math.asin((p.y - cam.position.y) / d) / DEG, d]; }; // where you see a point, also one close to your hand, and how many metres away it is
// The dor of a kite that is about as far out as yours is clear: that one can be caught. The others are pale.
const clear = (dor, line) => { const K = line[line.length - 1][2], off = Math.abs(reach(state.k.L, K)) / K, m = dor.m.material; m.transparent = true; m.opacity += ((!state.on ? 1 : off ? Math.max(.25, .6 - off) : 1) - m.opacity) * .1; };
const angles = p => [Math.atan2(p.x, -p.z) / DEG, Math.asin(p.y / p.length()) / DEG], extras = Array.from({ length: NEAR }, (_, i) => ({ a: [0, -9], k: [0, -8], L: 100, kite: KIND[i], out: 0 }));
function bend(pts, at, t) { // two dor that are caught in each other: this one is drawn through the point where they touch, trembling
  const n = dirOf(at.az, at.el), last = pts.length - 1; let best = 1e9, b = 1; pts.forEach((q, j) => { const g = q.angleTo(n); if (j && j < last && g < best) { best = g; b = j; } }); const push = n.clone().multiplyScalar(pts[b].length()).sub(pts[b]).add(V(Math.sin(t * 40), Math.cos(t * 47), 0).multiplyScalar(pts[b].length() * .0016));
  pts.forEach((q, j) => q.addScaledVector(push, j < b ? j / b : (last - j) / (last - b)));
}
function moveOthers(t) {
  others.forEach((k, i) => {
    const w = Math.sin(t * k.v + k.ph), w2 = Math.sin(t * k.v * 1.7 + k.ph * 2), s = k.h * .16; k.p.set(k.a.x + k.dx + w * s + state.k.windX * k.h * .1, k.a.y + k.h + w2 * s * .6, k.a.z - k.h * .3);
    M4.lookAt(EYE, k.p, V(0, 1, 0)); Q.setFromRotationMatrix(M4); Q2.setFromAxisAngle(Z, Math.cos(t * k.v + k.ph) * -.5); Q.multiply(Q2); const x = extras[i], gone = x?.out > 0; S.setScalar(gone ? 0 : k.s); M4.compose(k.p, Q, S); flock.setMatrixAt(i, M4);
    if (x) { // the same dor for the eye and for the rules
      const P = k.dor.pts, c = state.on && match?.rubs.find(q => q.x === x); k.dor.m.visible = !gone; for (let j = 0; j <= 18; j++) { const u = j / 18; P[j].set(mix(k.a.x, k.p.x, u), mix(k.a.y, k.p.y, u) - k.h * 1.24 * u * (1 - u), mix(k.a.z, k.p.z, u)); }
      x.line = P.map(seen); x.a = x.line[0]; x.k = x.line[18]; x.L = k.p.length(); clear(k.dor, x.line); if (c) bend(P, c.at, t); if (!gone) k.dor.draw(cam.position, () => .0006);
    }
  }); flock.instanceMatrix.needsUpdate = true;
}

// ---- the dor: a ribbon that always faces you ----
class Ribbon {
  constructor(n, color, where, order) { this.n = n; this.pts = Array.from({ length: n + 1 }, () => V(0, 0, 0)); this.g = new THREE.BufferGeometry(); this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); const ix = []; for (let i = 0; i < n; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); this.g.setIndex(ix); this.m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.renderOrder = order; where.add(this.m); }
  draw(eye, width) { const a = this.g.attributes.position.array, d = V(0, 0, 0), e = V(0, 0, 0); for (let i = 0; i <= this.n; i++) { const p = this.pts[i], q = this.pts[Math.min(this.n, i + 1)], o = this.pts[Math.max(0, i - 1)]; d.subVectors(q, o); e.subVectors(eye, p); const r = e.length() * width(i / this.n); d.cross(e).normalize().multiplyScalar(r); a.set([p.x + d.x, p.y + d.y, p.z + d.z, p.x - d.x, p.y - d.y, p.z - d.z], i * 6); } this.g.attributes.position.needsUpdate = true; }
}
const dor = new Ribbon(56, 0xcfcad2, scene, 7), tail = new Ribbon(30, 0xc4c0c6, scene, 7), loop = new Ribbon(18, 0xcfcad2, hands, 0);
for (const k of others.slice(0, NEAR)) k.dor = new Ribbon(18, 0xa9a6b0, scene, 4);

// ---- your hands: clean skin, soft light and an ink line, as in a drawing ----
const handU = { sun: { value: V(-.35, .75, .55).normalize() }, tone: { value: new THREE.Color(1, 1, 1) } }, skinMat = new THREE.ShaderMaterial({ uniforms: handU, vertexColors: true, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 c,n,e;void main(){c=color;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform vec3 sun,tone;varying vec3 c,n,e;void main(){vec3 N=normalize(n);if(dot(N,e)<0.)N=-N;float l=dot(N,sun),k=.74+.16*smoothstep(-.35,.0,l)+.12*smoothstep(.15,.75,l);vec3 q=c*mix(vec3(.93,.80,.78),vec3(1.),smoothstep(-.4,.3,l))*k*1.06;gl_FragColor=vec4(q*tone,1.);}' }),
  inkMat = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.0017*-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(.13,.06,.045,1.);}' });
// The arm is drawn out past the elbow so that its end is never in the picture.
function hand(p, n, c, i) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(as(Int16Array, p), (v, i) => { v /= 60000; return i % 3 === 2 && v > .2 ? .2 + (v - .2) * 5 : v; }), 3)); g.setAttribute('normal', new THREE.BufferAttribute(as(Int8Array, n), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(c), 3, true)); g.setIndex(new THREE.BufferAttribute(as(Uint16Array, i), 1)); const o = new THREE.Group(); o.add(new THREE.Mesh(g, inkMat), new THREE.Mesh(g, skinMat)); hands.add(o); return o; }
// Two hands. Each has three shapes: closed, open flat, and half open to reach for the string; the left one is the right one in a mirror.
const PINCH = V(-.03, .056, -.052), PALM = V(-.012, .02, -.07), arms = [1, -1].map(side => { const g = new THREE.Group(), shapes = { shut: hand(rp, rn, rc, ri), open: hand(op, on, oc, oi), half: hand(hp, hn, hc, hi) }; for (const s in shapes) { shapes[s].scale.x = side; g.add(shapes[s]); } hands.add(g); return { g, shapes, side, x: side * .5, y: -.2, roll: 0 }; });
const work = { s: 0, seen: 0, rate: 0, busy: 0, flat: 0 }, GRIP = V(0, -.2, -.45); // GRIP: where the string is held

// ---- the round ----
// Rivals stand on the five open roofs. Before a round, `state` is only a kite that is not drawn.
const HOMES = ROOFS.roofs.map(r => { const d = Math.hypot(r.x, r.y); return { az: Math.atan2(r.x, r.y) / DEG, el: Math.atan2(r.h - 17.3, d) / DEG, d, p: V(r.x, r.h - 17.3, -r.y) }; });
let match = null, state = { on: false, k: newKite(0), input: newInput() };
const dirOf = (az, el) => V(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
let roll = 0, edgeAz = 58, yaw = 0, pitch = .12, spin = 0; const lean = V(0, 0, 0); const A3 = V(0, 0, 0); let W = 1, H = 1, turned = 0;
function kiteSize(L) { return L * Math.tan(Math.max(.42, 3.8 / Math.pow(Math.max(.8, L / 46), .95)) * DEG); } // near it fills the hand, at two kilometres it is a speck
let wide = 61; const zoom = L => 1 - .24 * clamp(Math.log(Math.max(1, L / 110)) / 3, 0, 1); // your eyes follow it into the distance
function setKite(m, k, t) {
  m.position.copy(dirOf(k.az, k.el)).multiplyScalar(k.L); M4.lookAt(EYE, m.position, V(0, 1, 0)); Q.setFromRotationMatrix(M4); Q2.setFromEuler(new THREE.Euler(-.3 - k.ten * .15 + (1 - k.ten) * .35, Math.sin(t * 2.3 + k.L) * .16 + k.va * .006, -k.nose + Math.sin(t * 3.1) * .05 * (1.3 - k.ten), 'ZXY')); m.quaternion.copy(Q).multiply(Q2); m.scale.setScalar(kiteSize(k.L)); m.updateMatrixWorld();
}
// Kheench, hand over hand and close together: the right hand draws the string down, the left reaches over it, takes the string and draws in turn, while the right opens and comes back.
// Holding still, only the right hand is there. Giving dheel, it opens flat and the string runs over the palm.
// One round of the two hands, seen from the string, in hand widths: [when, left x, y, shape, right x, y, shape]
const ROUND = [[0, -.08, .05, 'half', .02, -.16, 'shut'], [.3, .03, .13, 'half', -.10, -.24, 'shut'], [.5, .05, .14, 'shut', -.05, -.21, 'half'], [.76, -.11, .03, 'shut', .10, -.10, 'half'], [1, -.08, .05, 'half', .02, -.16, 'shut']], HANDW = .31;
const HOLD = V(0, 0, 0), W0 = V(0, 0, 0);
function moveHands(dt, t, k, input, gone) {
  const w = work, slack = gone ? 0 : input.slack, d = Math.max(0, k.drawn - w.seen), tall = H > W, z = tall ? .64 : .62, hy = Math.tan(handCam.fov * DEG / 2) * z, out = Math.min(.8, hy * handCam.aspect + .14), gx = (k.az * DEG - yaw) * .16 + (tall ? 0 : .02), gy = -hy * (tall ? .5 : .42); w.seen = k.drawn;
  w.rate += (d / Math.max(dt, .001) - w.rate) * (1 - Math.exp(-dt / (d > 0 ? .05 : .2))); const pulling = !gone && w.rate > .12; w.busy += ((pulling ? 1 : 0) - w.busy) * (1 - Math.exp(-dt * (pulling ? 26 : 7))); // the hands go on by themselves while the finger is lifted for the next swipe
  if (pulling) { const was = w.s; w.s += Math.min(3, .8 + w.rate * 1.7) * dt; if (was < .5 && w.s >= .5 || w.s >= 1) { sound.draw(k.ten); buzz(9); } w.s %= 1; } else if (w.busy < .05) w.s = 0;
  w.flat += ((slack > .06 && !pulling ? 1 : 0) - w.flat) * Math.min(1, dt * 14);
  let n = 0; while (w.s > ROUND[n + 1][0]) n++; const p = ROUND[n], q = ROUND[n + 1], v = (w.s - p[0]) / (q[0] - p[0]), u = v * v * (3 - 2 * v), m = 1 - Math.exp(-dt * 30), at = i => mix(p[i], q[i], u) * HANDW;
  arms.forEach((a, i) => {
    const right = !i, c = right ? 4 : 1; let shape = p[c + 2], x = gx + at(c), y = gy + at(c + 1);
    if (right) { x = mix(gx, x, w.busy); y = mix(gy + slack * .02, y, w.busy); if (w.busy < .3) shape = w.flat > .5 ? 'open' : 'shut'; } else { x = mix(gx - out, x, w.busy); y = mix(gy + .03, y, w.busy); if (w.busy < .5) shape = 'half'; }
    if (gone) { x = gx + a.side * out; y = gy - .06; shape = 'half'; }
    a.x += (x - a.x) * m; a.y += (y - a.y) * m; a.roll += ((shape === 'open' ? 1 : 0) - a.roll) * Math.min(1, dt * 16); for (const s in a.shapes) a.shapes[s].visible = s === shape;
    a.g.rotation.set(.10 - a.roll * .2 + Math.sin(t * 1.3 + i) * .012, a.side * (1.24 - a.roll * .28), a.side * (.04 + a.roll * .27), 'YXZ'); a.g.position.set(0, 0, 0); a.g.updateMatrixWorld();
    HOLD.copy(shape === 'open' ? PALM : PINCH); HOLD.x *= a.side; HOLD.applyMatrix4(a.g.matrixWorld); const far = z + (right ? 0 : .035 * w.busy); a.g.position.set(a.x - HOLD.x, a.y - HOLD.y + (slack ? Math.sin(t * 23) * .0012 * slack : 0), -far - HOLD.z); a.g.updateMatrixWorld(); a.g.visible = Math.abs(a.x - gx) < out - .01;
  });
  // the string stays in the middle; the hand that has it only bends it a little
  const has = w.busy > .3 && w.s > .42 ? arms[1] : arms[0]; HOLD.set(mix(has.x, gx + (has.x - gx) * .3, w.busy), has.y, -z - .05 * w.busy); GRIP.lerp(HOLD, gone ? 1 : 1 - Math.exp(-dt * 40));
}
let waves = [], waveT = 0, waveSide = 1, tugWas = 0, nod = 0, puffWas = 0, tenWas = .5; const UP = V(0, 1, 0), THREAD = .42; let chain = []; // THREAD: degrees between two points of the thread
const buzz = n => { if (!sound.off) try { navigator.vibrate?.(n); } catch {} }; let rub = 0; // a small knock in the hand, on phones that can
function place(dt, t) {
  const lost = state.wait > 0 && match?.falling.find(f => f.owner === state && f.age < 4.5), look2 = lost || state.k, // after a cut you look after your kite as it flies off
     k = state.k, input = state.input, e = 1 - Math.exp(-(state.on ? 4.5 : 2.6) * dt), idle = !state.on, gone = state.wait > 0, ty = idle ? Math.sin(t * .09) * 26 : clamp(look2.az, -edgeAz, edgeAz), tp = idle ? 3 + Math.sin(t * .13) * 3 : H > W ? look(look2.el) : clamp(look2.el - 15, -9, 34); const was = yaw; yaw += (ty * DEG - yaw) * e; if (dt) roll += (clamp((yaw - was) / dt * .07, -.05, .05) - roll) * Math.min(1, dt * 4); pitch += (tp * DEG - pitch) * e;
  lean.lerp(V(Math.sin(yaw) * .3 + Math.sin(t * .7) * .02, -k.tug * .035 + Math.sin(t * 1.5) * .008, -Math.cos(yaw) * .12 + k.tug * .08), Math.min(1, dt * 5)); cam.position.copy(lean); cam.rotation.set(pitch + k.tug * .008 * Math.sin(t * 31), -yaw, -roll + Math.sin(t * .6) * .004, 'YXZ'); cam.updateMatrixWorld();
  const f = wide * (idle ? 1 : zoom(k.L)) * (1 - .16 * lens.zoom); /* in a pech your eyes come closer */ if (Math.abs(cam.fov - f) > .02) { cam.fov += (f - cam.fov) * e; cam.updateProjectionMatrix(); }
  moveHands(dt, t, k, input, gone);
  if (idle) for (const a of arms) a.g.visible = false; tail.m.visible = loop.m.visible = dor.m.visible = mine.visible = !idle && !gone;
  if (idle || gone) return;
  // the kite, a little larger than life so it stays visible far away
  setKite(mine, k, t); mine.rotateX(-.16 * nod); mine.updateMatrixWorld(); if (k.puff > .35 && puffWas <= .35) buzz(22); puffWas = k.puff; if (k.ten > .72 && tenWas < .3) sound.twang(); if (k.ten < .3 || k.ten > .72) tenWas = k.ten;
  // the dor hangs lower when it is loose, and the wind bends it sideways
  A3.copy(GRIP); cam.localToWorld(A3); tmp.set(0, .1, .02); mine.localToWorld(tmp); const span = tmp.distanceTo(A3), far = 1 / (1 + span / 220), near = 1.8 + 2.4 * (1 - far), sag = span * (.004 + .085 * Math.pow(1 - k.ten, 1.6)) * far, bow = span * .05 * (1 - k.ten) * k.windX * far; // near: more points close to the hand, where a long string bends most in the picture
  // every stroke sends a wave up the dor, and the kite nods when it arrives
  if (k.tug > .35 && k.tug > tugWas && waveT <= 0) { waves.push({ at: 0, a: .02 * (.4 + k.tug) * (waveSide = -waveSide) }); waveT = .2; } tugWas = k.tug; waveT -= dt; for (const w of waves) w.at += dt / (.16 + span / 1500); if (waves.length && waves[0].at > 1.1) { waves.shift(); nod = 1; } nod = Math.max(0, nod - dt * 4); const across = tmp.clone().sub(A3).cross(UP).normalize();
  for (let i = 0; i <= dor.n; i++) { const u = Math.pow(i / dor.n, near), h = 4 * u * (1 - u), p = dor.pts[i].lerpVectors(A3, tmp, u); p.y -= sag * h; p.x += bow * h; const reach = p.distanceTo(cam.position), sway = (Math.sin(u * 15 - t * (4 + input.slack * 9)) * .012 * k.loose + Math.sin(t * 13 + u * 9) * .0012 * k.ten + Math.sin(t * 61 + u * 22) * .0016 * k.tug) * h, hump = waves.reduce((q, w) => q + w.a * Math.exp(-(((i / dor.n - w.at) * 9) ** 2)), 0) * Math.sqrt(h); p.addScaledVector(across, (sway + hump) * reach); p.y += hump * .35 * reach; } dor.draw(cam.position, u => mix(.0009, .00055, Math.min(1, u * 3))); if (match) match.line = k.up < .25 ? null : dor.pts.filter((_, i) => i % 2 === 0).map(seen);
  // a loose thread trails from the kite: a chain that remembers its motion, so it curls and loops when the kite dips
  mine.localToWorld(W0.set(0, -1.05, 0)); const [ha, he] = angles(W0); if (!chain.length || Math.abs(chain[0].x - ha) + Math.abs(chain[0].y - he) > 12) chain = Array.from({ length: tail.n + 1 }, (_, i) => ({ x: ha - i * .3, y: he - i * .3, u: ha - i * .3, v: he - i * .3 }));
  for (let left = Math.min(dt, .05); left > .0001; left -= 1 / 60) {
    const h = Math.min(left, 1 / 60), keep = Math.exp(-1.5 * h), blow = -(k.windX >= 0 ? 1 : -1) * (3.5 + 6 * k.wind);
    chain.forEach((c, i) => { if (!i) return; const vx = (c.x - c.u) * keep, vy = (c.y - c.v) * keep; c.u = c.x; c.v = c.y; c.x += vx + (blow + Math.sin(t * 1.9 + i * .42) * 7) * h * h; c.y += vy + (-3.4 + Math.sin(t * 1.3 + i * .55 + 2) * 7) * h * h; });
    for (let n = 0; n < 6; n++) { chain[0].x = ha; chain[0].y = he; for (let i = 1; i < chain.length; i++) { const a = chain[i - 1], b = chain[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .001, q = (d - THREAD) / d * (i > 1 ? .5 : 1); b.x -= dx * q; b.y -= dy * q; if (i > 1) { a.x += dx * q; a.y += dy * q; } } }
  }
  chain.forEach((c, i) => tail.pts[i].copy(dirOf(c.x, c.y)).multiplyScalar(k.L)); tail.draw(cam.position, () => .0006);
  // under the hand the string falls to the terrace: straight while it is pulled, loose and curling when it runs
  const by = -Math.tan(handCam.fov * DEG / 2) * -GRIP.z * 1.1; for (let i = 0; i <= loop.n; i++) { const u = i / loop.n, p = loop.pts[i]; p.set(GRIP.x * (1 - u * .8), mix(GRIP.y, by, u), GRIP.z + .02 * u); p.x += Math.sin(u * 9 - t * (3 + input.slack * 14)) * (.002 + .010 * Math.max(input.slack, 1 - k.ten)) * Math.sin(u * 2.6); } loop.draw(EYE, () => .0007);
}

// ---- the rivals: kite, dor and name ----
const NAME_COL = ['#ffe08a', '#9fd4ff', '#a8eab0', '#ffb3d1', '#ffc48a', '#d3bcff'], DOR_COL = [0xfff4f8, 0x2f86ff, 0x17a34a, 0xe0317c, 0xf07a13, 0x8a4be0];
function nameTag(text, col) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); let f = 40; g.font = `700 ${f}px system-ui,'Noto Sans Gujarati',sans-serif`; f = Math.min(f, f * 350 / g.measureText(text).width); g.font = `700 ${f}px system-ui,'Noto Sans Gujarati',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#0b1622'; g.strokeText(text, 192, 38); g.fillStyle = col; g.fillText(text, 192, 38);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), sizeAttenuation: false, depthTest: false, transparent: true })); s.scale.set(.25, .0469, 1); s.renderOrder = 9; scene.add(s); return s;
}
const rivals = HOMES.map((h, i) => ({ kite: bigKite(6), dor: new Ribbon(26, DOR_COL[i + 1], scene, 5), tag: null }));
function placeRivals(t) {
  rivals.forEach((r, i) => {
    const p = match?.players.find(q => q.i === i + 1), on = !!p && state.on && !p.wait && !p.away; r.kite.visible = r.dor.m.visible = on; if (r.tag) r.tag.visible = on && (net.phase !== 'menu' && !p.name.startsWith('🤖') || match.fights.some(q => q.a === match.me && q.b === p)); /* friends in a room always carry their name */ if (!on) return; const k = p.k; setKite(r.kite, { L: k.L, az: k.az, el: k.el, ten: k.ten, va: k.va, nose: Math.sin(k.nose) * 1.1 }, t); /* also a friend's circling kite is shown upright */ W0.set(0, .1, .02); r.kite.localToWorld(W0); const a = HOMES[i].p, f = match.fights.find(q => q.a === match.me && q.b === p) || match.fightOf(p), sag = a.distanceTo(W0) * (.01 + .08 * Math.pow(1 - k.ten, 1.6));
    for (let j = 0; j <= r.dor.n; j++) { const u = j / r.dor.n, q = r.dor.pts[j].lerpVectors(a, W0, u); q.y -= sag * 4 * u * (1 - u) * (f ? .3 : 1); }
    p.line = r.dor.pts.map(seen); clear(r.dor, p.line); if (f && f.a === match.me) bend(r.dor.pts, f.at, t); // the rules look at the same dor as you do
    r.dor.draw(cam.position, () => .0006); r.tag.position.copy(r.kite.position).addScaledVector(cam.getWorldDirection(W0).set(0, -1, 0), kiteSize(k.L) * 1.5 + k.L * .03);
  });
}
// cut kites, floating down
const drops = Array.from({ length: 12 }, () => ({ kite: bigKite(6), dor: new Ribbon(40, 0xfff4f8, scene, 5), ring: null })), loot = { k: null, t: 0 };
drops.forEach(d => { d.ring = document.createElement('div'); d.ring.className = 'catch'; d.ring.hidden = true; $('hud').prepend(d.ring); });
const onScreen = v => { const q = v.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, ok: q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 }; };
function placeDrops(dt, t) {
  drops.forEach((d, i) => {
    const f = match?.falling[i]; d.kite.visible = d.dor.m.visible = !!f; if (!f) { d.ring.hidden = true; return; } d.kite.material = papers[f.kite];
    // it tumbles away on the wind with its cut dor hanging behind it in a long wave. A little larger than life, so that you can watch it go
    setKite(d.kite, { az: f.az, el: f.el, L: f.L, ten: .1, va: 0, nose: Math.sin(f.nose) * .5 + Math.sin(f.age * 1.9) * .7 }, t); const s = Math.max(kiteSize(f.L), f.L * .02), o = d.kite.position, side = Math.sign(f.va) || 1; d.kite.scale.setScalar(s); d.kite.updateMatrixWorld(); W0.set(0, .1, .02); d.kite.localToWorld(W0); tmp.crossVectors(cam.getWorldDirection(tmp), UP).normalize();
    const open = Math.min(1, .35 + f.age * .5); for (let j = 0; j <= 40; j++) { const u = j / 40, wave = Math.sin(u * 9 - t * 3.2) * u * 1.1 + Math.sin(u * 21 - t * 5) * u * .25; d.dor.pts[j].copy(W0).addScaledVector(tmp, (-side * u * 7 * open + wave) * s); d.dor.pts[j].y -= (u * 9 + Math.cos(u * 8 - t * 2.6) * u * .8) * s * (1.35 - open * .5); }
    d.dor.draw(cam.position, () => .0011);
    const q = onScreen(o); d.ring.hidden = !q.ok || f.owner === match.me; d.ring.style.transform = `translate(${q.x}px,${q.y}px)`;
  });
}
function pointNose() { // while the kite circles, a small arrow beside it shows where its nose points: far away the kite itself is too small to tell
  const k = state.k, on = state.on && !state.wait && k.up >= 1 && k.nosed, a = $('nose'); a.hidden = !on; if (!on) return; const q = onScreen(mine.position), far = Math.max(26, Math.atan(kiteSize(k.L) / k.L) / (cam.fov * DEG) * H * 1.5);
  a.style.transform = `translate(${q.x}px,${q.y}px) rotate(${k.nose}rad) translateY(${-far}px)`; a.classList.toggle('go', k.held > 0);
}
function showGap() { // two dor cross in the picture but one is far behind the other: say how far, right there
  const g = $('gap'), c = match?.miss, on = state.on && !state.wait && state.k.up >= 1 && c && match.t - c.t < .45 && !match.fightOf(match.me) && !match.rub; g.hidden = !on; if (!on) return; const q = onScreen(dirOf(c.at.az, c.at.el).multiplyScalar(60)), far = gu(Math.max(5, Math.round(Math.abs(c.m) / 5) * 5));
  const text = c.m > 0 ? `એ ${far} મી દૂર છે · ઢીલ 👆` : `એ ${far} મી નજીક છે · ખેંચો 👇`; if (g.textContent !== text && match.t - (showGap.t ?? -9) > .25 || showGap.t > match.t) { g.textContent = text; showGap.t = match.t; } g.style.transform = `translate(${clamp(q.x + 12, 8, W - 170)}px,${clamp(q.y - 10, 60, H - 120)}px)`;
}
// ---- the pech seen close up: the two dor in an X, sliding with your pulls, wearing thin and at last snapping ----
const lens = { c: $('lens'), g: $('lens').getContext('2d'), on: 0, slide: 0, theirs: 0, was: 0, x: 0, y: 0, a: 0, b: 1, col: '#fff', mine: 1, foe: 1, snap: 0, lost: false, rib: null, at: null, side: 1, zoom: 0 };
function slope(line, at) { let best = 1e9, a = 0; for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], d = Math.hypot((p[0] + q[0]) / 2 - at.az, (p[1] + q[1]) / 2 - at.el); if (d < best) { best = d; a = Math.atan2(p[1] - q[1], (q[0] - p[0]) * Math.cos(at.el * DEG)); } } return a; }
function strand(g, angle, col, slide, h, split, shake) { // one dor, 130 wide each way. h: what is left of it. split: how far the two broken ends have sprung apart
  g.save(); g.rotate(angle); const half = x => 9 * (1 - .78 * (1 - h) * Math.exp(-((x / 26) ** 2)));
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * split * 70, split * split * 26); g.rotate(s * split * .35); const from = 0, to = 150; g.beginPath(); for (let x = from; x <= to; x += 6) g.lineTo(s * x, -half(x) + Math.sin(x * .09 + slide * .2) * shake); for (let x = to; x >= from; x -= 6) g.lineTo(s * x, half(x) + Math.sin(x * .09 + slide * .2) * shake); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0008'; g.stroke();
    g.save(); g.clip(); g.lineWidth = 3; g.strokeStyle = '#0004'; g.beginPath(); for (let i = -1; i < 12; i++) { const x = s * 14 * i + ((slide % 14) + 14) % 14; g.moveTo(x - 6, -10); g.lineTo(x + 6, 10); } g.stroke(); g.restore();
    g.lineWidth = 2; g.strokeStyle = col; const n = Math.round((1 - h) * 7) + (split ? 5 : 0); for (let i = 0; i < n; i++) { const x = s * (split ? 2 : 6 + i * 5), y = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(x, y * half(x) * .6); g.quadraticCurveTo(x - s * 8, y * (13 + i * 2), x - s * (12 + i * 3), y * (15 + (i * 7) % 12)); g.stroke(); } g.restore(); // loose fibres
  }
  g.restore();
}
function showLens(dt) {
  const L = lens, me = match?.me, f = match && state.on && !state.wait && match.fightOf(me), r = !f && match && state.on && !state.wait && match.rub, k = state.k, now = f || r; L.snap = Math.max(0, L.snap - dt);
  if (now && !L.snap) {
    const i = f ? (f.a === me ? f.b : f.a).i - 1 : extras.indexOf(r.x), their = f ? rivals[i].dor : others[i].dor, line = f ? match.dorOf(f.a === me ? f.b : f.a) : r.x.line, mine = match.dorOf(me);
    L.a = slope(mine, now.at); L.b = slope(line, now.at); const d = Math.atan(Math.tan(L.b - L.a)); if (Math.abs(d) < .6) L.b = L.a + (d < 0 ? -.6 : .6); /* a narrow X is opened a little, so that it can be seen */ L.col = f ? '#' + new THREE.Color(DOR_COL[i + 1]).getHexString() : '#b9b4c6'; L.mine = clamp(k.str, 0, 1); L.foe = clamp(f ? (f.a === me ? f.b : f.a).k.str : r.x.hp, 0, 1); L.rib = their; L.at = now.at; L.over = (f ? k.above : r.above) > 0;
    L.slide += clamp(k.drawn - L.was, 0, .2) * 420 - state.input.slack * dt * 260; L.theirs += (f && (f.a === me ? f.b : f.a).input.pull ? 190 : 30) * dt; const q = onScreen(dirOf(now.at.az, now.at.el).multiplyScalar(60)); if (!L.on) L.side = q.x > W * .5 ? -1 : 1; const x = clamp(q.x + L.side * (H > W ? 92 : 170), 66, W - 66), y = clamp(q.y - 20, H > W ? 150 : 70, Math.max(75, H * .32)) /* above the big words */, e = L.on ? 1 - Math.exp(-dt * 9) : 1; L.x += (x - L.x) * e; L.y += (y - L.y) * e;
  }
  L.was = k.drawn; L.on = clamp(L.on + (now || L.snap ? dt * 6 : -dt * 5), 0, 1); L.zoom += ((now || L.snap ? 1 : 0) - L.zoom) * (1 - Math.exp(-dt * 3)); L.c.hidden = !L.on; if (!L.on) return;
  L.c.style.transform = `translate(${L.x}px,${L.y}px) scale(${.5 + .5 * L.on})`; L.c.style.opacity = L.on; const g = L.g, gone = L.snap ? 1 - Math.pow(L.snap / .9, 2) : 0, rub = now ? Math.min(1, k.q + .15) : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 264, 264); g.translate(132, 132); g.save(); g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fillStyle = '#0d1622e0'; g.fill(); g.clip(); g.translate((Math.random() - .5) * 5 * rub, (Math.random() - .5) * 5 * rub);
  const own = () => strand(g, L.a, '#f4f0f6', L.slide, L.mine, L.lost ? gone : 0, rub * 2), other = () => strand(g, L.b, L.col, L.theirs, L.foe, L.lost ? 0 : gone, rub * 2); if (L.over) { other(); own(); } else { own(); other(); }
  if (now && k.q > .15 || L.snap > .65) for (let i = 0; i < 7; i++) { const a = Math.random() * 7, d = 8 + Math.random() * 42; g.fillStyle = i % 2 ? '#ffd25a' : '#fff3c4'; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 5, 5); }
  g.restore(); g.beginPath(); g.arc(0, 0, 126, 0, 7); g.lineWidth = 5; g.strokeStyle = '#ffd675'; g.stroke();
}
// when a dor snaps, its lower part falls back towards the hand that held it
const stub = { r: new Ribbon(20, 0xffffff, scene, 6), from: null, age: 9 }; stub.r.m.visible = false; stub.r.m.material.transparent = true;
function snapped(e) { // the cut that just happened was yours or hit you
  const L = lens; if (!L.at) return; L.snap = .9; L.lost = e.l === match.me; if (L.lost) L.mine = .05; else L.foe = .05; const rib = L.lost ? dor : L.rib, n = dirOf(L.at.az, L.at.el); if (!rib) return; let best = 1e9, b = 1; rib.pts.forEach((q, j) => { const d = tmp.copy(q).sub(cam.position).angleTo(n); if (j && d < best) { best = d; b = j; } });
  stub.from = Array.from({ length: 21 }, (_, i) => { const x = i / 20 * b, j = Math.min(b - 1, Math.floor(x)); return rib.pts[j].clone().lerp(rib.pts[j + 1], x - j); }); stub.age = 0; stub.r.m.material.color.copy(rib.m.material.color); L.at = null;
}
function placeStub(dt) {
  const s = stub; s.age += dt; const on = !!s.from && s.age < 1.6; s.r.m.visible = on; if (!on) return; const far = s.from[20].distanceTo(s.from[0]), a = s.age; s.from.forEach((p, i) => { const u = i / 20; s.r.pts[i].copy(p).lerp(s.from[0], u * Math.min(.6, a * .45)); s.r.pts[i].y -= far * .22 * u * u * a * a; s.r.pts[i].x += Math.sin(u * 14 - a * 13) * far * .02 * u * Math.exp(-a); }); s.r.m.material.opacity = Math.min(1, (1.6 - a) * 1.6); s.r.draw(cam.position, () => .0009);
}
function tryCatch(x, y) { // a tap on a falling kite
  let best = null, gap = Math.max(52, H * .15); match.falling.forEach(f => { if (f.owner === match.me) return; const q = onScreen(dirOf(f.az, f.el).multiplyScalar(f.L)), d = Math.hypot(q.x - x, q.y - y); if (q.ok && d < gap) { gap = d; best = f; } }); return !!best && match.grab(match.me, best);
}

// ---- night: tukkal on the dor, lamps and fireworks in the sky ----
const GLOW = 330; let night = false; const lampTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 34, 2, 32, 34, 31); r.addColorStop(0, 'rgba(255,150,60,.55)'); r.addColorStop(.35, 'rgba(255,140,50,.28)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const b = g.createLinearGradient(0, 20, 0, 46); b.addColorStop(0, '#e2561a'); b.addColorStop(.6, '#ff9a42'); b.addColorStop(1, '#ffe0a0'); g.fillStyle = b; g.beginPath(); g.moveTo(24, 20); g.lineTo(40, 20); g.lineTo(43, 44); g.lineTo(21, 44); g.fill(); return new THREE.CanvasTexture(c); })();
const pointMat = (map, more) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float size;attribute vec3 tint;varying vec3 c;void main(){c=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=size;}', fragmentShader: map ? 'uniform sampler2D map;varying vec3 c;void main(){vec4 q=texture2D(map,gl_PointCoord);gl_FragColor=vec4(q.rgb*c*q.a,q.a);}' : 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.0,d),1.);}' });
function cloud(n, map) { const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['tint', 3], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); const m = new THREE.Points(g, pointMat(map)); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; scene.add(m); return { m, n, i: 0, put(p, r, gr, b, s) { if (this.i >= n) return; g.attributes.position.setXYZ(this.i, p.x, p.y, p.z); g.attributes.tint.setXYZ(this.i, r, gr, b); g.attributes.size.setX(this.i++, s); }, done() { g.setDrawRange(0, this.i); this.i = 0; for (const k in g.attributes) g.attributes[k].needsUpdate = true; } }; }
const lamps = cloud(GLOW, lampTex), stars = cloud(420, null), wish = Array.from({ length: 150 }, () => ({ az: Math.random() * 190 - 95, el: Math.random() ** 1.5 * 52, d: 130 + Math.random() ** .6 * 1100, v: .5 + Math.random() * .7, ph: Math.random() * 9 })), TINT = [[1, 1, 1], [1, .75, .75], [.8, 1, .8], [1, .9, .6]]; let shells = [], shellT = 1;
function nightLife(dt, t) {
  lamps.m.visible = night; stars.m.visible = true; const hot = match && state.on && (match.fightOf(match.me) || match.rub); // sparks where the two dor rub
  if (hot) for (let i = 0; i < 7; i++) stars.put(dirOf(hot.at.az + (Math.random() - .5) * 1.7, hot.at.el + (Math.random() - .5) * 1.7).multiplyScalar(60), 1, .75, .35, H * scale / 390 * (3 + Math.random() * 6));
  if (!night) { stars.done(); return; } const px = H * scale / 390;
  for (const w of wish) { w.el += w.v * dt; if (w.el > 52) w.el = -4; lamps.put(dirOf(w.az + Math.sin(t * .2 + w.ph) * 2, w.el).multiplyScalar(w.d), 1, .9, .8, px * (3 + 1100 / w.d)); }
  others.forEach((k, i) => { if (i % 6 === 0) for (let j = 1; j < 4; j++) lamps.put(W0.lerpVectors(k.a, k.p, 1 - j * .09), 1, .9, .8, px * 7); }); lamps.done();
  if ((shellT -= dt) < 0) { shellT = 5 + Math.random() * 7; burst(Math.random() * 120 - 60, 14 + Math.random() * 26); }
  for (const s of shells) { s.age += dt; for (const v of s.v) { v[3] += v[0] * dt; v[4] += v[1] * dt; v[1] -= 3.2 * dt; stars.put(dirOf(s.az + v[3], s.el + v[4]).multiplyScalar(900), ...s.c.map(q => q * Math.max(0, 1 - s.age / 1.7)), px * 5); } } shells = shells.filter(s => s.age < 1.7); stars.done();
}
function burst(az, el) { const c = [[1, .3, .25], [1, .8, .25], [.35, 1, .5], [.4, .7, 1], [1, .45, .8]][Math.random() * 5 | 0], v = []; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, s = 2 + Math.random() * 6; v.push([Math.cos(a) * s, Math.sin(a) * s + 1.5, 0, 0, 0]); } shells.push({ az, el, c, v, age: 0 }); sound.boom(); }
async function setNight(on) { night = on; picture.t.value = await sky(on); crowdU.dim.value.set(on ? 0x5a628f : 0xffffff); handU.tone.value.set(on ? 0xf2dcd0 : 0xffffff); }

// ---- touch: swipe down = pull, hold and move up = let out, tap = dip and turn ----
const root = $('root'); let touch = null;
const at = e => turned === 90 ? [e.clientY, innerWidth - e.clientX] : turned === -90 ? [innerHeight - e.clientY, e.clientX] : turned ? [innerWidth - e.clientX, innerHeight - e.clientY] : [e.clientX, e.clientY];
root.addEventListener('pointerdown', e => { if (!state.on || touch || e.target.closest('button,.card')) return; const [x, y] = at(e); try { root.setPointerCapture(e.pointerId); } catch {} touch = { id: e.pointerId, x0: x, y, y0: y, t: performance.now(), far: 0, x, mx: 0, my: 0 }; state.input.lean = 0; });
root.addEventListener('pointermove', e => {
  if (!touch || e.pointerId !== touch.id) return; const [x, y] = at(e), dy = y - touch.y; touch.far = Math.max(touch.far, Math.hypot(x - touch.x0, y - touch.y0));
  if (dy > 0) { state.input.pull += dy / H; touch.y0 = Math.max(touch.y0, y - H * .05); if (touch.far > 14) done('pull', dy / H); } // moving down pulls straight away, and the finger's new place is the new start
  if (dy > 0 && touch.my < 0) touch.mx = touch.my = 0; touch.mx = touch.mx * .85 + x - touch.x; touch.my = touch.my * .85 + dy; touch.x = x; // which way this swipe goes; a thumb never moves quite straight, so up to 25 degrees counts as straight
  if (dy > 0 && touch.far > 14) { const s = Math.abs(touch.mx) / Math.max(1, touch.my); state.input.lean = s > .47 ? Math.sign(touch.mx) * Math.min(1.2, .3 + (s - .47) * 1.3) : 0; if (state.input.lean) done('tap', dy / H * 3); }
  if (touch.my > H * .012) touch.y0 = y; // turning down after dheel is a pull at once, so the kite is caught with the nose where you saw it; a finger that only drifts keeps the dheel
  touch.y = y; state.input.slack = clamp((touch.y0 - y - H * .035) / (H * .3), 0, 1);
});
const end = e => { if (!touch || e.pointerId !== touch.id) return; const [x] = at(e); if (e.type === 'pointerup' && touch.far < 14 && performance.now() - touch.t < 350) { if (!tryCatch(x, touch.y)) { state.input.tap = x < W / 2 ? -1 : 1; sound.flap(); done('tap', 1); } } touch = null; state.input.slack = 0; };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, end); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!state.on) return; if (e.key === 'ArrowDown') { state.input.pull += .09; done('pull', .1); } else if (e.key === 'ArrowUp') { state.input.slack = 1; } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.repeat) { state.input.tap = e.key === 'ArrowLeft' ? -1 : 1; done('tap', 1); } }); addEventListener('keyup', e => { if (e.key === 'ArrowUp') state.input.slack = 0; });
addEventListener('blur', () => { touch = null; state.input.slack = 0; });

// ---- three short lessons, only until you have done them once ----
const LESSONS = [['pull', '👇 આંગળી નીચે ખસેડો = <b>ખેંચ</b>', .9], ['slack', '👆 દબાવી રાખીને આંગળી ઉપર = <b>ઢીલ</b>', 1.5], ['aim', '🔄 ઢીલમાં પતંગ ગોળ ફરે. મોઢું જે બાજુ હોય ત્યારે ખેંચો = <b>પતંગ ત્યાં જાય</b>', 2]], keep = { get: () => { try { return localStorage.kite3dTaught25; } catch { return ''; } }, set: () => { try { localStorage.kite3dTaught25 = '1'; } catch {} } }; let lesson = 0, got = 0, tipT = 0, caughtTip = 0;
function tip(html, secs) { $('tip').innerHTML = html; $('tip').hidden = false; tipT = secs; }
function teach() { const l = LESSONS[lesson]; got = 0; if (l) tip(l[1], 1e9); else { keep.set(); tip('બીજાના પતંગ <b>જેટલા જ દૂર</b> જાઓ, પછી દોરી અડાડો = <b>પેચ</b><br>ઉપર હો તો ઝડપી ખેંચ, નીચે હો તો ઝડપી ઢીલ', 8); } }
function done(what, much) { if (state.k.up < 1 || LESSONS[lesson]?.[0] !== what) return; got += much; if (got >= LESSONS[lesson][2]) { lesson++; teach(); } }

// ---- what happened in the round ----
function pop(big, small = '', kind = '') { const p = $('pop'); p.hidden = true; void p.offsetWidth; p.className = kind; $('small').hidden = !small; $('big').textContent = big; $('small').textContent = small; p.hidden = false; clearTimeout(pop.t); pop.t = setTimeout(() => p.hidden = true, kind.includes('little') ? 1100 : 1700); }
function note(s) { const d = document.createElement('div'); d.textContent = s; $('notes').prepend(d); while ($('notes').children.length > 2) $('notes').lastChild.remove(); setTimeout(() => d.remove(), 4000); }
function happen(e) {
  const me = match.me;
  if (e.type === 'cut') {
    crowdU.joy.value = 1; sound.cheer(e.w === me ? 1 : .55); if (night) burst(e.f.az, e.f.el); const who = e.l ? e.l.name + ' નો' : 'બીજી અગાશીનો'; buzz(e.w === me ? 70 : 0);
    if (e.l === me) buzz([90, 50, 160]); if (e.w === me || e.l === me) snapped(e); const later = (...a) => setTimeout(() => { if (state.on) pop(...a); }, 380); /* first you see the dor snap */ if (e.w === me && e.x && !e.bonus) later('કાયપો છે!', '', 'win little'); else if (e.w === me) later('કાયપો છે!', `${who} પતંગ કાપ્યો` + (e.bonus ? '   સળંગ ત્રણ! 🎉' : ''), 'win'); else if (e.l === me) { winding = false; later('કાયપો છે!', `${e.w.name} એ તમારો પતંગ કાપ્યો`, 'lose'); touch = null; state.input.slack = 0; };
    if (e.w === me && ++caughtTip < 4) tip('👆 કપાયેલા પતંગ પર ટેપ કરો = <b>પકડો</b>', 5);
  } else if (e.type === 'grab') { if (e.p === me) { pop('પકડ્યો!', '', 'win little'); sound.chime(); } }
  else if (e.type === 'strain') { tip('⚠️ પવન જોરમાં છે! ધીમે ખેંચો કે <b>ઢીલ આપો</b>', 2.5); buzz([60, 40, 60]); }
  else if (e.type === 'broke' && e.p !== me || e.type === 'land' && e.p !== me) {} else if (e.type === 'broke') { pop(e.torn ? 'પતંગ ફાટ્યો!' : 'દોરી તૂટી!', 'જોરદાર પવનમાં બહુ ઝડપથી ખેંચ્યું', 'lose'); sound.zing(); buzz([90, 50, 160]); touch = null; state.input.slack = 0; }
  else if (e.type === 'land') { pop('પતંગ ઊતર્યો', 'નવી દોરી સાથે ફરી ચગે છે', 'little'); sound.flap(); winding = false; }
  else if (e.type === 'pech' && e.a === me) { sound.zing(); navigator.vibrate?.(60); } else if (e.type === 'touch') { sound.zing(); buzz(30); } else if (e.type === 'free' && e.a === me) {} else if (e.type === 'end') finish(e.rank);
}
// what to do in a pech: above the other kite pull fast, below it let out fast
let lullTold = false, lullTips = 0;
function advice(k) {
  if (k.trick && k.qPull > .3) return ['ગોટા મારીને ખેંચ! 💥', 1]; const up = k.above > 0, where = up ? 'તમે ઉપર છો: ' : 'તમે નીચે છો: ', good = up ? k.qPull > .6 : k.qSlack > .5;
  if (up && k.act === 'empty') return ['દોરી ટૂંકી થઈ ગઈ! ઢીલ આપો', -1];
  return good ? [up ? 'ઝડપી ખેંચ! ચાલુ રાખો' : windy(k) > .6 ? 'પવન સાથે ઢીલ! ચાલુ રાખો' : 'લાંબી ઢીલ! ચાલુ રાખો', 1] : [where + (up ? 'ઝડપથી ખેંચો ⬇' : 'ઝડપથી ઢીલ આપો ⬆'), k.act === 'still' ? -1 : 0];
}
function board() {
  const box = $('live'); match.rank().forEach((p, i) => { const d = box.children[i] || box.appendChild(document.createElement('div')); d.style.opacity = p.away ? .5 : ''; if (!d.firstChild) d.append(document.createElement('span'), document.createElement('b')); d.className = p.i === 0 ? 'me' : ''; d.firstChild.textContent = p.name; d.lastChild.textContent = '✂️ ' + gu(p.cuts); }); while (box.children.length > match.players.length) box.lastChild.remove();
}
function showHud() {
  const k = state.k, s = Math.ceil(match.left), f = match.fightOf(match.me), wait = state.wait > 0; $('far').textContent = wait ? '' : gu(Math.round(k.L)) + ' મી'; $('wind').textContent = (k.windX > 0 ? '→' : '←') + (k.wind > STRONG ? ' જોરદાર પવન' : k.wind < WEAK ? ' ધીમો પવન' : ''); if (k.wind < WEAK - .05 && !lullTold && !wait && lesson > 2) { lullTold = true; if (++lullTips < 4) tip('પવન ધીમો છે: નાના <b>ઠુમકા</b> મારો, પતંગ ઉપર રહેશે', 5); } else if (k.wind > WEAK + .1) lullTold = false; $('wind').classList.toggle('strong', k.wind > STRONG); $('reel').hidden = wait || k.up < 1; $('reel').classList.toggle('on', winding); $('clock').textContent = gu(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); $('clock').classList.toggle('late', s <= 10); if (s <= 10 && s !== showHud.s) sound.tick(); showHud.s = s;
  const str = wait ? 0 : Math.max(0, k.str); $('str').style.transform = `scaleX(${str})`; $('str').className = str > .5 ? '' : str > .25 ? 'half' : 'low'; board();
  $('again').hidden = !wait; if (wait) $('again').textContent = 'નવો પતંગ ' + gu(Math.ceil(state.wait)) + ' સેકન્ડમાં';
  const x = match.rub?.x; $('pech').hidden = !f && !x; if ((f || x) && lesson > 2) $('tip').hidden = true; else if (tipT > 0) $('tip').hidden = false; if (f || x) { const a = advice(k); $('foe').textContent = f ? f.b.name : 'બીજી અગાશી'; $('mineS').style.transform = `scaleX(${Math.max(0, k.str)})`; $('foeS').style.transform = `scaleX(${Math.max(0, f ? f.b.k.str : x.hp)})`; $('act').textContent = a[0]; $('act').className = a[1] > 0 ? 'good' : a[1] < 0 ? 'bad' : ''; }
}
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function finish(rank) {
  state.on = false; touch = null; $('replay').hidden = net.phase !== 'menu' && !net.host; $('hold').textContent = net.phase !== 'menu' && !net.host ? (net.names[0] || 'મિત્ર') + ' ફરી શરૂ કરે તેની રાહ જુઓ…' : ''; const top = rank[0], tie = rank.filter(p => p.cuts === top.cuts); $('hud').hidden = true; $('end').hidden = false; crowdU.joy.value = 1; sound.cheer(1); sound.quiet();
  $('who').textContent = tie.length > 1 ? 'બરાબરી! ' + tie.map(p => p.name).join(', ') : top.i === 0 ? '🏆 તમે જીત્યા!' : '🏆 ' + top.name + ' જીત્યા!'; const tb = $('rows'); tb.textContent = '';
  rank.forEach((p, i) => { const tr = tb.insertRow(); if (p.i === 0) tr.className = 'me'; for (const v of [gu(i + 1), p.name, gu(p.cuts), gu(p.caught), gu(p.lost)]) tr.insertCell().textContent = v; });
}

// ---- screen ----
const sound = new Sound(); let scale = Math.min(devicePixelRatio || 1, 2);
function size() {
  const side = Math.abs(turned) === 90, w = innerWidth, h = innerHeight; W = side ? h : w; H = side ? w : h; root.style.width = W + 'px'; root.style.height = H + 'px'; root.classList.toggle('tall', H > W);
  root.style.transform = turned === 90 ? `translateX(${w}px) rotate(90deg)` : turned === -90 ? `translateY(${h}px) rotate(-90deg)` : turned ? `translate(${w}px,${h}px) rotate(180deg)` : '';
  edgeAz = H > W ? 60 : 44; renderer.setPixelRatio(scale); renderer.setSize(W, H); for (const c of [cam, handCam]) { c.aspect = W / H; c.fov = wide = W / H > 1.5 ? 61 : W > H ? 68 : 80; c.updateProjectionMatrix(); }
}
addEventListener('resize', size); size();
// The picture always stands upright, whichever way the phone is held, also when the phone's own rotation is locked: gravity tells which side of the page is up.
const FLIP = /iP(hone|ad|od)/.test(navigator.userAgent) ? -1 : 1; let held = 0, newSide = 0;
function gravity(e) {
  const g = e.accelerationIncludingGravity; if (!g || g.x === null) return; const a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180, x = (g.x * Math.cos(a) - g.y * Math.sin(a)) * FLIP, y = (g.x * Math.sin(a) + g.y * Math.cos(a)) * FLIP;
  if (Math.max(Math.abs(x), Math.abs(y)) < 4.5 || Math.abs(Math.abs(x) - Math.abs(y)) < 2) { held = 0; return; } // lying flat or half way: keep it as it is
  const now = Math.abs(x) > Math.abs(y) ? (x > 0 ? 90 : -90) : y > 0 ? 0 : 180; if (now === turned || now !== newSide) { newSide = now; held = e.timeStamp; return; }
  if (held && e.timeStamp - held > 350) { held = 0; turned = now; touch = null; state.input.slack = 0; size(); }
}
addEventListener('devicemotion', gravity);
const pickRow = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const q of $(id).children) q.setAttribute('aria-pressed', q === b); fn(Number(b.dataset.v)); });
let mins = 3, count = 3, level = 0, myKite = 0, wantNight = 1;
pickRow('mins', v => mins = v); pickRow('level', v => level = v); pickRow('light', v => { wantNight = v; setNight(!!v); }); pickRow('count', v => { count = v; [...document.querySelectorAll('.friend')].forEach((q, i) => q.hidden = i >= v); });
PATTERNS.forEach((p, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 120; drawPattern(c.getContext('2d'), 120, p); b.dataset.v = i; b.setAttribute('aria-pressed', i === 0); b.setAttribute('aria-label', 'પતંગ ' + gu(i + 1)); b.append(c); $('kites').append(b); }); pickRow('kites', v => myKite = v);
$('showRules').onclick = () => { $('setup').hidden = true; $('rules').hidden = false; }; $('closeRules').onclick = () => { $('setup').hidden = false; $('rules').hidden = true; };
$('home').onclick = () => { if (net.phase !== 'menu') { online.leave(); outside(''); return; } $('end').hidden = true; $('menu').hidden = false; match = null; };
const clean = online.clean, net = online.net; let together = false, bots = 0; // together: with friends in a room
function ready() { // the player's name, or nothing if it is missing. Must run in a tap: phones allow sound and the motion sensor only then
  const name = clean($('name').value); if (!name) { $('err').textContent = 'પહેલા તમારું નામ લખો'; $('name').focus(); return ''; } $('err').textContent = ''; document.activeElement?.blur(); sound.start(); window.DeviceMotionEvent?.requestPermission?.().catch(() => {}); return name;
}
const full = () => { try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); } catch {} }, awake = () => navigator.wakeLock?.request('screen').catch(() => {});
function dress() { // kites and names of the others
  rivals.forEach((r, i) => { const p = match.players.find(q => q.i === i + 1); if (r.tag && r.tag.userData.name === p?.name) return; if (r.tag) { scene.remove(r.tag); r.tag.material.map.dispose(); r.tag.material.dispose(); r.tag = null; } if (p) { r.kite.material = papers[p.kite]; r.tag = nameTag(p.name, NAME_COL[i + 1]); r.tag.userData.name = p.name; r.tag.visible = false; } });
}
function play(options) {
  winding = false; touch = null; match = new Match({ level: 0, homes: [{ az: 0 }, ...HOMES], extras, ...options }); state = match.me; state.on = true; mine.material = papers[state.kite]; dress(); awake();
  $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('notes').textContent = ''; $('pop').hidden = true; risen = false; learnT = 0; lesson = keep.get() ? 3 : 0; tip('પતંગ ચગે છે…', 1e9); $('song').textContent = '🎵 ' + sound.name; $('leave').hidden = net.phase === 'menu'; return match;
}
async function begin() {
  const name = ready(); if (!name) return; full(); const names = [name, ...[...document.querySelectorAll('.friend')].slice(0, count).map((q, i) => '🤖 ' + (clean(q.value) || 'કોમ્પ્યુટર ' + gu(i + 1)))], free = PATTERNS.map((_, i) => i).filter(i => i !== myKite);
  await setNight(!!wantNight); play({ names, kites: [myKite, ...names.slice(1).map((_, i) => free[i])], mins, level });
}
// ---- a room with friends ----
const card = id => { for (const c of ['setup', 'rules', 'lobby']) $(c).hidden = c !== id; $('menu').hidden = !id; if (id) $('end').hidden = $('hud').hidden = true; };
const busy = on => { for (const b of ['make', 'join', 'go']) $(b).disabled = on; };
function mode(v) { together = !!v; $('setup').classList.toggle('net', together); $('setup').classList.toggle('invited', !!online.invited && together); }
function outside(text) { state.on = false; match = null; sound.quiet(); busy(false); mode(1); card('setup'); $('err').textContent = text; } // back at the first card, after a room
online.setup({
  home: outside, status: text => note(text), add: dress, over: finish,
  wait(text) { if (net.phase === 'menu') $('err').textContent = text; else if (net.phase === 'lobby') $('wait').textContent = text; },
  start(o) { setNight(!!o.night); return play(o); },
  lobby() {
    state.on = false; match = null; sound.quiet(); busy(false); $('err').textContent = ''; $('code').textContent = net.code; const ul = $('people'); ul.textContent = ''; const slots = Object.keys(net.names).map(Number);
    for (const s of slots) { const li = document.createElement('li'), t = document.createElement('span'); t.textContent = (s ? '🪁 ' : '👑 ') + net.names[s] + (s === net.slot ? ' (તમે)' : ''); li.append(t); if (net.host && s) { const b = document.createElement('button'); b.textContent = '✕'; b.setAttribute('aria-label', net.names[s] + ' ને કાઢો'); b.onclick = () => { if (b.dataset.sure) online.kick(s); else { b.dataset.sure = 1; b.textContent = 'કાઢી મૂકો?'; } }; li.append(b); } ul.append(li); }
    $('hostOnly').hidden = $('begin').hidden = !net.host; $('begin').disabled = slots.length < 2; $('lock').textContent = net.locked ? '🔒 રૂમ લૉક છે. ખોલવા દબાવો' : '🔓 બધા આવી ગયા? રૂમ લૉક કરો';
    $('wait').textContent = net.host ? (slots.length < 2 ? 'મિત્રોની રાહ જોવાય છે… લિંક મોકલીને અહીં પાછા આવો અને આ પેજ ખુલ્લું રાખો.' : 'બધા આવી જાય એટલે ચગાવો!') : (net.names[0] || 'મિત્ર') + ' શરૂ કરે તેની રાહ જુઓ…'; card('lobby');
  },
}, PATTERNS.length);
pickRow('with', mode); pickRow('bots', v => bots = v);
$('make').onclick = () => { const name = ready(); if (!name) return; busy(true); $('err').textContent = 'રૂમ બને છે…'; online.create({ name, kite: myKite }); };
$('join').onclick = () => { const name = ready(), room = online.invited || $('room').value.trim().toUpperCase(); if (!name) return; if (!/^[A-Z]{6}$/.test(room)) { $('err').textContent = 'મિત્રે મોકલેલો ૬ અક્ષરનો કોડ લખો'; return; } busy(true); full(); $('err').textContent = 'જોડાય છે…'; online.join({ name, kite: myKite }, room); };
$('invite').onclick = async () => {
  const url = location.origin + location.pathname + '#r=' + net.code, text = '🪁 પતંગ લડાવવા આવો! રૂમ ' + net.code; try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); $('wait').textContent = 'લિંક કૉપિ થઈ. WhatsApp માં મોકલો.'; } catch { $('wait').textContent = url; }
};
$('lock').onclick = online.lock; $('begin').onclick = () => { full(); online.start({ mins, night: wantNight, bots, level }); }; $('out').onclick = () => { online.leave(); outside(''); };
{ let sure = 0; $('leave').onclick = () => { if (sure) { clearTimeout(sure); sure = 0; $('leave').textContent = '✕'; online.leave(); outside(''); } else { $('leave').textContent = 'રૂમ છોડો?'; sure = setTimeout(() => { sure = 0; $('leave').textContent = '✕'; }, 2500); } }; }
$('go').onclick = begin; $('replay').onclick = () => net.phase === 'menu' ? begin() : online.toLobby();
// the firki: held down, it winds the dor in and the kite comes down
let winding = false, learnT = 0; // learnT: seconds of lessons; nobody fights you meanwhile, for half a minute at most
 $('reel').addEventListener('pointerdown', e => { winding = true; try { $('reel').setPointerCapture(e.pointerId); } catch {} }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('reel').addEventListener(n, () => winding = false); addEventListener('blur', () => winding = false);
$('song').onclick = () => { $('song').textContent = '🎵 ' + sound.next(); }; $('mute').onclick = () => { const m = sound.mute(); $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', m); };
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); last = 0; });
let last = 0, slowT = 0, frames = 0, risen = false, hudT = 0;
function step(dt, t) {
  crowdU.t.value = t; crowdU.joy.value = Math.max(0, crowdU.joy.value - dt * .3);
  if (state.on) {
    const held = state.k.held; state.input.wind = winding && !state.wait; if (state.input.slack > .15) done('slack', dt); if (risen && lesson < 3) { if ((learnT += dt) > 30) { lesson = 3; teach(); } else state.k.safe = Math.max(state.k.safe, .6); } match.step(dt); if (held === 0 && state.k.held > 0) { sound.flap(); buzz(26); if (Math.abs(state.k.nose) > .5) done('aim', 1); } if ((match.fightOf(state) || match.rub) && (rub -= dt) < 0) { rub = .16; buzz(14); } if (state.wait > 0) { sound.play({ rate: 0, wind: gust(match.t), ten: .2 }, dt); risen = false; } else { sound.play(state.k, dt, match.fightOf(state) || match.rub); if (state.k.up >= 1 && !risen) { risen = true; teach(); } }
    if ((tipT -= dt) <= 0) $('tip').hidden = true; for (const e of match.events.splice(0)) { online.relay(e); happen(e); } if (state.on) online.frame(dt);
    const away = net.lost; $('lost').hidden = !away; if (away) $('lost').textContent = net.away ? 'ફરી જોડાય છે…' : (net.names[0] || 'મિત્ર') + ' ના ફોનની રાહ જોવાય છે…';
  }
  place(dt, t); pointNose(); showGap(); showLens(dt); placeStub(dt); placeRivals(t); placeDrops(dt, t); moveOthers(t); nightLife(dt, t); if (state.on && (hudT -= dt) < 0) { hudT = .1; showHud(); }
}
function draw() { renderer.clear(); renderer.render(scene, cam); renderer.clearDepth(); renderer.render(hands, handCam); }
function loopFrame(now) {
  requestAnimationFrame(loopFrame); if (window.PAUSE) return; const raw = last ? (now - last) / 1000 : .016; last = now; step(Math.min(.05, raw), now / 1000); draw();
  if (raw < .2) { slowT += raw; if (++frames === 90) { if (slowT / 90 > .024 && scale > .8) { scale = Math.max(.8, scale * .82); size(); } frames = slowT = 0; } } // a slow phone gets a lighter picture
}
people(); loadCity().then(() => setNight(true)).then(() => { $('go').disabled = false; $('go').textContent = 'ચગાવો!'; requestAnimationFrame(loopFrame); }).catch(e => { $('go').textContent = 'ફોટો ખૂલ્યો નહીં. પેજ ફરી ખોલો.'; console.error(e); });
// A phone can keep an old copy of this page for a while. Ask for the newest version number, and open the page afresh if this copy is older. Never in the middle of a round.
async function newest() {
  if (state.on || net.phase !== 'menu' || !location.protocol.startsWith('http')) return; try { const r = await fetch('version.txt?' + Date.now(), { cache: 'no-store' }), v = r.ok ? (await r.text()).trim() : ''; if (state.on || net.phase !== 'menu' || !/^\d{1,5}$/.test(v) || Number(v) <= Number(VERSION) || $('name').value) return;
    const u = new URL(location.href); if (u.searchParams.get('v') === v) return; u.searchParams.set('v', v); location.replace(u); } catch {} // without the internet the copy at hand is good enough
}
if (online.invited) { mode(1); $('asked').textContent = 'રૂમ ' + online.invited; } // an invite link offers only name, kite and join
newest(); document.addEventListener('visibilitychange', () => { if (!document.hidden) newest(); }); addEventListener('pageshow', e => { if (e.persisted) newest(); });
window.GAME = { net, online, get match() { return match; }, step, draw, renderer };
