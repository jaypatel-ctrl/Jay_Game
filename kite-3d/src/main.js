import * as THREE from 'three';
import dayBytes from '../day.webp'; import nightBytes from '../night.webp'; import nearPos from '../near_pos.bin'; import nearIdx from '../near_idx.bin'; import ROOFS from '../roofs.json';
import rp from '../right_pos.bin'; import rn from '../right_nor.bin'; import rc from '../right_col.bin'; import ri from '../right_idx.bin';
import op from '../open_pos.bin'; import on from '../open_nor.bin'; import oc from '../open_col.bin'; import oi from '../open_idx.bin';
import { Sound } from './sound.js'; import { Match, newInput, newKite, gust, MIN, MAX } from './rules.js'; import { PATTERNS, drawPattern } from './patang.js';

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
  fragmentShader: 'uniform sampler2D map;uniform vec3 dim;varying vec2 v;varying float l,far;void main(){vec4 c=texture2D(map,v);if(c.a<.02)discard;vec2 q=v*vec2(620.,90.);float fb=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5),cr=abs(sin(v.x*41.+sin(v.y*17.)*2.6))*abs(sin(v.y*33.+sin(v.x*23.)*2.2));c.rgb*=.94+.05*fb+.06*cr;float g=dot(c.rgb,vec3(.3,.5,.2));c.rgb=mix(vec3(g),c.rgb,.9);vec3 k=mix(c.rgb*l*mix(dim,vec3(1.),.35),vec3(.72,.76,.82)*dim*c.a,far);gl_FragColor=vec4(min(k,vec3(c.a)),c.a);}' });
const sheet = new THREE.PlaneGeometry(2.4, 2.4, 10, 10), papers = PATTERNS.map(p => { const c = document.createElement('canvas'); c.width = c.height = 384; drawPattern(c.getContext('2d'), 384, p); return paper(tex(c), false); });
const bigKite = order => { const m = new THREE.Mesh(sheet, papers[0]); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; }, mine = bigKite(8);
const OTHERS = 46, SEG = 10, others = [], flock = new THREE.InstancedMesh(sheet.clone(), paper(tex(cv), true), OTHERS), dors = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf4eee6, transparent: true, opacity: .3 }));
{ const kind = new Float32Array(OTHERS); for (let i = 0; i < OTHERS; i++) { kind[i] = i * 3 % 8; const far = Math.pow(Math.random(), 1.3), d = 45 + far * 420, az = (Math.random() * 170 - 85) * DEG; others.push({ a: V(Math.sin(az) * d, -5 - Math.random() * 4, -Math.cos(az) * d), h: d * (.22 + Math.random() * .5), s: .9 + d * .006, dx: (Math.random() - .2) * d * .35, ph: Math.random() * 60, v: .25 + Math.random() * .4, p: V(0, 0, 0) }); }
  flock.geometry.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 1)); flock.frustumCulled = dors.frustumCulled = false; flock.renderOrder = 2; dors.renderOrder = 1; dors.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(OTHERS * SEG * 6), 3)); scene.add(flock, dors); }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Z = V(0, 0, 1), S = V(1, 1, 1), tmp = V(0, 0, 0), EYE = V(0, 0, 0);
function moveOthers(t) {
  const L = dors.geometry.attributes.position.array; let n = 0;
  others.forEach((k, i) => {
    const w = Math.sin(t * k.v + k.ph), w2 = Math.sin(t * k.v * 1.7 + k.ph * 2), s = k.h * .16; k.p.set(k.a.x + k.dx + w * s + state.k.windX * k.h * .1, k.a.y + k.h + w2 * s * .6, k.a.z - k.h * .3);
    M4.lookAt(EYE, k.p, V(0, 1, 0)); Q.setFromRotationMatrix(M4); Q2.setFromAxisAngle(Z, Math.cos(t * k.v + k.ph) * -.5); Q.multiply(Q2); S.setScalar(k.s); M4.compose(k.p, Q, S); flock.setMatrixAt(i, M4);
    for (let j = 0; j < SEG; j++) for (const u of [j / SEG, (j + 1) / SEG]) { L[n++] = mix(k.a.x, k.p.x, u); L[n++] = mix(k.a.y, k.p.y, u) - k.h * .5 * u * (1 - u); L[n++] = mix(k.a.z, k.p.z, u); }
  }); flock.instanceMatrix.needsUpdate = true; dors.geometry.attributes.position.needsUpdate = true;
}

// ---- the dor: a ribbon that always faces you ----
class Ribbon {
  constructor(n, color, where, order) { this.n = n; this.pts = Array.from({ length: n + 1 }, () => V(0, 0, 0)); this.g = new THREE.BufferGeometry(); this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); const ix = []; for (let i = 0; i < n; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); this.g.setIndex(ix); this.m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.renderOrder = order; where.add(this.m); }
  draw(eye, width) { const a = this.g.attributes.position.array, d = V(0, 0, 0), e = V(0, 0, 0); for (let i = 0; i <= this.n; i++) { const p = this.pts[i], q = this.pts[Math.min(this.n, i + 1)], o = this.pts[Math.max(0, i - 1)]; d.subVectors(q, o); e.subVectors(eye, p); const r = e.length() * width(i / this.n); d.cross(e).normalize().multiplyScalar(r); a.set([p.x + d.x, p.y + d.y, p.z + d.z, p.x - d.x, p.y - d.y, p.z - d.z], i * 6); } this.g.attributes.position.needsUpdate = true; }
}
const dor = new Ribbon(56, 0xfff4f8, scene, 7), loop = new Ribbon(18, 0xfff0f6, hands, 0);

// ---- your hands and the firki ----
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// real surfaces are never one flat colour: skin has pores, creases and blotches, cloth has a weave, wood has grain
function real(kind, o) {
  const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, ...o }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position*100.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;float skin;' + NOISE + (kind === 'hand' ? `
float relief(vec3 p){return skin>.5?.3*n3(p*vec3(9.,9.,5.))+.55*abs(n3(p*vec3(2.6,2.6,6.5)+4.)-.5)+.5*n3(p*1.9):1.6*n3(p*vec3(1.5,1.5,.6))+.25*n3(p*8.);}` : `
float relief(vec3 p){return .6*n3(p*vec3(26.,2.2,26.));}`))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (kind === 'hand' ? `skin=step(.13,diffuseColor.r-diffuseColor.b)*step(diffuseColor.r-diffuseColor.g,.5);
if(skin>.5){float a=n3(vP*.8),b=n3(vP*2.6+7.),c=n3(vP*9.);diffuseColor.rgb*=vec3(.93,.92,.86)*(.86+.2*a+.1*b);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.86,.8),smoothstep(.45,.8,b)*.4);diffuseColor.rgb*=1.-.07*smoothstep(.5,.9,c);}else diffuseColor.rgb*=.84+.2*n3(vP*1.3);` : 'diffuseColor.rgb*=.62+.5*n3(vP*vec3(9.,.8,9.))+.22*n3(vP*vec3(22.,2.,22.));'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float q=relief(vP),k=${kind === 'hand' ? '(skin>.5?.05:.06)' : '.014'};vec3 dx=dFdx(-vViewPosition)*100.,dy=dFdy(-vViewPosition)*100.;float hx=dFdx(q)*k,hy=dFdy(q)*k;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);normal=normalize(abs(d)*normal-sign(d)*(hx*r1+hy*r2));}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (kind === 'hand' ? 'roughnessFactor=skin>.5?.46+.22*n3(vP*7.):.95;' : ''))
      .replace('#include <opaque_fragment>', (kind === 'hand' ? `if(skin>.5){float w=dot(normal,directionalLights[0].direction);outgoingLight+=diffuseColor.rgb*vec3(.5,.13,.06)*directionalLights[0].color*.035*exp(-pow(w*2.6-.1,2.));float e=1.-abs(dot(normal,normalize(vViewPosition)));outgoingLight+=directionalLights[0].color*vec3(.035,.045,.06)*e*e*e;}` : '') + '\n#include <opaque_fragment>');
  }; return m;
}
const soft = new THREE.HemisphereLight(0xdfeaff, 0xb08a6a, 1.75), strong = new THREE.DirectionalLight(0xffe2b8, 2.1); hands.add(soft); { const s = strong; s.position.copy(SUN); hands.add(s); }
// The sleeve is drawn out past the elbow so that its end is never in the picture.
function hand(p, n, c, i) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(as(Int16Array, p), (v, i) => { v /= 60000; return i % 3 === 2 && v > .2 ? .2 + (v - .2) * 2.2 : v; }), 3)); g.setAttribute('normal', new THREE.BufferAttribute(as(Int8Array, n), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(c), 3, true)); g.setIndex(new THREE.BufferAttribute(as(Uint16Array, i), 1)); const m = new THREE.Mesh(g, real('hand', { vertexColors: true, side: THREE.DoubleSide })), o = new THREE.Group(); o.add(m); hands.add(o); return o; }
// Two hands. Each has a closed and an open shape; the left one is the right one in a mirror.
const PINCH = V(-.03, .056, -.052), PALM = V(-.012, .02, -.07), arms = [1, -1].map(side => { const shut = hand(rp, rn, rc, ri), open = hand(op, on, oc, oi), g = new THREE.Group(); g.add(shut, open); shut.scale.x = open.scale.x = side; hands.add(g); return { g, shut, open, side, x: side * .5, y: -.2, roll: 0 }; });
const work = { lead: 0, s: 0, seen: 0, still: 9, flat: 0 }, GRIP = V(0, -.2, -.45); // GRIP: where the string is held

// ---- the round ----
// Rivals stand on the five open roofs. Before a round, `state` is only a kite that is not drawn.
const HOMES = ROOFS.roofs.map(r => { const d = Math.hypot(r.x, r.y); return { az: Math.atan2(r.x, r.y) / DEG, el: Math.atan2(r.h - 17.3, d) / DEG, p: V(r.x, r.h - 17.3, -r.y) }; });
let match = null, state = { on: false, k: newKite(0), input: newInput() };
const dirOf = (az, el) => V(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
let yaw = 0, pitch = .12, spin = 0; const lean = V(0, 0, 0); const A3 = V(0, 0, 0); let W = 1, H = 1, turned = 0;
function kiteSize(L) { return L * Math.tan(Math.max(.5, 5 / Math.pow(Math.max(.75, L / 46), .8)) * DEG); } // near it fills the hand, at two kilometres it is a speck
let wide = 61; const zoom = L => 1 - .24 * clamp(Math.log(Math.max(1, L / 110)) / 3, 0, 1); // your eyes follow it into the distance
function setKite(m, k, t) {
  m.position.copy(dirOf(k.az, k.el)).multiplyScalar(k.L); M4.lookAt(EYE, m.position, V(0, 1, 0)); Q.setFromRotationMatrix(M4); Q2.setFromEuler(new THREE.Euler(-.3 - k.ten * .15 + (1 - k.ten) * .35, Math.sin(t * 2.3 + k.L) * .16 + k.va * .006, -k.nose + Math.sin(t * 3.1) * .05 * (1.3 - k.ten), 'ZXY')); m.quaternion.copy(Q).multiply(Q2); m.scale.setScalar(kiteSize(k.L)); m.updateMatrixWorld();
}
// Hand over hand, as real flyers do: one hand takes the string in the middle and draws it out to its own side, while the other comes in from the edge to take it next.
// Holding still, only the right hand is there. Giving dheel, it opens and the string runs over the palm.
const HOLD = V(0, 0, 0);
function moveHands(dt, t, k, input, gone) {
  const w = work, slack = gone ? 0 : input.slack, d = Math.max(0, k.drawn - w.seen), tall = H > W, z = tall ? .44 : .47, hy = Math.tan(handCam.fov * DEG / 2) * z, edge = Math.min(.36, hy * handCam.aspect + .1), gx = (k.az * DEG - yaw) * .16 + (tall ? .01 : .02), gy = -hy * (tall ? .47 : .4); w.seen = k.drawn;
  if (d > 0) { w.s += d * 2.6; w.still = 0; } else { w.still += dt; if (w.still > .1) w.s = w.lead ? w.s + dt * 4.5 : Math.max(0, w.s - dt * 3); } // the right hand always ends up holding it
  if (w.s >= 1) { w.lead = 1 - w.lead; w.s = 0; if (d > 0) { sound.draw(k.ten); buzz(9); } }
  w.flat += ((slack > .06 && !w.lead ? 1 : 0) - w.flat) * Math.min(1, dt * 14); const m = 1 - Math.exp(-dt * 26), s = w.s, busy = w.lead || s > .02 || d > 0;
  arms.forEach((a, i) => {
    const lead = i === w.lead; let x, y, open = false;
    if (lead) { const u = s * s * (3 - 2 * s); x = gx + a.side * u * edge; y = gy - u * .035 + slack * .02; open = w.flat > .5; } // draws the string outwards
    else { const u = busy ? clamp((s - .12) / .78, 0, 1) : 0, q = u * u * (3 - 2 * u); x = gx + a.side * (1 - q) * (edge + .06); y = gy + .012 + .03 * Math.sin(q * Math.PI); open = u < .9; }
    if (gone) { x = gx + a.side * (edge + .1); y = gy - .06; open = true; }
    a.x += (x - a.x) * m; a.y += (y - a.y) * m; a.roll += ((open && lead ? .55 : open ? -.12 : .06) - a.roll) * Math.min(1, dt * 16); a.shut.visible = !open; a.open.visible = open;
    a.g.rotation.set(.12 - a.roll * .35 + Math.sin(t * 1.3 + i) * .012, a.side * (1.12 - a.roll * .25), a.side * (.02 + a.roll * .55), 'YXZ'); a.g.position.set(0, 0, 0); a.g.updateMatrixWorld();
    HOLD.copy(open && lead ? PALM : PINCH); HOLD.x *= a.side; HOLD.applyMatrix4(a.g.matrixWorld); a.g.position.set(a.x - HOLD.x, a.y - HOLD.y + (slack ? Math.sin(t * 23) * .0012 * slack : 0), -z - HOLD.z); a.g.updateMatrixWorld();
    a.g.visible = Math.abs(a.x - gx) < edge + .05;
  });
  const top = arms[w.lead]; GRIP.lerp(HOLD.set(top.x, top.y, -z), gone ? 1 : 1 - Math.exp(-dt * 60));
}
const buzz = n => { if (!sound.off) try { navigator.vibrate?.(n); } catch {} }; let rub = 0; // a small knock in the hand, on phones that can
function place(dt, t) {
  const k = state.k, input = state.input, e = 1 - Math.exp(-2.6 * dt), idle = !state.on, gone = state.wait > 0, ty = idle ? Math.sin(t * .09) * 26 : k.az * .86, tp = idle ? 3 + Math.sin(t * .13) * 3 : 3 + (k.el - 8) * .62; yaw += (ty * DEG - yaw) * e; pitch += (tp * DEG - pitch) * e;
  lean.lerp(V(Math.sin(yaw) * .3 + Math.sin(t * .7) * .02, -k.tug * .035 + Math.sin(t * 1.5) * .008, -Math.cos(yaw) * .12 + k.tug * .08), Math.min(1, dt * 5)); cam.position.copy(lean); cam.rotation.set(pitch, -yaw, Math.sin(t * .6) * .004, 'YXZ'); cam.updateMatrixWorld();
  const f = wide * (idle ? 1 : zoom(k.L)); if (Math.abs(cam.fov - f) > .02) { cam.fov += (f - cam.fov) * e; cam.updateProjectionMatrix(); }
  moveHands(dt, t, k, input, gone);
  if (idle) for (const a of arms) a.g.visible = false; loop.m.visible = dor.m.visible = mine.visible = !idle && !gone;
  if (idle || gone) return;
  // the kite, a little larger than life so it stays visible far away
  setKite(mine, k, t);
  // the dor hangs lower when it is loose, and the wind bends it sideways
  A3.copy(GRIP); cam.localToWorld(A3); tmp.set(0, .1, .02); mine.localToWorld(tmp); const span = tmp.distanceTo(A3), far = 1 / (1 + span / 220), near = 1.8 + 2.4 * (1 - far), sag = span * (.004 + .085 * Math.pow(1 - k.ten, 1.6)) * far, bow = span * .05 * (1 - k.ten) * k.windX * far; // near: more points close to the hand, where a long string bends most in the picture
  for (let i = 0; i <= dor.n; i++) { const u = Math.pow(i / dor.n, near), h = 4 * u * (1 - u), p = dor.pts[i].lerpVectors(A3, tmp, u); p.y -= sag * h; p.x += bow * h + (Math.sin(t * 13 + u * 9) * .0009 * k.ten + Math.sin(t * 61 + u * 22) * .0016 * k.tug) * Math.min(span, 260) * h; } dor.draw(cam.position, u => mix(.00125, .0006, Math.min(1, u * 3)));
  // under the hand the string falls to the terrace: straight while it is pulled, loose and curling when it runs
  const by = -Math.tan(handCam.fov * DEG / 2) * -GRIP.z * 1.1; for (let i = 0; i <= loop.n; i++) { const u = i / loop.n, p = loop.pts[i]; p.set(GRIP.x * (1 - u * .8), mix(GRIP.y, by, u), GRIP.z + .02 * u); p.x += Math.sin(u * 9 - t * (3 + input.slack * 14)) * (.002 + .010 * Math.max(input.slack, 1 - k.ten)) * Math.sin(u * 2.6); } loop.draw(EYE, () => .001);
}

// ---- the rivals: kite, dor and name ----
const NAME_COL = ['#ffe08a', '#9fd4ff', '#a8eab0', '#ffb3d1', '#ffc48a', '#d3bcff'], DOR_COL = [0xfff4f8, 0x2f86ff, 0x17a34a, 0xe0317c, 0xf07a13, 0x8a4be0];
function nameTag(text, col) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); let f = 40; g.font = `700 ${f}px system-ui,'Noto Sans Gujarati',sans-serif`; f = Math.min(f, f * 350 / g.measureText(text).width); g.font = `700 ${f}px system-ui,'Noto Sans Gujarati',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#0b1622'; g.strokeText(text, 192, 38); g.fillStyle = col; g.fillText(text, 192, 38);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), sizeAttenuation: false, depthTest: false, transparent: true })); s.scale.set(.36, .0675, 1); s.renderOrder = 9; scene.add(s); return s;
}
const rivals = HOMES.map((h, i) => ({ kite: bigKite(6), dor: new Ribbon(26, DOR_COL[i + 1], scene, 5), tag: null })), W0 = V(0, 0, 0), touchPoint = V(0, 0, 0);
function placeRivals(t) {
  rivals.forEach((r, i) => {
    const p = match?.players[i + 1], on = !!p && state.on && !p.wait; r.kite.visible = r.dor.m.visible = on; if (r.tag) r.tag.visible = on; if (!on) return; const k = p.k; setKite(r.kite, k, t); W0.set(0, .1, .02); r.kite.localToWorld(W0); const a = HOMES[i].p, f = match.fightOf(p), sag = a.distanceTo(W0) * (.01 + .08 * Math.pow(1 - k.ten, 1.6));
    for (let j = 0; j <= r.dor.n; j++) { const u = j / r.dor.n, q = r.dor.pts[j].lerpVectors(a, W0, u); q.y -= sag * 4 * u * (1 - u) * (f ? .3 : 1); }
    if (f && f.a === match.me) { // in a pech with you the two dor really touch: both are drawn through one point
      const n = dirOf(f.at.az, f.at.el); let best = 1e9, bi = 1; r.dor.pts.forEach((q, j) => { const g = q.angleTo(n); if (g < best) { best = g; bi = j; } }); touchPoint.copy(n).multiplyScalar(r.dor.pts[bi].length()); const push = touchPoint.clone().sub(r.dor.pts[bi]).add(V(Math.sin(t * 40), Math.cos(t * 47), 0).multiplyScalar(touchPoint.length() * .0016));
      r.dor.pts.forEach((q, j) => { const w = j < bi ? j / bi : j > bi ? (r.dor.n - j) / (r.dor.n - bi) : 1; q.addScaledVector(push, w); });
    }
    r.dor.draw(cam.position, () => .00085); r.tag.position.copy(r.kite.position).addScaledVector(cam.getWorldDirection(W0).set(0, -1, 0), kiteSize(k.L) * 1.5 + k.L * .03);
  });
}
// cut kites, floating down
const drops = Array.from({ length: 5 }, () => ({ kite: bigKite(6), dor: new Ribbon(40, 0xfff4f8, scene, 5), ring: null })), loot = { k: null, t: 0 };
drops.forEach(d => { d.ring = document.createElement('div'); d.ring.className = 'catch'; d.ring.hidden = true; $('hud').prepend(d.ring); });
const onScreen = v => { const q = v.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, ok: q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 }; };
function placeDrops(dt, t) {
  drops.forEach((d, i) => {
    const f = match?.falling[i]; d.kite.visible = d.dor.m.visible = !!f; if (!f) { d.ring.hidden = true; return; } d.kite.material = papers[f.kite];
    setKite(d.kite, { az: f.az, el: f.el, L: f.L, ten: .1, va: 0, nose: f.nose + Math.sin(f.age * 1.9) * 1.1 }, t); const s = kiteSize(f.L), o = d.kite.position; for (let j = 0; j <= 40; j++) { const c = j * .52 - t * 2.4, w = Math.min(j, 14) * s * .045; d.dor.pts[j].set(o.x - f.va * j * s * .012 + Math.sin(c) * w, o.y - j * s * .13 + Math.cos(c) * w * .9, o.z); } // cut string curls d.dor.draw(cam.position, () => .0008);
    const q = onScreen(o); d.ring.hidden = !q.ok || f.owner === match.me; d.ring.style.transform = `translate(${q.x}px,${q.y}px)`;
  });
}
function tryCatch(x, y) { // a tap on a falling kite
  let best = null, gap = Math.max(52, H * .15); match.falling.forEach(f => { if (f.owner === match.me) return; const q = onScreen(dirOf(f.az, f.el).multiplyScalar(f.L)), d = Math.hypot(q.x - x, q.y - y); if (q.ok && d < gap) { gap = d; best = f; } }); return !!best && match.grab(match.me, best);
}

// ---- night: tukkal on the dor, lamps and fireworks in the sky ----
const GLOW = 210; let night = false; const lampTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 34, 2, 32, 34, 31); r.addColorStop(0, 'rgba(255,150,60,.55)'); r.addColorStop(.35, 'rgba(255,140,50,.28)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const b = g.createLinearGradient(0, 20, 0, 46); b.addColorStop(0, '#e2561a'); b.addColorStop(.6, '#ff9a42'); b.addColorStop(1, '#ffe0a0'); g.fillStyle = b; g.beginPath(); g.moveTo(24, 20); g.lineTo(40, 20); g.lineTo(43, 44); g.lineTo(21, 44); g.fill(); return new THREE.CanvasTexture(c); })();
const pointMat = (map, more) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float size;attribute vec3 tint;varying vec3 c;void main(){c=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=size;}', fragmentShader: map ? 'uniform sampler2D map;varying vec3 c;void main(){vec4 q=texture2D(map,gl_PointCoord);gl_FragColor=vec4(q.rgb*c*q.a,q.a);}' : 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.0,d),1.);}' });
function cloud(n, map) { const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['tint', 3], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); const m = new THREE.Points(g, pointMat(map)); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; scene.add(m); return { m, n, i: 0, put(p, r, gr, b, s) { if (this.i >= n) return; g.attributes.position.setXYZ(this.i, p.x, p.y, p.z); g.attributes.tint.setXYZ(this.i, r, gr, b); g.attributes.size.setX(this.i++, s); }, done() { g.setDrawRange(0, this.i); this.i = 0; for (const k in g.attributes) g.attributes[k].needsUpdate = true; } }; }
const lamps = cloud(GLOW, lampTex), stars = cloud(420, null), wish = Array.from({ length: 80 }, () => ({ az: Math.random() * 150 - 75, el: Math.random() ** 1.5 * 52, d: 130 + Math.random() ** .6 * 1100, v: .5 + Math.random() * .7, ph: Math.random() * 9 })), TINT = [[1, 1, 1], [1, .75, .75], [.8, 1, .8], [1, .9, .6]]; let shells = [], shellT = 1;
function nightLife(dt, t) {
  lamps.m.visible = stars.m.visible = night; if (!night) return; const px = H * scale / 390;
  for (const w of wish) { w.el += w.v * dt; if (w.el > 52) w.el = -4; lamps.put(dirOf(w.az + Math.sin(t * .2 + w.ph) * 2, w.el).multiplyScalar(w.d), 1, .9, .8, px * (9 + 1500 / w.d)); }
  const string = (r, n) => { for (let i = 0; i < 6; i++) lamps.put(r.pts[Math.round(n * (.93 - i * .055))], ...TINT[i % 4], px * (21 - i)); }; if (state.on && !state.wait && state.k.up > .6) string(dor, dor.n); rivals.forEach((r, i) => { if (r.kite.visible) string(r.dor, r.dor.n); }); others.forEach((k, i) => { if (i % 6 === 0) for (let j = 1; j < 4; j++) lamps.put(W0.lerpVectors(k.a, k.p, 1 - j * .09), 1, .9, .8, px * 9); }); lamps.done();
  if ((shellT -= dt) < 0) { shellT = 1.6 + Math.random() * 2.6; burst(Math.random() * 120 - 60, 14 + Math.random() * 26); }
  for (const s of shells) { s.age += dt; for (const v of s.v) { v[3] += v[0] * dt; v[4] += v[1] * dt; v[1] -= 3.2 * dt; stars.put(dirOf(s.az + v[3], s.el + v[4]).multiplyScalar(900), ...s.c.map(q => q * Math.max(0, 1 - s.age / 1.7)), px * 5); } } shells = shells.filter(s => s.age < 1.7); stars.done();
}
function burst(az, el) { const c = [[1, .3, .25], [1, .8, .25], [.35, 1, .5], [.4, .7, 1], [1, .45, .8]][Math.random() * 5 | 0], v = []; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, s = 2 + Math.random() * 6; v.push([Math.cos(a) * s, Math.sin(a) * s + 1.5, 0, 0, 0]); } shells.push({ az, el, c, v, age: 0 }); sound.boom(); }
async function setNight(on) { night = on; picture.t.value = await sky(on); crowdU.dim.value.set(on ? 0x5a628f : 0xffffff); soft.intensity = on ? 1.1 : 1.75; soft.color.set(on ? 0xc4b8e0 : 0xdfeaff); strong.intensity = on ? 1.5 : 2.1; strong.color.set(on ? 0xffc78a : 0xffe2b8); dors.material.opacity = on ? .16 : .3; }

// ---- touch: swipe down = pull, hold and move up = let out, tap = dip and turn ----
const root = $('root'); let touch = null;
const at = e => turned === 90 ? [e.clientY, innerWidth - e.clientX] : turned === -90 ? [innerHeight - e.clientY, e.clientX] : turned ? [innerWidth - e.clientX, innerHeight - e.clientY] : [e.clientX, e.clientY];
root.addEventListener('pointerdown', e => { if (!state.on || touch || e.target.closest('button,.card')) return; const [x, y] = at(e); try { root.setPointerCapture(e.pointerId); } catch {} touch = { id: e.pointerId, x0: x, y, y0: y, t: performance.now(), far: 0 }; });
root.addEventListener('pointermove', e => {
  if (!touch || e.pointerId !== touch.id) return; const [x, y] = at(e), dy = y - touch.y; touch.far = Math.max(touch.far, Math.hypot(x - touch.x0, y - touch.y0));
  if (dy > 0) { state.input.pull += dy / H; touch.y0 = Math.max(touch.y0, y - H * .05); if (touch.far > 14) done('pull', dy / H); } // moving down pulls straight away, and the finger's new place is the new start
  touch.y = y; state.input.slack = clamp((touch.y0 - y - H * .035) / (H * .3), 0, 1);
});
const end = e => { if (!touch || e.pointerId !== touch.id) return; const [x] = at(e); if (e.type === 'pointerup' && touch.far < 14 && performance.now() - touch.t < 350) { if (!tryCatch(x, touch.y)) { state.input.tap = x < W / 2 ? -1 : 1; sound.flap(); done('tap', 1); } } touch = null; state.input.slack = 0; };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, end); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!state.on) return; if (e.key === 'ArrowDown') { state.input.pull += .09; done('pull', .1); } else if (e.key === 'ArrowUp') { state.input.slack = 1; } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.repeat) { state.input.tap = e.key === 'ArrowLeft' ? -1 : 1; done('tap', 1); } }); addEventListener('keyup', e => { if (e.key === 'ArrowUp') state.input.slack = 0; });
addEventListener('blur', () => { touch = null; state.input.slack = 0; });

// ---- three short lessons, only until you have done them once ----
const LESSONS = [['pull', '👇 આંગળી નીચે ખસેડો = <b>ખેંચ</b>', .9], ['slack', '👆 દબાવી રાખીને આંગળી ઉપર = <b>ઢીલ</b>', 1.5], ['tap', '👈 ડાબે કે જમણે 👉 ટેપ કરો = <b>પતંગ વળે</b>', 2]], keep = { get: () => { try { return localStorage.kite3dTaught; } catch { return ''; } }, set: () => { try { localStorage.kite3dTaught = '1'; } catch {} } }; let lesson = 0, got = 0, tipT = 0;
function tip(html, secs) { $('tip').innerHTML = html; $('tip').hidden = false; tipT = secs; }
function teach() { const l = LESSONS[lesson]; got = 0; if (l) tip(l[1], 1e9); else { keep.set(); tip('તમારી દોરી બીજાની દોરી પર લઈ જાઓ = <b>પેચ</b>', 7); } }
function done(what, much) { if (state.k.up < 1 || LESSONS[lesson]?.[0] !== what) return; got += much; if (got >= LESSONS[lesson][2]) { lesson++; teach(); } }

// ---- what happened in the round ----
function pop(big, small = '', kind = '') { const p = $('pop'); p.hidden = true; void p.offsetWidth; p.className = kind; $('big').textContent = big; $('small').textContent = small; p.hidden = false; clearTimeout(pop.t); pop.t = setTimeout(() => p.hidden = true, 2600); }
function note(s) { const d = document.createElement('div'); d.textContent = s; $('notes').prepend(d); while ($('notes').children.length > 2) $('notes').lastChild.remove(); setTimeout(() => d.remove(), 4000); }
function happen(e) {
  const me = match.me;
  if (e.type === 'cut') {
    crowdU.joy.value = 1; sound.cheer(e.w === me ? 1 : .55); if (night) burst(e.l.k.az, e.l.k.el);
    if (e.w === me || e.l === me) buzz(e.w === me ? 70 : [90, 50, 160]); if (e.w === me) pop('કાયપો છે!', `${e.l.name} નો પતંગ કાપ્યો +૧૦` + (e.bonus ? '   સળંગ ત્રણ! +૧૫' : ''), 'win'); else if (e.l === me) { pop('કાયપો છે!', `${e.w.name} એ તમારો પતંગ કાપ્યો −૩`, 'lose'); touch = null; state.input.slack = 0; } else note(`${e.w.name}: કાયપો છે! ${e.l.name} નો પતંગ કપાયો` + (e.bonus ? ' (સળંગ ત્રણ)' : ''));
    if (e.l !== me) tip('👆 કપાયેલા પતંગ પર ટેપ કરો = <b>પકડો +૫</b>', 5);
  } else if (e.type === 'grab') { if (e.p === me) { pop('પકડ્યો!', '+૫', 'win'); sound.chime(); } else note(`${e.p.name} એ કપાયેલો પતંગ પકડ્યો`); }
  else if (e.type === 'pech' && e.a === me) { sound.zing(); navigator.vibrate?.(60); } else if (e.type === 'free' && e.a === me) note('પેચ છૂટ્યો'); else if (e.type === 'end') finish(e.rank);
}
const ACT = { pull: ['ઝડપી ખેંચ! ચાલુ રાખો', 1], long: ['લાંબી ઢીલ! ચાલુ રાખો', 1], weak: ['ખેંચ ધીમી છે. ઝડપથી ખેંચો', 0], slack: ['ઢીલ અટક્યા વગર આપો', 0], still: ['દોરી ઘસાય છે! ખેંચો કે ઢીલ આપો', -1], empty: ['દોરી ટૂંકી થઈ ગઈ! ઢીલ આપો', -1] };
function board() {
  const box = $('live'); match.rank().forEach((p, i) => { const d = box.children[i] || box.appendChild(document.createElement('div')); if (!d.firstChild) d.append(document.createElement('span'), document.createElement('b')); d.className = p.i === 0 ? 'me' : ''; d.firstChild.textContent = p.name; d.lastChild.textContent = gu(p.score).replace('-', '−'); }); while (box.children.length > match.players.length) box.lastChild.remove();
}
function showHud() {
  const k = state.k, s = Math.ceil(match.left), f = match.fightOf(match.me), wait = state.wait > 0; $('far').textContent = wait ? '' : gu(Math.round(k.L)) + ' મી'; $('wind').textContent = k.windX > 0 ? '→' : '←'; $('clock').textContent = '⏱ ' + gu(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); $('clock').classList.toggle('late', s <= 10); if (s <= 10 && s !== showHud.s) sound.tick(); showHud.s = s;
  const str = wait ? 0 : Math.max(0, k.str); $('str').style.transform = `scaleX(${str})`; $('str').className = str > .5 ? '' : str > .25 ? 'half' : 'low'; $('ten').style.transform = `scaleX(${wait ? 0 : clamp(k.ten, .02, 1)})`; board();
  $('again').hidden = !wait; if (wait) $('again').textContent = 'નવો પતંગ ' + gu(Math.ceil(state.wait)) + ' સેકન્ડમાં';
  $('pech').hidden = !f; if (f) { const o = f.b, a = ACT[k.act]; $('foe').textContent = o.name; $('mineS').style.transform = `scaleX(${Math.max(0, k.str)})`; $('foeS').style.transform = `scaleX(${Math.max(0, o.k.str)})`; $('act').textContent = a[0]; $('act').className = a[1] > 0 ? 'good' : a[1] < 0 ? 'bad' : ''; }
  else if (match.near && !wait && lesson > 2) { if (tipT < .5) tip(match.near.need === 'slack' ? `${esc(match.near.p.name)} નો પતંગ દૂર છે: <b>ઢીલ આપો</b>` : `${esc(match.near.p.name)} નો પતંગ નજીક છે: <b>ખેંચો</b>`, 1); }
}
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function finish(rank) {
  state.on = false; touch = null; const top = rank[0], tie = rank.filter(p => p.score === top.score && p.cuts === top.cuts && p.lost === top.lost); $('hud').hidden = true; $('end').hidden = false; crowdU.joy.value = 1; sound.cheer(1); sound.quiet();
  $('who').textContent = tie.length > 1 ? 'બરાબરી! ' + tie.map(p => p.name).join(', ') : top.i === 0 ? '🏆 તમે જીત્યા!' : '🏆 ' + top.name + ' જીત્યા!'; const tb = $('rows'); tb.textContent = '';
  rank.forEach((p, i) => { const tr = tb.insertRow(); if (p.i === 0) tr.className = 'me'; for (const v of [gu(i + 1), p.name, gu(p.cuts), gu(p.caught), gu(p.lost), gu(p.score).replace('-', '−')]) tr.insertCell().textContent = v; });
}

// ---- screen ----
const sound = new Sound(); let scale = Math.min(devicePixelRatio || 1, 2);
function size() {
  const side = Math.abs(turned) === 90, w = innerWidth, h = innerHeight; W = side ? h : w; H = side ? w : h; root.style.width = W + 'px'; root.style.height = H + 'px'; root.classList.toggle('tall', H > W);
  root.style.transform = turned === 90 ? `translateX(${w}px) rotate(90deg)` : turned === -90 ? `translateY(${h}px) rotate(-90deg)` : turned ? `translate(${w}px,${h}px) rotate(180deg)` : '';
  renderer.setPixelRatio(scale); renderer.setSize(W, H); for (const c of [cam, handCam]) { c.aspect = W / H; c.fov = wide = W / H > 1.5 ? 61 : W > H ? 68 : 80; c.updateProjectionMatrix(); }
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
let mins = 3, count = 3, level = 1, myKite = 0, wantNight = 0;
pickRow('mins', v => mins = v); pickRow('level', v => level = v); pickRow('light', v => { wantNight = v; setNight(!!v); }); pickRow('count', v => { count = v; [...document.querySelectorAll('.friend')].forEach((q, i) => q.hidden = i >= v); });
PATTERNS.forEach((p, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 120; drawPattern(c.getContext('2d'), 120, p); b.dataset.v = i; b.setAttribute('aria-pressed', i === 0); b.setAttribute('aria-label', 'પતંગ ' + gu(i + 1)); b.append(c); $('kites').append(b); }); pickRow('kites', v => myKite = v);
$('showRules').onclick = () => { $('setup').hidden = true; $('rules').hidden = false; }; $('closeRules').onclick = () => { $('setup').hidden = false; $('rules').hidden = true; };
$('home').onclick = () => { $('end').hidden = true; $('menu').hidden = false; match = null; };
const clean = s => s.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14);
async function begin() {
  const name = clean($('name').value); if (!name) { $('err').textContent = 'પહેલા તમારું નામ લખો'; $('name').focus(); return; } $('err').textContent = ''; document.activeElement?.blur(); sound.start();
  try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); } catch {} window.DeviceMotionEvent?.requestPermission?.().catch(() => {}); navigator.wakeLock?.request('screen').catch(() => {});
  const names = [name, ...[...document.querySelectorAll('.friend')].slice(0, count).map((q, i) => '🤖 ' + (clean(q.value) || 'કોમ્પ્યુટર ' + gu(i + 1)))], free = PATTERNS.map((_, i) => i).filter(i => i !== myKite), order = [2, 0, 1, 3, 4]; // friends fill the roofs from the middle
  await setNight(!!wantNight); match = new Match({ names, kites: [myKite, ...names.slice(1).map((_, i) => free[i])], mins, level, homes: [{ az: 0 }, ...HOMES] }); state = match.me; state.on = true; mine.material = papers[myKite];
  rivals.forEach((r, i) => { if (r.tag) { scene.remove(r.tag); r.tag.material.map.dispose(); r.tag.material.dispose(); r.tag = null; } const p = match.players[i + 1]; if (p) { r.kite.material = papers[p.kite]; r.tag = nameTag(p.name, NAME_COL[i + 1]); } });
  $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('notes').textContent = ''; $('pop').hidden = true; risen = false; lesson = keep.get() ? 3 : 0; tip('પતંગ ચગે છે…', 1e9); $('song').textContent = '🎵 ' + sound.name;
}
$('go').onclick = $('replay').onclick = begin;
$('song').onclick = () => { $('song').textContent = '🎵 ' + sound.next(); }; $('mute').onclick = () => { const m = sound.mute(); $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', m); };
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); last = 0; });
let last = 0, slowT = 0, frames = 0, risen = false, hudT = 0;
function step(dt, t) {
  crowdU.t.value = t; crowdU.joy.value = Math.max(0, crowdU.joy.value - dt * .3);
  if (state.on) {
    if (state.input.slack > .15) done('slack', dt); match.step(dt); if (match.fightOf(state) && (rub -= dt) < 0) { rub = .16; buzz(14); } if (state.wait > 0) { sound.play({ rate: 0, wind: gust(match.t), ten: .2 }, dt); risen = false; } else { sound.play(state.k, dt, match.fightOf(state)); if (state.k.up >= 1 && !risen) { risen = true; teach(); } }
    if ((tipT -= dt) <= 0) $('tip').hidden = true; for (const e of match.events.splice(0)) happen(e);
  }
  place(dt, t); placeRivals(t); placeDrops(dt, t); moveOthers(t); nightLife(dt, t); if (state.on && (hudT -= dt) < 0) { hudT = .1; showHud(); }
}
function draw() { renderer.clear(); renderer.render(scene, cam); renderer.clearDepth(); renderer.render(hands, handCam); }
function loopFrame(now) {
  requestAnimationFrame(loopFrame); if (window.PAUSE) return; const raw = last ? (now - last) / 1000 : .016; last = now; step(Math.min(.05, raw), now / 1000); draw();
  if (raw < .2) { slowT += raw; if (++frames === 90) { if (slowT / 90 > .024 && scale > .8) { scale = Math.max(.8, scale * .82); size(); } frames = slowT = 0; } } // a slow phone gets a lighter picture
}
people(); loadCity().then(() => { $('go').disabled = false; $('go').textContent = 'ચગાવો!'; requestAnimationFrame(loopFrame); }).catch(e => { $('go').textContent = 'ફોટો ખૂલ્યો નહીં. પેજ ફરી ખોલો.'; console.error(e); });
window.GAME = { get match() { return match; }, step, draw, renderer };
