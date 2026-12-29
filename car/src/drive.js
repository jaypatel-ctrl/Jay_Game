// How the car moves: each axle can only push as hard as the road grips it. No drawing here.
import { road, at, locate, grip, clamp, lerp, smooth, HEAPS, SAFE, START, END } from './track.js';
const A = 1.3, B = 1.4, G = 9.81, TURN = 1.95;
export function newCar(s = START) { const p = at(s, -2); return { x: p.x, z: p.z, y: p.y, th: p.th, u: 0, v: 0, r: 0, s, lat: -2, gas: 0, brake: 0, steer: 0, delta: 0, slip: 0, spin: 0, lock: 0, mu: 1, ax: 0, ay: 0, health: 100, sliding: 0, calm: 0, saves: 0, hits: 0, falls: 0, fall: null, safe: s, off: 0, hurt: 0 }; }
export const TRAFFIC = [['car', 330], ['truck', 610], ['car', 800], ['truck', 1080], ['car', 1290], ['truck', 1560], ['car', 1780], ['truck', 2010], ['car', 2250], ['truck', 2520], ['car', 2740]];
export function newTraffic(from = 0) { return [...TRAFFIC.map(([type, s]) => ({ type, s: s + 60, s0: s, lat: 2.05, v: 0, on: false, gone: s < from + 25, honk: 0, len: type === 'truck' ? 3.5 : 2.1, wid: type === 'truck' ? 1.2 : .88 })), ...[[1700, 1], [2170, 1], [2560, 1]].filter(p => p[0] > from + 25).map(([s]) => ({ type: 'truck', s, lat: at(s).w + .1, parked: true, on: true, v: 0, len: 3.5, wid: 1.2 }))]; }
const tyre = (a, stiff) => Math.sin(1.45 * Math.atan(stiff * a));

export function step(c, input, dt, help, events = []) { // input: gas and brake 0/1, steer -1 to 1; help: 0 real, 1 easy
  if (c.fall) { const f = c.fall; f.vy -= G * dt; c.x += f.vx * dt; c.z += f.vz * dt; c.y += f.vy * dt; f.roll += f.w * dt; f.t += dt; return; }
  c.gas += clamp((input.gas ? 1 : 0) - c.gas, -5 * dt, 1.5 * dt); c.brake += clamp((input.brake ? 1 : 0) - c.brake, -7 * dt, 1.15 * dt); c.steer += (input.steer - c.steer) * (1 - Math.exp(-dt * 11));
  const n = Math.max(1, Math.ceil(dt / .005)), h = dt / n; for (let i = 0; i < n; i++) sub(c, h, help, input); const p = locate(c.x, c.z, c.s); c.s = p.s; c.lat = p.lat; edges(c, dt, events); for (const q of SAFE) if (c.s > q + 5 && q > c.safe) { c.safe = q; events.push(['safe', q]); }
  const speed = Math.hypot(c.u, c.v); if (c.slip > .15 && speed > 3.5) { c.sliding += dt; c.calm = 0; } else if (c.sliding) { c.calm += dt; if (c.calm > .45) { if (c.sliding > .35 && !c.hurt) { c.saves++; events.push(['save']); } c.sliding = 0; c.hurt = 0; } }
}
function sub(c, h, help, input) {
  const mu = c.mu = grip(c.s, c.lat) * (c.off ? .75 : 1), p = Math.max(.01, Math.hypot(c.u, c.v)), beta = c.u > 1 ? Math.atan2(c.v, c.u) : 0; c.slip = c.u > 1 ? Math.abs(beta) : p > 2.5 ? 1 : 0;
  // steering: less lock at speed; the wheels are free to point the way the car is sliding
  const most = lerp(.56, .1, smooth(2, 27, Math.abs(c.u))); c.delta = clamp(c.steer * most + clamp(beta, -.5, .5) * (.25 + .5 * help) * smooth(3, 7, c.u), -.62, .62);
  let push = 0, br = 0; br = c.brake; const gas = c.gas * (input.brake ? 0 : 1); if (gas) { if (input.back) { if (c.u > .5) br = Math.max(br, .5); else push = -gas * 3 * smooth(-5.5, -3, c.u); } else if (c.u < -.5) br = Math.max(br, .6); else push = gas * Math.min(4.3, 62 / Math.max(5, c.u)); }
  const Nf = G * B / (A + B) - c.ax * .25, Nr = G * A / (A + B) + c.ax * .25, dir = Math.sign(c.u) || 0; const axle = (N, drive, stop, alpha) => {
    const max = mu * N; let fx = drive - stop * dir * Math.min(1, Math.abs(c.u) * 2), side = 1, over = 0; const lim = max * .92; if (help && drive && Math.abs(fx) > lim * .8) fx = lerp(fx, Math.sign(fx) * lim * .8, .85 * help); if (help && stop && Math.abs(fx) > lim * .8) fx = lerp(fx, Math.sign(fx) * lim * .8, .5 * help);
    if (Math.abs(fx) > lim) { over = clamp(Math.abs(fx) / lim - 1, 0, 1); fx = Math.sign(fx) * max * .84; side = lerp(.6, .28, over); } else side = Math.sqrt(1 - (fx / max) ** 2); return { fx, fy: -max * side * tyre(alpha, lerp(6, 10, smooth(.3, .9, mu))), over };
  };
  const au = Math.max(Math.abs(c.u), 1.2), af = Math.atan2(c.v + A * c.r, au) - c.delta * (c.u < 0 ? -1 : 1), ar = Math.atan2(c.v - B * c.r, au), f = axle(Nf, push * .32, br * 9.6 * .52, af), r = axle(Nr, push * .68, br * 9.6 * .48, ar); c.lock = br > .1 ? Math.max(f.over, r.over) : 0; c.spin = push ? r.over : 0;
  const road_ = at(c.s), turn = road_.th - c.th, down = -G * .6 * road_.g, cd = Math.cos(c.delta), sd = Math.sin(c.delta); let ax = f.fx * cd - f.fy * sd + r.fx + down * Math.cos(turn) - c.u * .035 - Math.sign(c.u) * Math.min(.18, Math.abs(c.u)) - (c.off ? c.u * .25 : 0), ay = f.fy * cd + f.fx * sd + r.fy + down * Math.sin(turn);
  if (p < .35 && !push) { c.u *= .8; c.v *= .8; c.r *= .8; ax = ay = 0; if (p < .1) return; }
  c.u += (ax + c.v * c.r) * h; c.v += (ay - c.u * c.r) * h; c.r += ((A * (f.fy * cd + f.fx * sd) - B * r.fy) / TURN - c.r * (.25 + .7 * help)) * h; c.ax = lerp(c.ax, ax, .05); c.ay = lerp(c.ay, ay, .05);
  const slow = (1 - smooth(1.5, 4.5, p)) * Math.min(1, 12 * h), kr = c.u * Math.tan(c.delta) / (A + B); c.r = lerp(c.r, kr, slow); c.v = lerp(c.v, kr * B, slow);
  c.th += c.r * h; const q = Math.cos(c.th), w = Math.sin(c.th); c.x += (c.u * q - c.v * w) * h; c.z += (c.u * w + c.v * q) * h;
}
function toRoad(c) { const p = at(c.s), q = Math.cos(c.th - p.th), w = Math.sin(c.th - p.th); return { p, along: c.u * q - c.v * w, side: c.u * w + c.v * q, half: .9 * Math.abs(q) + 2.1 * Math.abs(w), long: 2.1 * Math.abs(q) + .9 * Math.abs(w), rel: c.th - p.th }; }
function setRoad(c, along, side, rel) { const q = Math.cos(rel), w = Math.sin(rel); c.u = along * q + side * w; c.v = -along * w + side * q; }
function shift(c, ds, dl) { const th = at(c.s).th; c.x += Math.cos(th) * ds - Math.sin(th) * dl; c.z += Math.sin(th) * ds + Math.cos(th) * dl; c.s += ds; c.lat += dl; }
export function damage(c, hit, events, what) { if (hit < 1.3) return; const d = Math.min(45, (hit - 1) * 3.6); c.health = Math.max(0, c.health - d); c.hits++; c.hurt = 1; events.push(['hit', hit, what]); }
function edges(c, dt, events) { // the hillside, the painted stones, and the gaps between them
  const i = clamp(Math.round(c.s), 0, road.n - 1), side = c.lat < 0 ? -1 : 1, t = toRoad(c), out = Math.abs(c.lat) - t.p.w, drop = road.drop[side][i] > 1.2, wall = road.wall[side][i]; c.off = out > -.2 && !wall ? 1 : 0;
  const stop = wall ? out + t.half - .45 : drop ? -1 : out + t.half - 1.7; if (stop > 0) { const into = t.side * side; shift(c, 0, -side * stop); if (into > 0) { if (into > 1.3) damage(c, into * (wall ? 1 : .75), events, wall ? 'wall' : 'bank'); setRoad(c, t.along * (into > 1.3 ? .82 : 1 - dt * .8), -side * into * .22, t.rel); c.r *= .5; c.r -= side * Math.sign(t.along) * Math.min(.5, into * .1) * Math.sign(Math.cos(t.rel)); } }
  if (drop && !wall && out > 1.9) { const p = t.p; c.falls++; c.fall = { t: 0, vx: Math.cos(p.th) * t.along - Math.sin(p.th) * (t.side + side * 1.2), vz: Math.sin(p.th) * t.along + Math.cos(p.th) * (t.side + side * 1.2), vy: .4, roll: 0, w: side * 1.7 }; events.push(['fall']); return; }
  if (c.s < 8) { shift(c, 8 - c.s, 0); c.u = Math.max(0, c.u); } c.y = t.p.y;
  for (const b of HEAPS) { const ds = c.s - b.s, dl = c.lat - b.lat; if (Math.abs(ds) < b.r + t.long && Math.abs(dl) < b.r * .8 + t.half - .2) { const sp = Math.hypot(c.u, c.v); if (sp > 4 && !b.hit) { damage(c, sp * .32, events, 'snow'); b.hit = 1; } c.u *= 1 - Math.min(1, 2.6 * dt); c.v *= 1 - Math.min(1, 2.6 * dt); } else b.hit = 0; }
}
export function traffic(list, c, dt, events) {
  for (const t of list) { if (t.gone) continue; if (!t.on && t.s - c.s < 150) t.on = true; if (!t.on) continue; const ds = t.s - c.s;
    if (!t.parked) { const blocked = ds > 0 && ds < 16 && Math.abs(c.lat - t.lat) < 2.3, want = blocked ? 0 : 7.2 / (1 + 14 * Math.abs(at(t.s).k)); t.v += clamp(want - t.v, -4.5 * dt, 2 * dt); t.s -= t.v * dt; t.lat = at(t.s).w * .5 + .05; if (!t.honk && ds < 45 && ds > 0) { t.honk = 1; events.push(['honk', t.type]); } if (ds < -70 || t.s < 20) t.gone = true; }
    if (c.fall) continue; const q = toRoad(c), d = t.s - c.s, l = t.lat - c.lat, px = t.len + q.long - Math.abs(d), pl = t.wid + q.half - Math.abs(l); if (px <= 0 || pl <= 0) continue;
    if (pl < px) { const sd = Math.sign(l) || 1, into = q.side * sd; shift(c, 0, -sd * pl); if (into > 0) { damage(c, into + 1, events, 'car'); setRoad(c, q.along * .85, -into * .3 * sd, q.rel); } else if (!t.rub) damage(c, 1.8, events, 'car'); t.rub = 1; }
    else { const sd = Math.sign(d) || 1, into = (q.along + t.v) * sd; shift(c, -sd * px, 0); if (into > 0) { damage(c, into * .8, events, 'car'); setRoad(c, -into * .25 * sd, q.side, q.rel); c.r += (l > 0 ? -1 : 1) * Math.min(1, into * .1); t.v = 0; } }
  }
}
export function rescue(c) { const p = at(c.safe, -2); Object.assign(c, { x: p.x, z: p.z, y: p.y, th: p.th, u: 0, v: 0, r: 0, s: c.safe, lat: -2, fall: null, gas: 0, brake: 0, steer: 0, sliding: 0, slip: 0, off: 0, ax: 0, ay: 0, hurt: 0 }); }
export function autopilot(c, cars, fast = 1) { // a careful driver, used by the tests and the moving picture behind the menu
  const ahead = 5 + Math.abs(c.u) * .75, p = at(c.s + ahead, -at(c.s + ahead).w * .48), a = Math.atan2(p.z - c.z, p.x - c.x) - c.th, e = Math.atan2(Math.sin(a), Math.cos(a)); let k = 0; for (let i = 0; i < 42; i += 3) k = Math.max(k, Math.abs(at(c.s + i).k)); const want = Math.min(15, Math.sqrt(.5 * grip(c.s, 99) * G / Math.max(k, .004))) * fast; const most = lerp(.56, .1, smooth(2, 27, Math.abs(c.u)));
  return { steer: clamp(Math.atan(2 * 2.7 * Math.sin(e) / ahead) * 1.1 / most, -1, 1), gas: c.u < want - .3 && c.gas < (grip(c.s, 99) < .6 && fast <= 1 ? .5 : 1), brake: c.u > want + 1.2 && c.brake < (fast <= 1 ? .3 : 1) };
}
export { END };
