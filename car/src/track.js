// The mountain and its road. No drawing here, so the tests can use it too.
// x and z lie flat, y is up. A heading of 0 looks along +x and grows to the right.
import { PLACES } from './places.js';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }
export const fbm = (x, z) => noise(x, z) * .55 + noise(x * 2.1 + 7, z * 2.1) * .28 + noise(x * 4.3, z * 4.3 + 3) * .17;

export let place = PLACES[0]; const GRADE = .05, TIGHT = 1 / 14, LENGTH = 3100;
export function mountain(x, z) { // the slope before the road was cut into it
  const w = z + place.amp[0] * Math.sin(x / 70 + z / 190 + place.ph) + place.amp[1] * Math.sin(x / 31 + 1.3 - z / 90 + place.ph * 1.7), SLOPE = place.slope;
  if (w > -90) return SLOPE * w; const low = -90 * SLOPE - SLOPE * 120 * (1 - Math.exp((w + 90) / 120)); return w < -330 ? low + (-330 - w) * .55 : low;
}
function gradient(x, z) { const e = 2; return [(mountain(x + e, z) - mountain(x - e, z)) / (2 * e), (mountain(x, z + e) - mountain(x, z - e)) / (2 * e)]; }

export const SAFE = [80, 480, 900, 1270, 1620, 1950, 2330, 2650]; // after a fall the car goes back to the last of these
export let road, ICE, HEAPS;
function build() { // walk along the slope at a steady climb, with a hairpin at each turning place
  const turns = place.turns; let x = -190, z = 0, th = 0, k = 0, way = 1, leg = 0; const X = [], Z = [], T = [], K = [], raw = [];
  for (let i = 0; i <= LENGTH; i++) {
    X.push(x); Z.push(z); T.push(th); K.push(k); raw.push(mountain(x, z)); if (way > 0 ? x > turns[leg] : x < turns[leg]) { way = -way; leg++; }
    const [gx, gz] = gradient(x, z), g = Math.hypot(gx, gz), up = Math.atan2(gz, gx), lift = Math.asin(clamp(GRADE / g, 0, .9)), want = up - way * (Math.PI / 2 - lift);
    const off = Math.atan2(Math.sin(want - th), Math.cos(want - th)), aim = i > LENGTH - 75 ? 0 : clamp(off * .07, -TIGHT, TIGHT); k += clamp(aim - k, -.0045, .0045); th += k; x += Math.cos(th); z += Math.sin(th);
  }
  const n = X.length, Y = raw.map((_, i) => { let s = 0, w = 0; for (let j = -200; j <= 200; j += 5) { const g = Math.exp(-j * j / 11000); s += raw[clamp(i + j, 0, n - 1)] * g; w += g; } return s / w; });
  const base = Y[n - 95]; for (let i = n - 180; i < n; i++) Y[i] = lerp(Y[i], base, smooth(n - 180, n - 40, i)); // level ground in front of the hotel
  const G = Y.map((_, i) => (Y[Math.min(n - 1, i + 2)] - Y[Math.max(0, i - 2)]) / (Math.min(n - 1, i + 2) - Math.max(0, i - 2)));
  const W = K.map((_, i) => { let s = 0; for (let j = -12; j <= 12; j += 3) s += Math.min(1, Math.abs(K[clamp(i + j, 0, n - 1)]) / .06); return 4 + 2 * s / 9 + 8 * smooth(n - 55, n - 25, i); });
  const r = { n, X, Y, Z, T, K, G, W, grid: new Map() }; for (let i = 0; i < n; i += 2) { const key = Math.floor(X[i] / 16) + ',' + Math.floor(Z[i] / 16); (r.grid.get(key) || r.grid.set(key, []).get(key)).push(i); }
  // side -1 is left, 1 is right: is there a drop, and does a wall of painted stones stand there?
  const drop = side => K.map((_, i) => { const d = W[i] + 7; return Y[i] - mountain(X[i] - Math.sin(T[i]) * d * side, Z[i] + Math.cos(T[i]) * d * side); });
  r.drop = { [-1]: drop(-1), 1: drop(1) };
  r.wall = {}; for (const side of [-1, 1]) r.wall[side] = K.map((k, i) => { if (r.drop[side][i] < 1.2) return 0; if (i > n - 60 || Math.abs(k) > .04 || SAFE.some(q => i > q - 10 && i < q + 70)) return 1; return hash(Math.floor(i / 9), side + 5) < .2 && i > 130 ? 0 : 1; });
  return r;
}
export function at(s, lat = 0) { // a place on the road, `lat` metres right of the middle
  s = clamp(s, 0, road.n - 1.001); const i = Math.floor(s), f = s - i, th = lerp(road.T[i], road.T[i + 1], f);
  return { x: lerp(road.X[i], road.X[i + 1], f) - Math.sin(th) * lat, z: lerp(road.Z[i], road.Z[i + 1], f) + Math.cos(th) * lat, y: lerp(road.Y[i], road.Y[i + 1], f), th, w: lerp(road.W[i], road.W[i + 1], f), g: road.G[i], k: road.K[i] };
}
export function locate(x, z, from) { // where on the road is this place, searching near the last answer (hairpins lie close together)
  let best = 1e9, b = from | 0; for (let i = Math.max(0, (from | 0) - 14), e = Math.min(road.n - 1, (from | 0) + 14); i <= e; i++) { const d = (road.X[i] - x) ** 2 + (road.Z[i] - z) ** 2; if (d < best) { best = d; b = i; } }
  const th = road.T[b], dx = x - road.X[b], dz = z - road.Z[b]; return { s: b + dx * Math.cos(th) + dz * Math.sin(th), lat: -dx * Math.sin(th) + dz * Math.cos(th) };
}
export function near(x, z) { // blended road height and distance outside its edge
  const cx = Math.floor(x / 16), cz = Math.floor(z / 16); let sw = 0, sy = 0, edge = 1e9, idx = -1;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const l = road.grid.get((cx + a) + ',' + (cz + b)); if (l) for (const i of l) { const d2 = (road.X[i] - x) ** 2 + (road.Z[i] - z) ** 2, w = 1 / (d2 + .5) ** 3; sw += w; sy += w * road.Y[i]; const e = Math.sqrt(d2) - road.W[i]; if (e < edge) { edge = e; idx = i; } } }
  return { edge, y: sw ? sy / sw : 0, i: idx };
}
export function ground(x, z) { // the finished ground
  const q = near(x, z), h = mountain(x, z); let y = h + fbm(x / 26, z / 26) * 7 * smooth(8, 40, q.edge) + fbm(x / 90, z / 90) * 16 * smooth(26, 90, q.edge); if (q.i < 0) return y;
  const up = h > q.y, t = up ? smooth(1.7, 7.5, q.edge) : smooth(1.6, 8.5, q.edge); if (up) y += 2.2 * smooth(2, 7, q.edge) * (1 - smooth(9, 24, q.edge)) + noise(x / 3, z / 3) * .7 * smooth(2.5, 5, q.edge); return lerp(q.y - .22, y, t);
}
// What the weather does along the way: 0 to 1
const cover = s => lerp(place.first, 1, smooth(...place.cover, s)); export const snowAt = s => place.rain ? 0 : cover(s), wetAt = s => place.rain ? cover(s) : 0, nightAt = s => smooth(...place.night, s);
export function setPlace(i) { // makes the mountain, the road, the ice (or mud) and the heaps of one location
  place = PLACES[i]; road = build(); ICE = []; for (let s = place.slick[0]; s < 2930; s += place.slick[1]) ICE.push(s + hash(s, i) * 30); ICE = ICE.map((s, i) => ({ s, len: 7 + hash(i, 3) * 6, lat: hash(i, 9) * 3 - 2, w: 2.2 + hash(i, 4) }));
  HEAPS = [[1140, -1], [1405, 1], [1580, -1], [1880, -1], [2060, 1], [2215, -1], [2385, 1], [2680, -1]].map(([s, side]) => ({ s, lat: side * (at(s).w - 1.1), r: 1.25 }));
}
setPlace(0);
export const START = 80, END = LENGTH + 1 - 34;
export function grip(s, lat) { let m = lerp(.95, place.low, cover(s)); for (const p of ICE) if (Math.abs(s - p.s) < p.len && Math.abs(lat - p.lat) < p.w) m = Math.min(m, place.rain ? .24 : .15); return m; }
