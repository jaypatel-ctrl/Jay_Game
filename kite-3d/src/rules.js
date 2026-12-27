// The rules, without any drawing, so they can be tested alone and used by online rooms later.
// Directions are degrees as seen from the first player's terrace: az right, el up. L is the length of the dor in metres.
export const MIN = 28, MAX = 2400, CUT = 10, STREAK = 15, CATCH = 5, LOST = -3, NEW_KITE = 5, FALL = 12, SAFE = 3;
const DEG = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (dt, tau) => 1 - Math.exp(-dt / tau);
export const gust = t => .62 + .2 * Math.sin(t * .31) + .12 * Math.sin(t * .83 + 1) + .06 * Math.sin(t * 2.1);
export const newInput = () => ({ pull: 0, slack: 0, tap: 0, aim: null });
export const newKite = home => ({ az: home, el: -4, L: 12, up: 0, nose: 0, va: 0, ve: 0, ten: .5, wind: .6, windX: .3, rate: 0, sinceTap: 9, tug: 0, drawn: 0, str: 1, safe: SAFE, pullRate: 0, sincePull: 9, slackAvg: 0, slackHeld: 0, slackJerk: 0, slackWas: 0, q: 0, act: '' });

export function fly(k, inp, home, dt, t, fighting) { // inp.pull: how much of the screen height was swiped down since the last step. inp.slack: 0 to 1
  k.wind = gust(t); k.windX = Math.sin(t * .09) * .8 + Math.sin(t * .37) * .2; k.drawn += inp.pull; const before = k.L, heavy = Math.pow(Math.max(1, k.L / 45), .28), empty = k.L <= MIN + .3;
  if (k.up < 1) { // the kite climbs by itself, faster when you pull
    k.up = Math.min(1, k.up + dt * (inp.pull > 0 ? .5 : .13)); const u = k.up * k.up * (3 - 2 * k.up); k.el = mix(-4, 28, u); k.az = home + Math.sin(t * 2.2) * 5 * (1 - u) + k.windX * 6 * u; k.L = mix(12, 46, u); k.nose = Math.cos(t * 2.2) * .45 * (1 - u); k.ten = .8; if (inp.pull > 0) k.tug = 1;
  } else {
    k.safe -= dt; if (inp.tap) { k.nose += inp.tap * 1.15; k.ve -= 9 / heavy; k.va += inp.tap * 6 / heavy; k.sinceTap = 0; } k.sinceTap += dt; // a tap: a dip and a turn
    if (inp.aim !== null) { const d = Math.atan2(Math.sin(inp.aim - k.nose), Math.cos(inp.aim - k.nose)); k.nose += clamp(d, -3 * dt, 3 * dt); k.sinceTap = 0; }
    if (inp.pull > 0) { const p = Math.min(inp.pull, .5), f = p * (fighting ? 34 : 78) / heavy; k.va += Math.sin(k.nose) * f; k.ve += Math.cos(k.nose) * f; k.L -= p * (7 + k.L * .085); k.ten = Math.min(1, k.ten + p * 6); k.tug = Math.min(1, k.tug + p * 5); }
    if (inp.slack > 0) k.L += inp.slack * (20 + k.L * .15) * (.7 + k.wind * .5) * dt;
    k.L = clamp(k.L, MIN, MAX); k.ten += ((inp.slack > 0 ? .06 : .32 + k.wind * .35) - k.ten) * Math.min(1, dt * (inp.slack > 0 ? 4 : 1.8));
    const rest = 21 + k.wind * 12 - inp.slack * 9 - Math.min(9, k.L / 260); k.ve += (rest - k.el) * .42 * dt; k.va += (home * .95 + k.windX * 13 - k.az) * .16 * dt + Math.sin(t * 1.3 + home) * 2.2 * k.wind * dt;
    const drag = Math.exp(-(fighting ? 2.6 : 1.7) * dt); k.va *= drag; k.ve *= drag; k.az += k.va * dt; k.el += k.ve * dt;
    if (k.az < -40 || k.az > 40) { k.az = clamp(k.az, -40, 40); k.va *= -.3; } if (k.el < 5 || k.el > 54) { k.el = clamp(k.el, 5, 54); k.ve *= -.2; }
    k.nose = Math.atan2(Math.sin(k.nose), Math.cos(k.nose)); if (k.sinceTap > 1.1) k.nose -= k.nose * Math.min(1, dt * 1.1); // with a steady dor the nose comes back up
  }
  k.rate = (k.L - before) / Math.max(dt, .001); k.tug = Math.max(0, k.tug - dt * 3.2); judgeHand(k, inp, dt, empty);
}

// How good the hand is right now, 0 to 1. Fast unbroken kheench: up to 1. Smooth long dheel: up to .85. Slow or broken kheench: little. Nothing: 0.
function judgeHand(k, inp, dt, empty) {
  const rate = empty ? 0 : inp.pull / Math.max(dt, .001); k.pullRate += (rate - k.pullRate) * ease(dt, .4); k.sincePull = rate > .1 ? 0 : k.sincePull + dt;
  const unbroken = k.sincePull < .34 ? 1 : Math.max(0, 1 - (k.sincePull - .34) * 4), pull = clamp(k.pullRate / .8, 0, 1) * unbroken; // lifting the finger for the next swipe does not break it
  k.slackAvg += (inp.slack - k.slackAvg) * ease(dt, .3); k.slackHeld = inp.slack > .1 ? k.slackHeld + dt : 0; k.slackJerk += (Math.abs(inp.slack - k.slackWas) / Math.max(dt, .001) - k.slackJerk) * ease(dt, .6); k.slackWas = inp.slack;
  const slack = k.L >= MAX ? 0 : .85 * clamp(k.slackAvg * 1.25, 0, 1) * clamp(k.slackHeld / 1.2, 0, 1) * clamp(1.3 - k.slackJerk * .35, 0, 1);
  k.q = Math.max(pull, slack); k.act = k.q < .12 ? (empty && inp.pull > 0 ? 'empty' : inp.slack > .1 ? 'slack' : 'still') : pull >= slack ? (pull > .62 ? 'pull' : 'weak') : slack > .5 ? 'long' : 'slack';
}
export const wear = (mine, theirs) => (3 + 24 * Math.max(0, theirs - .55 * mine) + 12 * (1 - mine)) / 100; // share of the dor's strength lost per second in a pech

function crossing(a, b, c, d) { const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!den) return null; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; return t > .02 && t < 1 && u > .02 && u < 1 ? { az: a[0] + (b[0] - a[0]) * t, el: a[1] + (b[1] - a[1]) * t, t, u } : null; }

// rivals: pullRate = screens per second, gap = seconds without pull between strokes, rest = seconds between attacks, grab = seconds to reach a falling kite
export const LEVELS = [{ pull: .42, gap: .5, rest: 15, grab: 7.5, react: 1.1 }, { pull: .62, gap: .3, rest: 10, grab: 5.5, react: .7 }, { pull: .85, gap: .16, rest: 6, grab: 4, react: .35 }];
export class Match {
  constructor({ names, kites, mins, level = 1, homes }) {
    this.left = mins * 60; this.level = LEVELS[level]; this.t = 0; this.fights = []; this.falling = []; this.events = []; this.over = false;
    this.players = names.map((name, i) => ({ i, name, kite: kites[i], home: homes[i].az, anchor: homes[i], input: newInput(), k: newKite(homes[i].az), wait: 0, score: 0, cuts: 0, caught: 0, lost: 0, streak: 0, ai: i ? { goal: 60 + Math.random() * 160, rest: 9 + i * 4 + Math.random() * 5, target: null, chase: 0, aim: 0, aimT: 0, stroke: 0, plan: 'pull', think: 0 } : null }));
  }
  get me() { return this.players[0]; }
  start(p) { return p.i === 0 ? [p.k.az * .86 + 8, 3 + (p.k.el - 8) * .62 - 7.5] : [p.anchor.az, p.anchor.el]; } // the lower end of a dor: your hand moves with you, rivals stand on their roofs
  fightOf(p) { return this.fights.find(f => f.a === p || f.b === p); }
  step(dt) {
    if (this.over) return; const t = this.t += dt; this.left -= dt;
    for (const p of this.players) {
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { p.wait = 0; p.k = newKite(p.home); this.events.push({ type: 'new', p }); } }
      else { if (p.ai) this.think(p, dt); fly(p.k, p.input, p.home, dt, t, !!this.fightOf(p)); }
      p.input.pull = 0; p.input.tap = 0; if (p.wait > 0) p.input.slack = p.ai ? 0 : p.input.slack;
    }
    this.pech(dt); this.fall(dt); if (this.left <= 0) { this.left = 0; this.over = true; this.events.push({ type: 'end', rank: this.rank() }); }
  }
  pech(dt) {
    this.near = null; const up = this.players.filter(p => !p.wait && p.k.up >= 1 && p.k.safe <= 0); // a new kite cannot be fought for its first seconds
    for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) {
      const a = up[i], b = up[j]; let f = this.fights.find(q => q.a === a && q.b === b); if (!f && (this.fightOf(a) || this.fightOf(b))) continue; // one pech at a time
      const at = crossing(this.start(a), [a.k.az, a.k.el], this.start(b), [b.k.az, b.k.el]), far = Math.log(b.k.L / a.k.L);
      if (at && !f && Math.abs(far) > .85) { if (a.i === 0) this.near = { p: b, need: far > 0 ? 'slack' : 'pull', at }; continue; } // the dor pass each other: one kite is much farther out
      if (at && !f) { f = { a, b, at, t: 0, apart: 0 }; this.fights.push(f); this.events.push({ type: 'pech', a, b }); }
      if (!f) continue; f.t += dt; if (at) { f.at = at; f.apart = 0; } else if ((f.apart += dt) > 1.8) { this.fights.splice(this.fights.indexOf(f), 1); this.events.push({ type: 'free', a, b }); for (const p of [a, b]) if (p.ai) { p.ai.target = null; p.ai.rest = this.level.rest * .5; } continue; }
      const qa = a.k.q, qb = b.k.q; a.k.str -= wear(qa, qb) * dt; b.k.str -= wear(qb, qa) * dt;
      if (a.k.str <= 0 || b.k.str <= 0) { this.fights.splice(this.fights.indexOf(f), 1); a.k.str <= b.k.str ? this.cut(b, a) : this.cut(a, b); }
    }
    this.fights = this.fights.filter(f => !f.a.wait && !f.b.wait);
  }
  cut(w, l) {
    w.score += CUT; w.cuts++; w.streak++; const bonus = w.streak % 3 === 0; if (bonus) w.score += STREAK; l.score += LOST; l.lost++; l.streak = 0; l.wait = NEW_KITE;
    const k = l.k; this.falling.push({ az: k.az, el: k.el, L: k.L, va: k.va * .3 + k.windX * 3, nose: k.nose, kite: l.kite, owner: l, age: 0, by: this.players.filter(p => p.ai && p !== l).map(p => [p, this.level.grab + Math.random() * 3.5]).sort((a, b) => a[1] - b[1]) });
    for (const p of [w, l]) if (p.ai) { p.ai.target = null; p.ai.rest = this.level.rest * (.7 + Math.random() * .6); } this.events.push({ type: 'cut', w, l, bonus });
  }
  fall(dt) {
    for (const f of [...this.falling]) {
      f.age += dt; f.az = clamp(f.az + (f.va + Math.sin(f.age * 1.5) * 4) * dt, -44, 44); f.el -= (f.el + 9) / Math.max(.8, FALL - f.age) * dt; f.L += (70 - f.L) * Math.min(1, dt * .25);
      const grab = f.by.find(([p, s]) => f.age > s && !this.fightOf(p)); if (grab) this.grab(grab[0], f); else if (f.age > FALL) this.falling.splice(this.falling.indexOf(f), 1);
    }
  }
  grab(p, f) { const i = this.falling.indexOf(f); if (i < 0 || f.owner === p) return false; this.falling.splice(i, 1); p.score += CATCH; p.caught++; this.events.push({ type: 'grab', p, f }); return true; }
  rank() { return [...this.players].sort((a, b) => b.score - a.score || b.cuts - a.cuts || a.lost - b.lost || a.i - b.i); }
  think(p, dt) { // a rival uses the same pull, dheel and turning as you
    const a = p.ai, k = p.k, I = p.input, L = this.level, f = this.fightOf(p); I.slack = 0; I.aim = null; if (k.up < 1) return;
    if (f) {
      const o = f.a === p ? f.b : f.a; if ((a.think -= dt) <= 0) { a.think = L.react; if (k.L < MIN + 6) a.plan = 'slack'; else if (a.plan === 'slack' ? k.L > 75 || o.k.q < .2 && k.L > 45 : true) a.plan = o.k.q > .25 && o.k.q < .5 && k.L < 60 ? 'slack' : 'pull'; }
      if (a.plan === 'slack') I.slack = L.pull > .5 ? .9 : .6; else if ((a.stroke += dt) < .55) I.pull = L.pull * (.55 + L.gap) / .55 * dt; else if (a.stroke > .55 + L.gap) a.stroke = 0; return;
    }
    if (!a.target && (a.rest -= dt) <= 0) { const free = this.players.filter(q => q !== p && !q.wait && q.k.up >= 1 && !this.fightOf(q)); if (free.length) { a.target = free[Math.random() * free.length | 0]; if (a.target.i && Math.random() < .35 && free.includes(this.me)) a.target = this.me; a.chase = 16; } else a.rest = 2; }
    let gx, gy, want = a.goal, push = .25;
    if (a.target) {
      const q = a.target; if ((a.chase -= dt) < 0 || q.wait) { a.target = null; a.rest = L.rest * .6; return; }
      const s = this.start(q), X = [mix(s[0], q.k.az, .72), mix(s[1], q.k.el, .72)], m = this.start(p), d = Math.hypot(X[0] - m[0], X[1] - m[1]) || 1; gx = X[0] + (X[0] - m[0]) / d * 9; gy = X[1] + (X[1] - m[1]) / d * 9; want = q.k.L * 1.1; push = .5;
    } else { if ((a.aimT -= dt) <= 0) { a.aimT = 4 + Math.random() * 5; a.gx = clamp(p.home + (Math.random() - .5) * 44, -36, 36); a.gy = 18 + Math.random() * 20; } gx = a.gx; gy = a.gy; }
    gx = clamp(gx, -39, 39); gy = clamp(gy, 7, 50); const dx = gx - k.az, dy = gy - k.el, d = Math.hypot(dx, dy); if (d > 2.5) { I.aim = Math.atan2(dx, dy); if (Math.abs(Math.atan2(Math.sin(I.aim - k.nose), Math.cos(I.aim - k.nose))) < .5) I.pull = push * Math.min(1, d / 10) * dt; }
    if (k.L < want * .85) I.slack = .8;
  }
}
