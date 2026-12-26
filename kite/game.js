// The rules of flying and fighting, and the one-player mode against computer kites. view.js draws; online.js runs the rooms.
let online = null; // set by online.js while an online round is running
let players = [], pending = [], mins = 2, left = 0, duelCool = 10, song = 0, beat = 0, beatT = 0;
// Computer kites. on/idle: seconds of each pull or give, and the pause between. grip: strength in a string fight.
// speed: how fast it chases. rest: seconds between attacks. gang: how many may attack the player at once.
const LEVELS = [{ on: 1.8, idle: .6, grip: .62, speed: 50, rest: 10, gang: 1 }, { on: 1.3, idle: .25, grip: .8, speed: 75, rest: 6, gang: 1 }, { on: .9, idle: .08, grip: .94, speed: 105, rest: 3, gang: 2 }];
let level = 1, rivals = 2;

// ---- sound ----
let A; function tone(f, d, type, v, f2, at = 0) { if (!A) return; const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(A.destination); o.start(t); o.stop(t + d); }
const pipudi = () => { for (let i = 0; i < 3; i++) tone(520, .22, 'sawtooth', .08, 610, i * .25); };
const dhol = () => { for (let i = 0; i < 8; i++) tone(i % 3 ? 190 : 120, .12, 'sine', .4, 50, i * .13); };
const SONGS = [{ n: 'ગરબા', bpm: 132, m: [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 9, 12, 9, 7, 4], d: [1, 0, 2, 1, 0, 2, 1, 2], w: 'triangle' },
  { n: 'ઢોલ', bpm: 150, m: [0, null, 0, 7, null, 7, 5, null, 0, null, 0, 7, 10, 7, 5, 3], d: [1, 2, 2, 1, 2, 1, 2, 2], w: 'square' },
  { n: 'શરણાઈ', bpm: 96, m: [7, 9, 12, null, 11, 9, 7, 5, 4, 5, 7, 9, 7, null, 4, null], d: [1, 0, 0, 2, 1, 0, 2, 0], w: 'sawtooth' },
  { n: 'ઝૂમ', bpm: 118, m: [12, 7, 3, 7, 10, 7, 3, 0, 8, 5, 0, 5, 10, 7, 3, 2], d: [1, 0, 1, 2, 1, 0, 2, 2], w: 'sine' }, { n: 'બંધ' }];
function music(dt) {
  const s = SONGS[song]; if (!s.m) return; beatT -= dt; if (beatT > 0) return; beatT += 30 / s.bpm; if (beatT < 0) beatT = 0;
  const n = s.m[beat % s.m.length]; if (n !== null) tone(294 * Math.pow(2, n / 12), .24, s.w, s.w === 'square' || s.w === 'sawtooth' ? .035 : .09);
  const d = s.d[beat % 8]; if (d === 1) tone(130, .18, 'sine', .28, 55); if (d === 2) tone(330, .06, 'triangle', .1, 180); beat++;
}

// ---- controls: drag anywhere to steer, hold ખેંચ to pull, hold ઢીલ to give line. On a computer: arrow keys, space, shift ----
let hold = false, dheel = false; const stick = { x: 0, y: 0, on: false, ox: 0, oy: 0, id: -1 }, keys = new Set();
function letGo() { hold = dheel = stick.on = false; stick.x = stick.y = 0; stick.id = -1; keys.clear(); }
function press(el, fn) { el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch {} fn(true); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => el.addEventListener(n, () => fn(false))); }
press($('pl'), v => hold = v); press($('dh'), v => dheel = v); addEventListener('contextmenu', e => e.preventDefault());
c.addEventListener('pointerdown', e => { if (stick.on) return; try { c.setPointerCapture(e.pointerId); } catch {} Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); });
c.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; const a = (e.clientX - stick.ox) / 52, b = (e.clientY - stick.oy) / 52, d = Math.max(1, Math.hypot(a, b)); stick.x = a / d; stick.y = b / d; });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => c.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = -1; stick.x = stick.y = 0; } }));
const typing = e => e.target.closest?.('input,button');
const readKeys = () => { const a = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), b = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0), d = Math.hypot(a, b) || 1; stick.x = a / d; stick.y = b / d; };
for (const kind of ['keydown', 'keyup']) addEventListener(kind, e => { const on = kind === 'keydown'; if (on && typing(e)) return; if (e.key === ' ') hold = on; else if (e.key === 'Shift') dheel = on; else if (e.key.startsWith('Arrow')) { on ? keys.add(e.key) : keys.delete(e.key); readKeys(); } else return; e.preventDefault(); });
addEventListener('blur', letGo);

// ---- flying your own kite, the same in every mode ----
const newKite = hx => ({ x: hx, y: 600, a: 0, z: 1, up: 0, vx: 0, vy: 0, off: 0, reel: 100, safe: 3, mode: 0, tired: [0, 0, 0] });
function fly(k, hx, dt, t) { // returns 0 nothing, 1 pulling, 2 giving line
  k.safe -= dt; const give = dheel && !hold && k.reel > 0, mode = give ? 2 : hold ? 1 : 0;
  if (k.up < 1) { // it climbs by itself, faster when you pull
    k.up = Math.min(1, k.up + dt * (hold ? .2 : .12)); const u = k.up * k.up * (3 - 2 * k.up); k.off = Math.max(-90, Math.min(90, k.off + stick.x * 45 * dt));
    k.y = 600 + (320 - 600) * u; k.x = hx + k.off + Math.sin(t * 3) * 14 * (1 - k.up) + wind * u; k.a = Math.sin(t * 5) * .3 * (1 - k.up) + stick.x * .5; k.safe = Math.max(k.safe, .8); return mode;
  }
  const push = Math.hypot(stick.x, stick.y), slow = Math.pow(k.z, .4), v = (mode === 1 ? 175 : mode === 2 ? 95 : 115) / slow, e = Math.min(1, dt * 4.5);
  let gx = stick.x * v, gy = stick.y * v; if (mode === 1 && push < .15) { gx = Math.sin(k.a) * 60 / slow; gy = -Math.cos(k.a) * 60 / slow; } // a pull alone sends it where its nose points
  gx += wind * (mode === 2 ? 1.6 : 1) / Math.sqrt(k.z) * (push > .15 ? .4 : 1); if (push < .15 && mode !== 1) gy += (mode === 2 ? 16 : 8) / Math.sqrt(k.z);
  k.vx += (gx - k.vx) * e; k.vy += (gy - k.vy) * e; k.x += k.vx * dt; k.y += k.vy * dt;
  const nose = push > .15 ? Math.atan2(stick.x, -stick.y) : Math.sin(t * 1.9) * .22 + wind * .008, d = Math.atan2(Math.sin(nose - k.a), Math.cos(nose - k.a)); k.a += d * Math.min(1, dt * (push > .15 ? 7 : 2.2));
  if (give) { k.z = Math.min(24, k.z + 3.6 * dt); k.reel = Math.max(0, k.reel - 4 * dt); } else if (hold) { k.z = Math.max(1, k.z - dt * (.3 + k.z * .08)); k.reel = Math.min(100, k.reel + 9 * dt); }
  k.x = Math.max(14, Math.min(WW - 14, k.x)); k.y = Math.max(78, Math.min(440, k.y)); return mode;
}
function cross(a, b, p, d) { const den = (b.x - a.x) * (d.y - p.y) - (b.y - a.y) * (d.x - p.x); if (!den) return null; const t = ((p.x - a.x) * (d.y - p.y) - (p.y - a.y) * (d.x - p.x)) / den, u = ((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / den; return t > 0 && t < 1 && u > 0 && u < 1 ? { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t } : null; }
function touch(p, q) { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const h = cross(p[i], p[i + 1], q[j], q[j + 1]); if (h) return h; } return null; }
const onScreen = pts => pts.map(q => P(q.x, q.y));
const lineCol = col => night ? shade(col === '#212121' ? '#ffeb3b' : col, 1.1) : shade(col, .75);

// ---- one player against the computer ----
const HX = WW / 2; let me = newKite(HX), foes = [], run = false, horn = 5;
function reset() {
  me = newKite(HX); foes = []; loose = []; pending = []; fw = []; msgT = 0; duelCool = 10; left = mins * 60; letGo(); players.forEach(p => p.cut = p.lost = 0);
  const Z = [3, 8, 14, 5, 18]; for (let p = 1; p < players.length; p++) { addFoe(Z[p - 1], p); foes[foes.length - 1].up = 1; } run = true;
}
function addFoe(z, p) {
  const side = Math.random() < .5 ? -1 : 1, y = WH * (.13 + Math.random() * .27); z = z || (Math.random() < .2 ? 1.5 + Math.random() * 2 : 5 + Math.random() * 14);
  let px0 = 0, gap = -1; for (let k = 0; k < 8; k++) { const q = WW * (.08 + Math.random() * .84), g = Math.min(WW, ...foes.map(f => Math.abs(f.x - q))); if (g > gap) { gap = g; px0 = q; } }
  foes.push({ x: px0, y, base: y, z, up: 0, vx: -side * (5 + Math.random() * 7) / Math.sqrt(z), ph: Math.random() * 7, a: 0, cols: COLS[1 + (p - 1) % 5],
    home: { x: Math.max(0, Math.min(WW, px0 + side * WW * (.08 + Math.random() * .2))), y: WH * (.55 + .31 / z) }, m: .5, wx: px0, mode: 0, tired: [0, 0, 0], swap: 0, last: 1, war: 0, rest: 1 + Math.random() * LEVELS[level].rest, p, who: players[p].n });
}
// Pulling and giving line each tire within about 3 seconds, so taking turns wins. Same rule as online rooms.
const grip = k => k.mode ? 1.15 - .7 * k.tired[k.mode] : .2;
function tire(k, dt) { for (const m of [1, 2]) k.tired[m] = Math.max(0, Math.min(1, k.tired[m] + (k.mode === m ? dt / 3 : -dt / 2))); }
function flyFoe(f, dt, fighting) {
  const L = LEVELS[level], ready = me.up >= 1 && me.safe <= 0;
  f.ph += dt * .45; f.wx += f.vx * dt; if (f.wx < 30 && f.vx < 0 || f.wx > WW - 30 && f.vx > 0) f.vx *= -1;
  if (f.up < 1) { f.up = Math.min(1, f.up + dt / 9); const u = f.up * f.up * (3 - 2 * f.up); f.x = f.wx; f.y = f.home.y + (f.base - f.home.y) * u; f.a = Math.sin(f.ph * 2) * .35; return; }
  if (f.war > 0) { f.war -= dt; if (!ready || f.war <= 0 && !fighting) { f.war = 0; f.rest = L.rest * (.7 + Math.random() * .6); f.wx = f.x; } else if (f.war <= 0) f.war = .5; }
  else { f.rest -= dt; if (ready && (f.rest <= 0 || fighting) && (fighting || foes.filter(q => q.war > 0).length < L.gang)) f.war = 14; }
  let gx = f.wx, gy = f.base + Math.sin(f.ph * 1.4) * 16 / f.z, v = 30;
  if (f.war > 0) { // cross the player's string just below the kite
    const lx = HX + (me.x - HX) * .85, ly = BASE + (me.y - BASE) * .85; gx = lx + (f.home.x < lx ? 1 : -1) * WW * .13; gy = Math.min(ly, f.home.y - 30) - 12; v = L.speed;
    f.z = Math.max(1.5, Math.min(24, f.z + Math.max(-3, Math.min(3, (me.z + .5 - f.z) * .8)) * dt));
  }
  gx = Math.max(20, Math.min(WW - 20, gx)); gy = Math.max(80, gy);
  const dx = gx - f.x, dy = gy - f.y, d = Math.hypot(dx, dy), go = Math.min(d, v * (f.mode === 1 ? 1.3 : 1) / Math.pow(f.z, .35) * dt); if (d > 0) { f.x += dx / d * go; f.y += dy / d * go; }
  const lean = d > 12 ? Math.max(-1.1, Math.min(1.1, dx / 60)) : 0; f.a += (lean + Math.sin(f.ph * 2) * .3 - f.a) * Math.min(1, dt * 3);
  if (!fighting) f.mode = 0; else if ((f.swap -= dt) <= 0) { if (f.mode) { f.last = f.mode; f.mode = 0; f.swap = L.idle * (.6 + Math.random() * .8); } else { f.mode = 3 - f.last; f.swap = L.on * (.7 + Math.random() * .6); } }
  tire(f, dt);
}
function cutFoe(f) { loose.push({ x: f.x, y: f.y, a: f.a, z: f.z, cols: f.cols }); foes.splice(foes.indexOf(f), 1); players[f.p].lost++; pending.push({ p: f.p, t: 3 }); }
function duels(dt) { // computer kites also cut each other
  duelCool -= dt; for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) {
    const a = foes[i], b = foes[j]; if (a.up < 1 || b.up < 1) continue; const p = touch(sagPts(a.home, a, 24 / a.z), sagPts(b.home, b, 24 / b.z)); if (!p) continue; a.duel = (a.duel || 0) + dt;
    const q = P(p.x, p.y); for (let k = 0; k < 3; k++) rect(x, '#ffd54f', q.x + Math.random() * 10 - 5, q.y + Math.random() * 10 - 5, 2, 2);
    if (a.duel > 3 && duelCool < 0) { const w = Math.random() < .5 ? a : b, l = w === a ? b : a; players[w.p].cut++; a.duel = b.duel = 0; duelCool = 9 + Math.random() * 7; say(players[w.p].n + ' એ ' + players[l.p].n + ' નો કાપ્યો!'); cutFoe(l); return; }
  }
}
function lose(why) { loose.push({ x: me.x, y: me.y, a: me.a, z: me.z, cols: COLS[0] }); players[0].lost++; say(why); tone(300, .6, 'triangle', .2, 90); me = newKite(HX); hold = dheel = false; }
function endGame() {
  run = false; letGo(); const rank = [...players].sort((a, b) => b.cut - a.cut || a.lost - b.lost);
  const tb = $('rows'); tb.textContent = ''; rank.forEach((p, i) => { const tr = tb.insertRow(); [i === 0 ? '🏆' : gu(i + 1), p.n, gu(p.cut), gu(p.lost)].forEach(v => tr.insertCell().textContent = v); if (p === players[0]) tr.className = 'mine'; });
  $('bw').textContent = rank[0] === players[0] ? '🎉 તમે જીત્યા!' : rank[0].n + ' જીત્યું!'; $('setup').hidden = true; $('board').hidden = false; $('m').style.display = 'flex'; ['pl', 'dh', 'sg'].forEach(i => $(i).style.display = 'none'); dhol(); pipudi();
}
function solo(dt, t) {
  left -= dt; music(dt); horn -= dt; if (horn < 0) { pipudi(); horn = 7 + Math.random() * 9; }
  for (let i = pending.length - 1; i >= 0; i--) { pending[i].t -= dt; if (pending[i].t <= 0) { addFoe(0, pending[i].p); pending.splice(i, 1); } }
  const mode = fly(me, HX, dt, t), mine = sagPts({ x: HX, y: BASE }, me, mode === 1 ? 4 : mode === 2 ? 60 : 30); follow(me, HX, dt); me.mode = me.up < 1 ? 0 : mode; tire(me, dt); duels(dt);
  let fight = null, slack = null, lostTo = null;
  for (const f of [...foes].sort((a, b) => b.z - a.z)) {
    flyFoe(f, dt, f.pech); f.pech = false; const its = sagPts(f.home, f, f.mode === 1 ? 4 : f.mode === 2 ? 50 : 24 / f.z), scr = onScreen(its); string(scr, lineCol(f.cols[0]), 1.2); if (night && f.up >= 1) tukkal(scr);
    let p = me.safe <= 0 && f.up >= 1 && touch(mine, its); if (p && me.z < f.z - 1.2) { slack = P(p.x, p.y); p = null; }
    if (p) { f.pech = true; f.m += (grip(me) - grip(f) * LEVELS[level].grip) * dt * .45; if (Math.random() < .4) tone(1500 + Math.random() * 900, .04, 'square', .02); fight = [P(p.x, p.y), f.who, f.m]; } else f.m += (.5 - f.m) * dt * .5;
    drawKite(f, f.cols, f.who, t);
    if (f.m >= 1) { players[0].cut++; say(f.who + ' નો પતંગ કાપ્યો!'); cutFoe(f); dhol(); pipudi(); } else if (f.m <= 0) { f.m = .5; lostTo = f; break; }
  }
  drawMine(me, COLS[0], mine, mode, dt, t); if (fight) fightMeter(...fight); else if (slack) needSlack(slack);
  if (lostTo) { players[lostTo.p].cut++; lose(lostTo.who + ' એ કાપી!'); }
  drawPads(stick, me.reel); hud(players[0].cut, me, left); if (me.up < 1) climbing(); if (left <= 0) endGame();
}
function drawMine(k, cols, line, mode, dt, t) { const scr = onScreen(line), blink = k.safe > 0 && Math.floor(t * 7.7) % 2; if (night && k.up >= 1) tukkal(scr); if (!blink) drawKite(k, cols, '', t); myHand(scr, k, stick, mode, dt, t); }
const climbing = () => { outline('પતંગ ચગે છે…', W / 2, H * .3 + 30, 'bold 19px system-ui'); outline('આંગળી ફેરવો = પતંગ ફરે', W / 2, H * .3 + 56, 'bold 15px system-ui', '#ffe26b'); };
function frame(now) {
  const dt = Math.min(.05, (now - T) / 1000 || 0); T = now; const t = now / 1000; wind = 14 * Math.sin(t * .17) + 8 * Math.sin(t * .53);
  if (!run && !online) aim(Math.sin(t * .07) * 24, 6 + Math.sin(t * .11) * 3, 74); // the menu looks slowly around
  else if (cam.next) aim(...cam.next);
  city(); x.clearRect(0, 0, W, H); skyLife(dt, t); crowdStep(dt, t);
  if (run) solo(dt, t); if (online) online(dt, t); drawMsg(dt); requestAnimationFrame(frame);
}

// ---- screens of the one-player mode ----
function choose(id, fn) { $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; [...$(id).children].forEach(q => q.classList.toggle('on', q === b)); fn(+b.dataset.v); }; }
choose('md', v => { night = !!v; }); choose('tm', v => mins = v); choose('lvl', v => level = v);
choose('cn', v => { rivals = v; document.querySelectorAll('.fr').forEach((q, i) => q.hidden = i >= v); });
const songLabel = () => $('sg').textContent = '🎵 ' + SONGS[song].n;
$('sg').onclick = () => { song = (song + 1) % SONGS.length; beat = 0; beatT = 0; songLabel(); $('sg').blur(); };
$('b').onclick = () => {
  const me0 = $('n0').value.trim(), fr = [...document.querySelectorAll('.fr')].slice(0, rivals).map((q, i) => '🤖 ' + (q.value.trim() || 'કોમ્પ્યુટર' + (rivals > 1 ? ' ' + gu(i + 1) : '')));
  if (!me0) { $('err').textContent = 'પહેલા તમારું નામ લખો'; return; }
  $('err').textContent = ''; players = [me0, ...fr].map(n => ({ n, cut: 0, lost: 0 })); document.activeElement.blur();
  try { A = A || new (window.AudioContext || window.webkitAudioContext)(); A.resume(); } catch {} reset(); $('m').style.display = 'none'; ['pl', 'dh', 'sg'].forEach(i => $(i).style.display = 'block'); songLabel(); pipudi();
};
requestAnimationFrame(frame);
