// The rules, without any drawing, so they can be tested alone and used by online rooms later.
// Directions are degrees as seen from the first player's terrace: az right, el up. L is the length of the dor in metres.
export const MIN = 28, MAX = 2400, CUT = 1, STREAK = 0, CATCH = 0, LOST = 0, /* the score is simply the number of kites cut (Jay, 29 December) */ NEW_KITE = 5, FALL = 12, BACK = 45, SAFE = .4, SIDE = 58, LEAN = 1.35;
export const look = el => clamp(el - 22, -17, 30); // how high the player looks: the kite stays in the upper part of the picture and the city sinks below as it climbs
const DEG = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (dt, tau) => 1 - Math.exp(-dt / tau);
export const puff = t => Math.pow(Math.max(0, Math.sin(t * .61 + 2 * Math.sin(t * .23))), 7); // a short strong push of wind, every six seconds or so
export const gust = t => .55 + .35 * puff(t) + .2 * Math.sin(t * .31) + .12 * Math.sin(t * .83 + 1) + .06 * Math.sin(t * 2.1);
export const newInput = () => ({ pull: 0, slack: 0, tap: 0, lean: 0, wind: false, aim: null });
export const newKite = (home, circles = false) => ({ circles, az: home, el: -4, L: 12, up: 0, nose: 0, va: 0, ve: 0, ten: .5, wind: .6, windX: .3, rate: 0, sinceTap: 9, tug: 0, drawn: 0, run: 0, puff: 0, loose: 0, want: 0, turn: 1, held: 9, free: 9, nosed: false, spun: 0, trick: 0, strain: 0, above: 0, qPull: 0, qSlack: 0, str: 1, safe: SAFE, pullRate: 0, sincePull: 9, slackAvg: 0, slackHeld: 0, slackJerk: 0, slackWas: 0, q: 0, act: '' });

// How a kite answers the hand. power: push of a pull. glide: how soon it loses speed. weight: how much a long dor slows it. lag: seconds before a pull arrives. swing: how far it swings by itself.
const RIVAL = { power: 1, glide: 1.35, weight: .28, lag: .05, swing: 1 }, HAND = { power: 1.7, glide: 1, weight: .12, lag: .03, swing: .8 };
export const GIVE = 5;
export const HOLD = 1; // seconds that two dor stay caught in each other after the kites have flown past
export const REST = 1.6; // seconds without a pull before the kite slowly stands up again
export const SPIN = 2.1, STRONG = .72, WEAK = .42; // SPIN: on a loose dor the player's kite turns this many radians per second, a round in three seconds, slow enough to choose the moment. STRONG: wind in which hard pulling tears a kite. WEAK: wind in which it sinks unless you give it small tugs, thumka
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function fly(k, inp, home, dt, t, fighting) { // inp.pull: how much of the screen height was swiped down since the last step. inp.slack: 0 to 1
  k.wind = gust(t); k.windX = Math.sin(t * .09) * .8 + Math.sin(t * .37) * .2; k.drawn += inp.pull; const before = k.L, F = k.circles ? HAND : RIVAL, heavy = Math.pow(Math.max(1, k.L / 45), F.weight), empty = k.L <= MIN + .3;
  if (k.up < 1) { // the kite climbs by itself, faster when you pull
    k.up = Math.min(1, k.up + dt * (inp.pull > 0 ? .5 : .13)); const u = k.up * k.up * (3 - 2 * k.up); k.el = mix(-4, 19, u); k.az = home + Math.sin(t * 2.2) * 5 * (1 - u) + k.windX * 6 * u; k.L = k.circles ? mix(12, 46, u) : mix(95, 130, u); k.nose = Math.cos(t * 2.2) * .45 * (1 - u); k.ten = .8; if (inp.pull > 0) k.tug = 1;
  } else {
    // A straight pull always sets the kite upright and it climbs. A slanting pull leans it to that side and it darts there. It never turns upside down in the player's hand.
    k.safe -= dt; k.puff = puff(t); if (inp.tap) { k.nose = clamp(k.nose + inp.tap * 1.15, -LEAN, LEAN); k.ve -= 7 / heavy; k.va += inp.tap * 7 / heavy; k.sinceTap = 0; } k.sinceTap += dt; // a tap: a dip and a turn
    const lull = clamp((WEAK - k.wind) / .14, 0, 1); if (lull && inp.pull > 0 && k.sincePull > .08) k.ve += 2.5 * lull * Math.max(0, Math.cos(k.nose)) * (k.el < 30 ? 1 : .2); // each fresh tug lifts it in a weak wind
    const loose = k.circles && inp.slack > .1; k.trick = Math.max(0, k.trick - dt); k.free = loose ? 0 : k.free + dt;
    if (loose) { // on a loose dor it circles, once to the right, the next time to the left
      if (k.held) { k.held = 0; k.spun = 0; k.turn = -k.turn; } k.spun += SPIN * clamp(k.loose * 1.6, 0, 1) * dt; k.nose = wrap(k.nose + k.turn * SPIN * clamp(k.loose * 1.6, 0, 1) * dt); k.va += Math.sin(k.nose) * 12 * dt; k.ve += Math.cos(k.nose) * 9 * dt;
    } else if (inp.pull > 0) { if (!k.held) { k.va *= .3; k.ve *= .3; if (k.spun > 4) k.trick = 2.5; } k.held += dt; } // the pull catches it: it goes where its nose points, for as long as you pull
    k.nosed = loose || k.nosed && (k.free < REST || k.sincePull < REST); const calm = k.circles && !loose && !inp.wind && (inp.pull > 0 || k.sincePull < .3) ? .25 : 1; // nosed: the nose decides, not the slant of the finger. calm: on a tight dor the wind carries it off course less
    if (inp.pull > 0) k.want = k.nosed ? 0 : clamp(inp.lean, -LEAN, LEAN);
    if (inp.aim !== null) { const d = Math.atan2(Math.sin(inp.aim - k.nose), Math.cos(inp.aim - k.nose)); k.nose += clamp(d, -3 * dt, 3 * dt); k.sinceTap = 0; }
    k.run += Math.min(inp.pull, .5); const p = k.run * (1 - Math.exp(-dt / (F.lag + .001 + k.L / 6000))); k.run -= p; // the pull runs up the dor and reaches a far kite a little later
    if (p > 0) { const f = p * (fighting ? Math.min(75, 58 * F.power) : 92 * F.power) / heavy * (.8 + k.wind * .4); const way = k.circles ? k.nose : clamp(k.nose, -LEAN, LEAN); k.va += Math.sin(way) * f; k.ve += Math.cos(way) * f * (k.el > 30 && Math.cos(way) > 0 ? Math.max(0, (46 - k.el) / 16) : 1); /* high above you there is no more to climb */ k.L -= p * (8 + k.L * .16); k.ten = Math.min(1, k.ten + p * 6); k.tug = Math.min(1, k.tug + p * 5); }
    if (inp.slack > 0) k.L += inp.slack * (32 + k.L * .32) * (.7 + k.wind * .5) * dt;
    if (inp.wind) { k.L -= (12 + k.L * .3) * dt; k.ten = Math.min(1, k.ten + dt * 2); } // winding the dor back on the firki
    k.L = clamp(k.L, MIN, MAX); k.ten += ((inp.slack > 0 ? .06 : .32 + k.wind * .35 + k.puff * .2) - k.ten) * Math.min(1, dt * (inp.slack > 0 ? 4 : 1.8)); k.loose += (1 - k.ten - k.loose) * Math.min(1, dt * 3);
    if (k.puff > .3 && inp.slack < .1) k.tug = Math.max(k.tug, k.puff * .55);
    const rest = inp.wind ? mix(1, 14, clamp((k.L - MIN) / 90, 0, 1)) : loose && k.el > 12 && !lull ? k.el - 1 : 13 + k.wind * 10 - inp.slack * 6 - Math.min(9, k.L / 260) - lull * 9, quiet = inp.aim === null ? .6 : 1; k.ve += (rest - k.el) * (inp.wind ? 2.2 : rest < k.el && k.ten > .3 && !lull ? .15 : .3) * quiet * calm * dt + k.puff * k.ten * 9 * calm * dt; k.va += (home * .95 + k.windX * 13 - k.az) * .09 * quiet * calm * dt + (Math.sin(t * 1.3 + home) * 2.6 * F.swing * k.wind + k.windX * k.puff * 16) * calm * dt;
    const drag = Math.exp(-(fighting ? Math.max(1.4, F.glide * 1.6) : F.glide) * dt); k.va *= drag; k.ve *= drag; const speed = Math.hypot(k.va, k.ve); if (k.circles && speed > 34) { k.va *= 34 / speed; k.ve *= 34 / speed; } /* so that crossing the sky takes a couple of seconds */ k.az += k.va * dt; k.el += k.ve * dt;
    if (!loose && !k.nosed) k.nose += (Math.sin(t * 1.9 + home) * .95 + clamp(k.va * .03, -.5, .5) - k.nose * 1.1) * Math.max(0, k.loose - .45) * 1.9 * dt; // swaying on a loose dor
    if (k.az < -SIDE || k.az > SIDE) { k.az = clamp(k.az, -SIDE, SIDE); k.va *= -.3; } if (k.el < 1 || k.el > 50) { k.el = clamp(k.el, 1, 50); k.ve *= -.2; } if (!k.circles) { if (k.el < 7 && Math.cos(k.nose) < .6) k.nose -= Math.sign(k.nose) * 3.2 * dt; } // near the roofs it turns up again
    else if (!loose) { // so does yours: flying down it levels out above the roofs, and at the side of the sky it turns up
      if (k.el < 8 && Math.cos(k.nose) < .1) { k.nose -= Math.sign(k.nose || 1) * 5 * dt; if (k.ve < 0) k.ve *= Math.exp(-7 * dt); } if (Math.abs(k.az) > SIDE - 8 && Math.sign(k.nose) === Math.sign(k.az)) k.nose -= Math.sign(k.nose) * Math.min(Math.abs(k.nose), 3 * dt);
    }
    if (!k.circles) k.nose = clamp(k.nose, -1.2, 1.2); // the others' kites always stand upright
    k.nose = Math.atan2(Math.sin(k.nose), Math.cos(k.nose)); if (inp.aim === null) {
      const pulled = inp.pull > 0 || k.sincePull < .35; if (!pulled) k.want = 0; // the finger is up for the next swipe: keep the lean until then
if (loose || k.nosed && !pulled) {} // for a moment the nose stays where it was, so there is time to pull again
      else if (pulled && k.circles && !k.want) { if (Math.abs(k.nose) < .35) k.nose -= clamp(k.nose, -3 * dt, 3 * dt); } // a kite that stands nearly upright goes straight up
      else if (pulled && (k.sinceTap > .7 || k.want)) k.nose += clamp(k.want - k.nose, -6 * dt, 6 * dt);
      else if (k.sinceTap > .7) { k.held = 9; k.nose -= k.nose * Math.min(1, dt * (k.ten > .3 ? 1.6 : .25)); }
    }
  }
  k.rate = (k.L - before) / Math.max(dt, .001); k.tug = Math.max(0, k.tug - dt * 3.2); judgeHand(k, inp, dt, empty);
}

// How good the hand is right now, 0 to 1. Fast unbroken kheench: up to 1. Smooth long dheel: up to .85. Slow or broken kheench: little. Nothing: 0.
function judgeHand(k, inp, dt, empty) {
  const rate = empty ? 0 : inp.pull / Math.max(dt, .001); k.pullRate += (rate - k.pullRate) * ease(dt, .3); k.sincePull = rate > .1 ? 0 : k.sincePull + dt;
  const unbroken = k.sincePull < .5 ? 1 : Math.max(0, 1 - (k.sincePull - .5) * 4), pull = clamp(k.pullRate / .62, 0, 1) * unbroken; // lifting the finger for the next swipe does not break it
  k.slackAvg += (inp.slack - k.slackAvg) * ease(dt, .3); k.slackHeld = inp.slack > .1 ? k.slackHeld + dt : 0; k.slackJerk += (Math.abs(inp.slack - k.slackWas) / Math.max(dt, .001) - k.slackJerk) * ease(dt, .6); k.slackWas = inp.slack;
  const slack = k.L >= MAX ? 0 : .85 * clamp(k.slackAvg * 1.25, 0, 1) * clamp(k.slackHeld / 1.2, 0, 1) * clamp(1.3 - k.slackJerk * .35, 0, 1);
  k.qPull = pull; k.qSlack = slack; k.q = Math.max(pull, slack); k.act = k.q < .12 ? (empty && inp.pull > 0 ? 'empty' : inp.slack > .1 ? 'slack' : 'still') : pull >= slack ? (pull > .62 ? 'pull' : 'weak') : slack > .5 ? 'long' : 'slack';
}
// Which of the two hands cuts, by where your kite is. Above the other: fast kheench. Below it: fast dheel, and the stronger the wind, the better. The wrong one does half as much.
export const windy = k => clamp((k.wind - .35) / .35, 0, 1);
export function handOf(k, above) { return Math.min(1, 1.9 * (above || k.trick ? Math.max(k.qPull * 1.1, k.qSlack * .5) : Math.max(k.qPull * .5, k.qSlack * (.85 + .4 * windy(k))))); } // even a small pull at the right moment cuts
const isAbove = (was, gap) => gap > 1 ? 1 : gap < -1 ? -1 : was || (gap >= 0 ? 1 : -1); // it does not flicker when both are equally high
export const wear = (mine, theirs) => (4 + 190 * Math.max(0, theirs - .6 * mine) + 12 * (1 - mine)) / 100; // share of the dor's strength lost per second in a pech

function crossing(a, b, c, d, end = .02) { const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!den) return null; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; return t >= end && t < 1 && u >= end && u < 1 ? { az: a[0] + (b[0] - a[0]) * t, el: a[1] + (b[1] - a[1]) * t, d: a[2] + (b[2] - a[2]) * t, e: c[2] + (d[2] - c[2]) * u, t, u } : null; } // d, e: how many metres away each dor is there

// Two dor that cross in the picture touch only when the two kites are about equally far out. A kite at 400 m does not cut one at 150 m, nor the other way round.
// Returns 0 when they touch, else the metres of dor to let out (more than 0) or to pull in (less than 0). Points without a distance always touch.
export const NEARER = .78, FARTHER = 1.3, PAUSE = 1.2, TIGHT = .5, SEEN = 11; // PAUSE: seconds after a cut before the next dor can be caught. TIGHT: seconds in which the two dor form an X and draw tight before they begin to wear. SEEN: an X lower than this many degrees under the middle of the picture is hidden behind your hands and does not count
export const reach = (L, K) => !(L >= 0 && K >= 0) ? 0 : L < K * NEARER ? K * NEARER - L : L > K * FARTHER ? K * FARTHER - L : 0;
export const short = (c, mine, theirs) => reach(mine[mine.length - 1][2], theirs[theirs.length - 1][2]);
const touching = (one, two) => { const c = crossings(one, two); return c && !short(c, one, two) ? c : null; };
const point = (l, u) => { const x = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return [mix(l[i][0], l[i + 1][0], x - i), mix(l[i][1], l[i + 1][1], x - i)]; };
function crossings(one, two) { for (let i = one.length - 1; i > 0; i--) for (let j = 1; j < two.length; j++) { const c = crossing(one[i - 1], one[i], two[j - 1], two[j], 0); if (c) return c; } return null; } // two bent dor

// On which side of the other dor yours hangs, seen at the middle of the height they share. When the side changes between two pictures, the kite has flown through, also when the two hang side by side and never form a cross.
function sideOf(one, two) {
  const top = l => Math.max(...l.map(p => p[1])), low = l => Math.min(...l.map(p => p[1])), hi = Math.min(top(one), top(two)), lo = Math.max(low(one), low(two)); if (hi - lo < 1) return null; const el = (hi + lo) / 2;
  const at = l => { for (let i = 1; i < l.length; i++) { const [x, y] = l[i - 1], [z, w] = l[i]; if ((y - el) * (w - el) <= 0 && y !== w) { const v = (el - y) / (w - y); return [x + (z - x) * v, l[i - 1][2] + (l[i][2] - l[i - 1][2]) * v]; } } return null; }, a = at(one), b = at(two); return a === null || b === null ? null : { side: Math.sign(a[0] - b[0]), az: a[0], el, d: a[1], e: b[1] };
}
// other: about how many seconds a rival needs to cut a kite of the other terraces
// rivals: pullRate = screens per second, gap = seconds without pull between strokes, rest = seconds between attacks, grab = seconds to reach a falling kite
export const LEVELS = [{ pull: .2, gap: .7, rest: 11, grab: 8, react: 2, other: 34 }, { pull: .36, gap: .4, rest: 8, grab: 6, react: 1.2, other: 22 }, { pull: .62, gap: .2, rest: 5, grab: 4, react: .5, other: 13 }];
export class Match {
  // extras: the kites of the other terraces, { a: [az, el] of the hand, k: [az, el] of the kite, L, kite }. Anyone can cut them.
  // Alone: names, kites, homes. In a room: people = [{ id, i, name, kite, kind, home }]. i: the seat as this phone sees it, 0 is always the player of this phone.
  // id: the same on every phone. kind: 'me', 'ai' or 'remote' (flown by another phone). guest: another phone, the host, judges the pech and counts the points.
  constructor({ names = [], kites, mins, level = 1, homes, extras = [], people, guest = false }) {
    this.extras = extras; for (const x of extras) Object.assign(x, { hp: 1, out: 0 }); this.rub = null; this.rubs = []; this.miss = null; this.freeAt = 0; this.quiet = 0; this.line = null; // line: the first player's dor exactly as it is drawn
    this.left = mins * 60; this.level = LEVELS[level]; this.t = 0; this.fights = []; this.falling = []; this.events = []; this.over = false; this.homes = homes; this.guest = guest; this.stale = false; this.fid = 1;
    this.players = (people || names.map((name, i) => ({ id: i, i, name, kite: kites[i], kind: i ? 'ai' : 'me' }))).map(p => this.person(p)).sort((a, b) => a.i - b.i);
  }
  person({ id, i, name, kite, kind, home = this.homes[i].az }) {
    return { i, id, name, kite, home, anchor: this.homes[i], input: newInput(), k: newKite(home, kind !== 'ai'), wait: 0, score: 0, cuts: 0, caught: 0, lost: 0, streak: 0, life: 0, remote: kind === 'remote', to: null, fresh: true, still: 0, away: false, air: 0, odd: 0, touch: [], snipT: -9, side: 0, met: -9, metAt: null,
      ai: kind === 'ai' ? { goal: 130 + Math.random() * 260, rest: 9 + i * 4 + Math.random() * 5, target: null, chase: 0, aim: 0, aimT: 0, stroke: 0, plan: 'pull', think: 0 } : null };
  }
  add(p) { this.remove(p.id); const q = this.person(p); this.players.push(q); this.players.sort((a, b) => a.i - b.i); return q; }
  remove(id) { const p = this.byId(id); if (!p) return; this.players = this.players.filter(q => q !== p); this.fights = this.fights.filter(f => f.a !== p && f.b !== p); for (const q of this.players) if (q.ai?.target === p) q.ai.target = null; }
  byId(id) { return this.players.find(p => p.id === id); }
  get me() { return this.players[0]; }
  passes(q, line, held) { // does the player's own dor cross this one now, or has it just gone through it?
    const mine = this.dorOf(this.me), s = sideOf(mine, line), was = q.side; q.side = s ? s.side || was : 0; const at = crossings(mine, line) || (was && s && s.side && s.side !== was ? s : null); if (!at || held) return at; if (at.el < look(this.me.k.el) - SEEN) return null; // once caught they stay caught, also when the pulls draw your kite nearer
    const m = short(at, mine, line); if (!m) return at; if (!this.miss || this.miss.t < this.t || Math.abs(m) < Math.abs(this.miss.m)) this.miss = { t: this.t, m, at }; return null; // one passes far in front of the other: the screen tells how far
  }
  touch(q, line, c, b) { return c ? this.hold(c, line, b) : this.passes(q, line, false); } // c: the pech, when the two are caught already
  near(p, at) { let best = 1e9, q = at; for (const [az, el] of this.dorOf(p)) { const d = Math.hypot(az - at.az, el - at.el); if (d < best) { best = d; q = { az, el }; } } return this.dorOf(p).length > 2 ? q : at; }
  dorOf(p) { return p.i === 0 && this.line || p.i && p.line || [this.start(p), [p.k.az, p.k.el, p.k.L]]; } // as a line of [az, el] points
  hand(p) { return p.ai ? this.start(p) : [p.k.az, look(p.k.el) - 21]; } // where a person sees the lower end of their own dor
  start(p) { return p.i === 0 ? [p.k.az, look(p.k.el) - 21, 0] : [p.anchor.az, p.anchor.el, p.anchor.d ?? 80]; } // the lower end of a dor: your hand moves with you, rivals stand on their roofs
  taken(p) { return !!this.fightOf(p) || p === this.me && (this.rubs.length > 0 || this.t < this.freeAt); }
  fightOf(p) { return this.fights.find(f => f.a === p || f.b === p); }
  step(dt) {
    if (this.over) return; const t = this.t += dt; if (!this.stale) this.left -= dt;
    for (const p of this.players) {
      if (p.remote) { if (!this.guest && p.wait > 0) p.wait = Math.max(0, p.wait - dt); if (!p.wait) this.follow(p, dt, t); continue; }
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { p.wait = 0; p.k = newKite(p.home, !p.ai); this.events.push({ type: 'new', p }); } }
      else { if (p.ai) this.think(p, dt); fly(p.k, p.input, p.home, dt, t, p !== this.me && !!this.fightOf(p)); /* your own kite answers in a pech just as it does outside one */ }
      p.input.pull = 0; p.input.tap = 0; if (p.wait > 0) p.input.slack = p.ai ? 0 : p.input.slack;
    }
    for (const q of this.players) if (q.i) { const at = q.wait || q.away || q.k.up < 1 || this.me.wait || this.me.k.up < 1 ? (q.side = 0, null) : this.touch(q, this.dorOf(q), this.fights.find(f => f.a === this.me && f.b === q), q); if (at) { q.met = t; q.metAt = at; } }
    if (this.guest) this.mirror(); else this.pech(dt); this.others(dt); this.drag(dt); this.care(this.me, dt); this.fall(dt); if (this.left <= 0) { this.left = 0; if (this.guest) return; this.over = true; this.events.push({ type: 'end', rank: this.rank() }); }
  }
  // ---- rooms ----
  // Every phone flies its own kite, so a pull has no delay. to: the last news of a kite that another phone flies; here it glides there.
  follow(p, dt, t) {
    const k = p.k, to = p.to; k.wind = gust(t); k.windX = Math.sin(t * .09) * .8 + Math.sin(t * .37) * .2; p.still += dt; p.away = p.still > 4; if (!to) return; const e = p.fresh ? 1 : 1 - Math.exp(-dt * 13); p.fresh = false; p.air += dt;
    k.az += (to.az - k.az) * e; k.el += (to.el - k.el) * e; k.L += (to.L - k.L) * e; k.nose = wrap(k.nose + wrap(to.nose - k.nose) * e); k.ten += (to.ten - k.ten) * e; k.va = to.va; k.up = to.up; k.qPull = to.qPull; k.qSlack = to.qSlack; k.q = Math.max(k.qPull, k.qSlack); k.trick = to.trick ? .2 : 0; k.safe = to.safe && p.air < 45 ? .2 : 0; // nobody is out of reach for ever
  }
  hear(p, to, life, touch = []) { if (life !== p.life) return; p.to = to; p.still = 0; p.touch = touch; } // news from before the phone knew that its kite was gone is dropped
  gone(p, wait) { p.wait = wait; p.life++; p.to = null; p.fresh = true; p.line = null; p.touch = []; p.air = 0; if (p.remote) p.k = newKite(p.home, true); if (p === this.me) this.line = null; this.fights = this.fights.filter(f => f.a !== p && f.b !== p); }
  touches() { const me = this.me; return me.wait || me.k.up < 1 || me.k.safe > 0 || !this.fightOf(me) && this.taken(me) ? [] : this.players.filter(q => q !== me && !q.wait && !q.away && q.k.up >= 1 && this.t - q.met < .25).map(q => q.id); } // whose dor yours crosses on your screen
  where(a, b) { const l = this.dorOf(a), at = crossings(l, this.dorOf(b)); if (at) return at; const i = Math.min(l.length - 2, Math.floor((l.length - 1) * .6)), u = l.length > 2 ? 0 : .7; return { az: mix(l[i][0], l[i + 1][0], u), el: mix(l[i][1], l[i + 1][1], u) }; } // the two phones look from different terraces: where only the other one sees them cross, they are drawn together
  meets(a, b) { if (a.remote && a.touch.includes(b.id) || b.remote && b.touch.includes(a.id)) return this.where(a, b); return a.remote && !b.remote && b.i || b.remote && !a.remote && a.i || a.remote && b.remote ? null : a === this.me ? this.t - b.met < .02 ? b.metAt : null : (this.fights.some(f => f.a === a && f.b === b) ? crossings : touching)(this.dorOf(a), this.dorOf(b)); } // what a player sees crossing counts
  mirror() { for (const f of this.fights) { f.at = f.a === this.me && f.b.met === this.t ? f.b.metAt : this.where(f.a, f.b); f.a.k.above = isAbove(f.a.k.above, f.a.k.el - f.b.k.el); f.b.k.above = -f.a.k.above; } } // a guest only shows the pech that the host judges
  setFights(pairs) {
    this.fights = pairs.map(([x, y]) => { let a = this.byId(x), b = this.byId(y); if (!a || !b || a === b) return null; if (b === this.me) [a, b] = [b, a]; let f = this.fights.find(q => q.a === a && q.b === b); if (!f) { f = { a, b, at: this.where(a, b), t: 0, apart: 0 }; this.events.push({ type: 'pech', a, b }); } return f; }).filter(Boolean);
  }
  pech(dt) {
    this.quiet = this.fightOf(this.me) || this.me.wait ? 0 : this.quiet + dt; if (this.quiet > 14) for (const p of this.players) if (p.ai && !p.ai.target && p.ai.rest > 1) { p.ai.rest = .5; break; } // nobody is left alone for long
    const up = this.players.filter(p => !p.wait && !p.away && p.k.up >= 1 && p.k.safe <= 0); // a new kite cannot be fought for its first seconds
    for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) {
      const a = up[i], b = up[j]; let f = this.fights.find(q => q.a === a && q.b === b); if (a.wait || b.wait || !f && a.ai && b.ai && (this.fightOf(a) || this.fightOf(b)) || !f && (this.taken(a) || this.taken(b))) continue; // one pech at a time
      const at = this.meets(a, b); if (at && !f && a.ai && b.ai && a.ai?.target !== b && b.ai?.target !== a) continue; // rivals fight each other only on purpose
      if (at && !f) { f = { a, b, at, t: 0, apart: 0 }; this.fights.push(f); for (const p of [a, b]) if (p.ai) { p.ai.think = this.level.react; p.ai.plan = 'wait'; } this.events.push({ type: 'pech', a, b }); }
      if (!f) continue; if (at) { f.at = at; f.apart = 0; } else if ((f.at = this.near(a, f.at), f.apart += dt) > (a.ai ? HOLD : HOLD * 1.8)) { this.fights.splice(this.fights.indexOf(f), 1); this.events.push({ type: 'free', a, b }); for (const p of [a, b]) if (p.ai) { p.ai.target = null; p.ai.rest = this.level.rest * .5; } continue; }
      a.k.above = isAbove(a.k.above, a.k.el - b.k.el); b.k.above = -a.k.above; const qa = handOf(a.k, a.k.above > 0), qb = handOf(b.k, b.k.above > 0); if (f.apart > .3 || (f.t += dt) < TIGHT) continue; /* only an X wears the dor */ a.k.str -= .4 * wear(qa, b.k.trick || !a.k.trick ? qb : qb * .4) * dt; b.k.str -= .4 * wear(a.k.trick ? qb * .4 : qb, qa) * dt; // circles and then a sudden pull: the other one does not see it coming
      if (f.t < 1.4) { a.k.str = Math.max(.02, a.k.str); b.k.str = Math.max(.02, b.k.str); } // also a worn dor is first seen being pulled
      if (a.k.str <= 0 || b.k.str <= 0) { this.fights.splice(this.fights.indexOf(f), 1); a.k.str <= b.k.str ? this.cut(b, a) : this.cut(a, b); }
    }
    this.fights = this.fights.filter(f => !f.a.wait && !f.b.wait && !f.a.away && !f.b.away);
  }
  // Two dor that are caught stay caught while your kite flies on: it is never held back. Your dor takes the other one along, and beyond GIVE degrees the other kite is dragged after it.
  // The place of the pech is fixed when it starts: v is the place on your dor (0 at your hands, 1 at the kite, as you see it), u the place on the other one. It does not slide towards your hands while you pull.
  // c: the pech. line: the other dor. Returns where the two touch now, or null when your kite has got away.
  hold(c, line, b) {
    const mine = this.dorOf(this.me), el = this.me.k.el, foot = look(el) - 15; if (c.v === undefined) { const at = c.at; c.v = clamp((at.el - foot) / Math.max(4, el - foot), .1, .92); let best = 1e9; for (let i = 0; i <= 40; i++) { const [x, y] = point(line, i / 40), d = Math.hypot(x - at.az, y - at.el); if (d < best) { best = d; c.u = clamp(i / 40, .1, .9); } } }
    const h = mix(foot, el, c.v), at = { az: mine[mine.length - 1][0], el: h }; for (let i = mine.length - 1; i > 0; i--) { const [p, q] = mine[i], [z, w] = mine[i - 1]; if ((q - h) * (w - h) <= 0 && q !== w) { at.az = mix(p, z, (h - q) / (w - q)); break; } }
    const [x, y] = point(line, c.u); c.px = x; c.py = y; c.gx = at.az - x; c.gy = at.el - y; c.gap = Math.hypot(c.gx, c.gy); return c.gap < 30 ? at : null;
  }
  drag(dt) {
    const f = this.fightOf(this.me), b = f && (f.a === this.me ? f.b : f.a), pull = c => c.gap > GIVE ? (1 - GIVE / c.gap) * 4 * dt : 0;
    if (b?.ai) { const e = pull(f); b.k.az = clamp(b.k.az + (f.gx || 0) * e, -SIDE, SIDE); b.k.el = clamp(b.k.el + (f.gy || 0) * e * .6, 4, 50); }
    for (const x of this.extras) { const c = this.rubs.find(q => q.x === x), e = c ? pull(c) : 0, k = Math.exp(-dt * (c ? 0 : .7)); x.dx = clamp(((x.dx || 0) + (c?.gx || 0) * e) * k, -50, 50); x.dy = clamp(((x.dy || 0) + (c?.gy || 0) * e * .6) * k, -8, 20); }
  }
  // Outside a pech, pulling hard in strong wind strains the paper and the dor, and there is a warning before anything breaks. Winding the dor in brings the kite down to the terrace, and it goes up again with fresh dor.
  care(p, dt) {
    const k = p.k; if (p.wait || k.up < 1) return; const busy = this.fightOf(p) || this.rub && !p.input.wind; if (!busy) k.above = 0;
    const was = k.strain, hard = busy || k.safe > 0 ? 0 : Math.max(0, k.pullRate - .75) * Math.max(0, k.wind - STRONG) * 5; k.strain = clamp(k.strain + (hard ? hard : -.7) * dt, 0, 1); if (was < .35 && k.strain >= .35) this.events.push({ type: 'strain' });
    if (k.strain >= 1) { if (this.guest) { this.gone(p, NEW_KITE); this.events.push({ type: 'broke', p, torn: k.L < 150 }); } else this.broke(p, k.L < 150); }
    else if (p.input.wind && !busy && k.L <= MIN + .5 && k.el < 5) this.landed(p);
  }
  broke(p, torn) { p.score += LOST; p.lost++; p.streak = 0; const f = this.drop(p.k, p.kite, p); this.gone(p, NEW_KITE); this.events.push({ type: 'broke', p, torn, f }); }
  landed(p) { this.gone(p, 1.5); this.events.push({ type: 'land', p }); }
  // the kites of the other terraces: cross their dor and pull fast, or let out long, and they are cut
  others(dt) {
    const p = this.me, k = p.k; for (const x of this.extras) if (x.out > 0 && (x.out -= dt) <= 0) { x.out = 0; x.hp = 1; }
    if (p.wait || p.input.wind || k.up < .25) { this.rubs = []; for (const x of this.extras) x.side = 0; } else {
      for (const x of this.extras) { // every dor that crosses yours is caught, and stays caught for a moment when you fly past quickly
        if (x.out) { x.side = 0; continue; } let c = this.rubs.find(q => q.x === x); const at = this.touch(x, x.line || [x.a, x.k], c); if (at && !c && !this.taken(p)) { this.rubs.push(c = { x, at, t: 0, apart: 0, above: 0 }); this.events.push({ type: 'touch' }); } if (!c) continue;
        if (at) { c.at = at; c.apart = 0; } else { c.at = this.near(p, c.at); c.apart += dt; }
        c.above = isAbove(c.above, k.el - x.k[1]); const q = handOf(k, c.above > 0); if (c.apart < .3 && (c.t += dt) > TIGHT && q > .3) x.hp -= q * dt / 1.5; // only while the two dor form an X, and over a second of good pulling
        if (c.t < 1.4) x.hp = Math.max(.02, x.hp);
        if (x.hp <= 0) { if (this.guest) { x.out = BACK; this.freeAt = this.t + PAUSE; this.events.push({ type: 'snip', x }); } else this.snip(p, x); }
      }
      this.rubs = this.rubs.filter(c => !c.x.out && c.apart < HOLD && c.t < 9);
    }
    this.rub = this.rubs[0] || null; if (this.rub && !this.fightOf(p)) k.above = this.rub.above;
    if (!this.guest) for (const q of this.players) if (q.ai && !q.wait && q.k.up >= 1 && !this.fightOf(q) && Math.random() < dt / this.level.other) { const x = this.extras.find(y => !y.out && !this.rubs.some(c => c.x === y) && touching(this.dorOf(q), y.line || [y.a, y.k])); if (x) this.snip(q, x); }
  }
  snip(w, x, k = { az: x.k[0], el: x.k[1], L: x.L }) { const bonus = this.won(w); x.out = BACK; const f = this.drop({ ...k, va: 0, windX: w.k.windX, nose: 0 }, x.kite, null); this.events.push({ type: 'cut', w, l: null, x, bonus, f }); }
  snipBy(p, x, k) { if (!x || p.wait || p.away || this.t - p.snipT < .1) return; p.snipT = this.t; this.snip(p, x, k); } // a guest cut a kite of another terrace on its own screen
  won(w) { if (w === this.me) this.freeAt = this.t + PAUSE; w.score += CUT; w.cuts++; w.streak++; const bonus = w.streak % 3 === 0; if (bonus) w.score += STREAK; return bonus; }
  drop(k, kite, owner) { const f = { id: this.fid++, az: k.az, el: k.el, L: k.L, va: k.va * .15 + (k.windX >= 0 ? 1 : -1) * (3.5 + Math.abs(k.windX) * 3.5), nose: k.nose, kite, owner, age: 0, by: this.players.filter(p => p.ai && p !== owner).map(p => [p, this.level.grab + Math.random() * 3.5]).sort((a, b) => a[1] - b[1]) }; this.falling.push(f); return f; }
  cut(w, l) {
    const bonus = this.won(w); l.score += LOST; l.lost++; l.streak = 0; const f = this.drop(l.k, l.kite, l); this.gone(l, NEW_KITE);
    for (const p of [w, l]) if (p.ai) { p.ai.target = null; p.ai.rest = this.level.rest * (.7 + Math.random() * .6); } this.events.push({ type: 'cut', w, l, bonus, f });
  }
  fall(dt) {
    for (const f of [...this.falling]) {
      f.age += dt; f.az = clamp(f.az + (f.va + Math.sin(f.age * 1.5) * 3) * Math.min(1, f.age * 1.5) * dt, -56, 56); f.el -= Math.min(1, f.age / 4) * (f.el + 9) / Math.max(1.2, FALL - f.age) * dt; f.L += (Math.min(900, f.L * 1.3) - f.L) * Math.min(1, dt * .1); // the wind carries it off, first level, then sinking
      const grab = !this.guest && f.by.find(([p, s]) => f.age > s && !this.fightOf(p)); if (grab) this.grab(grab[0], f); else if (f.age > FALL) this.falling.splice(this.falling.indexOf(f), 1);
    }
  }
  grab(p, f) { if (this.guest) { this.events.push({ type: 'ask', f }); return true; } // the host decides who was first
    const i = this.falling.indexOf(f); if (i < 0 || f.owner === p) return false; this.falling.splice(i, 1); p.score += CATCH; p.caught++; this.events.push({ type: 'grab', p, f }); return true; }
  rank() { return [...this.players].sort((a, b) => b.score - a.score || b.cuts - a.cuts || a.lost - b.lost || a.i - b.i); }
  think(p, dt) { // a rival uses the same pull, dheel and turning as you
    const a = p.ai, k = p.k, I = p.input, L = this.level, f = this.fightOf(p); I.slack = 0; I.aim = null; if (k.up < 1) return;
    if (f) {
      if ((a.think -= dt) <= 0) { a.think = L.react; if (k.L < MIN + 6) a.plan = 'slack'; else a.plan = k.above < 0 ? 'slack' : 'pull'; }
      if (a.plan === 'slack') I.slack = L.pull > .5 ? .9 : .6; else if (a.plan === 'wait') a.stroke = 0; else if ((a.stroke += dt) < .55) I.pull = L.pull * (.55 + L.gap) / .55 * dt; else if (a.stroke > .55 + L.gap) a.stroke = 0; return;
    }
    if (!a.target && (a.rest -= dt) <= 0) { const free = this.players.filter(q => q !== p && !q.wait && !q.away && q.k.up >= 1 && q.k.L > 75 && !this.fightOf(q)); /* a kite close to its own terrace is out of reach */ if (free.length) { a.target = free[Math.random() * free.length | 0]; if (a.target.i && Math.random() < .35 && free.includes(this.me)) a.target = this.me; if (this.quiet > 9 && free.includes(this.me) && !this.players.some(q => q.ai?.target === this.me)) a.target = this.me; a.chase = 16; } else a.rest = 2; }
    let gx, gy, want = a.goal, push = .25;
    if (a.target) {
      const q = a.target; if ((a.chase -= dt) < 0 || q.wait || q.away) { a.target = null; a.rest = L.rest * .6; return; }
      const s = this.hand(q), X = [mix(s[0], q.k.az, .72), mix(s[1], q.k.el, .72)], m = this.start(p), d = Math.hypot(X[0] - m[0], X[1] - m[1]) || 1; gx = X[0] + (X[0] - m[0]) / d * 9; gy = X[1] + (X[1] - m[1]) / d * 9; want = Math.min(700, q.k.L * 1.15); if (k.L > want * 1.05 && k.L > 90) k.L -= (10 + k.L * .2) * dt; push = .5;
    } else { // idle rivals fly across the sky, so that their dor lies slanting
      if ((a.aimT -= dt) <= 0) { a.aimT = 4 + Math.random() * 5; a.gx = -Math.sign(p.home || 1) * (4 + Math.random() * 30); a.gy = 9 + Math.random() * 15; } gx = a.gx; gy = a.gy; }
    gx = clamp(gx, -SIDE, SIDE); gy = clamp(gy, 7, 50); const dx = gx - k.az, dy = gy - k.el, d = Math.hypot(dx, dy); if (dy < -1.5) k.ve += Math.max(dy, -12) * 1.6 * dt; /* it comes down upright, on a slower dor, not head first */ if (d > 2.5 && (dy > 0 || Math.abs(dx) > 2.5)) { I.aim = clamp(Math.atan2(dx, Math.max(dy, Math.abs(dx) * .4)), -1.2, 1.2); if (Math.abs(Math.atan2(Math.sin(I.aim - k.nose), Math.cos(I.aim - k.nose))) < .5) I.pull = push * Math.min(1, d / 10) * dt; }
    if (k.L < want * .85) I.slack = .8;
  }
}
