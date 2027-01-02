// Online rooms. Phones connect to the room maker's phone (the host) with PeerJS (WebRTC), the same way the snow and Kachuful games do.
// Each phone flies its own kite, so a pull has no delay. The host judges the pech, flies the computer kites, and keeps time and points.
import { Peer } from 'peerjs'; import { Safe } from './safe.js';
import { MIN, BACK, MAX as FAR } from './rules.js';
const PREFIX = 'pol3d1-', SEATS = 6, SEND = 1 / 15, GONE = 90000, GIVE_UP = 90000; // raise the number in PREFIX when old and new copies can no longer play together. ms: player is removed, stop trying to join
const HOME = [0, -17, 17, -31, 31, 8]; // degrees: where in the sky each player's kite likes to stand
const lim = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a, r2 = v => Math.round(v * 100) / 100, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, rows = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
export const clean = s => (typeof s === 'string' ? s : '').slice(0, 200).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14); // the last two ranges flip the direction of text
const rand32 = () => crypto.getRandomValues(new Uint32Array(1))[0], LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => Array.from({ length: 6 }, () => LETTERS[rand32() % 23]).join(''); // 148 million codes, so a stranger cannot guess one
const newToken = () => Array.from({ length: 4 }, rand32).join('-'), token = Safe.tab.getItem('kite3dId') || newToken(); Safe.tab.setItem('kite3dId', token); // lets a dropped player come back to the same points
export const invited = ((/[#&]r=([A-Za-z]{6})$/.exec(location.hash) || [])[1] || '').toUpperCase();

let peer = null, link = null, attempt = 0, joinTimer = 0, joinStart = 0, heard = 0, sendT = 0, kites = 8, match = null, me = null, ui = null, waiting = new Set();
let roster = []; // host: { slot, name, kite, token, c: connection, seen, on }
export const net = { phase: 'menu', host: false, slot: -1, code: '', names: {}, locked: false, get lost() { return net.phase === 'play' && !net.host && performance.now() - heard > 2500; }, get away() { return !link?.open; } };
// ui: { home(message), lobby(), wait(text), status(text), start(round), add(person), over(rank) }
export function setup(u, designs) { ui = u; kites = designs; }

const post = (c, m) => { try { if (c?.open) c.send(m); } catch {} }, slow = c => (c?.dataChannel?.bufferedAmount || 0) > 40000; // skip positions that a slow phone has not taken yet
const tell = m => post(link, m), tellAll = m => { for (const r of roster) if (r.c) post(r.c, m); }, newPeer = id => id ? new Peer(id, window.PEER_OPTS || {}) : new Peer(window.PEER_OPTS || {});
export function leave() {
  clearTimeout(joinTimer); attempt++; if (net.host) tellAll({ t: 'bye' }); else tell({ t: 'bye' });
  if (net.host) { Safe.local.removeItem('kite3dRoom'); Safe.tab.removeItem('kite3dHost'); }
  const old = peer; peer = link = null; if (old) setTimeout(() => old.destroy(), 150); // let the goodbye go out first
  roster = []; match = null; Object.assign(net, { phase: 'menu', host: false, slot: -1, code: '', names: {}, locked: false });
}

// ---- host: make a room ----
export function create(who, tries = 0) {
  leave(); me = who; net.host = true; const mine = attempt, room = newCode(), p = peer = newPeer(PREFIX + room);
  const fail = () => { if (mine !== attempt || net.phase !== 'menu') return; leave(); ui.home('રૂમ ન બન્યો. ઇન્ટરનેટ તપાસીને ફરી દબાવો.'); }, timer = setTimeout(fail, 15000);
  p.on('open', () => { if (mine !== attempt || net.phase !== 'menu') return; clearTimeout(timer); net.code = room; net.slot = 0; roster = [{ slot: 0, name: who.name, kite: who.kite, token, c: null, on: true, seen: 0 }]; toLobby(); });
  p.on('error', e => { if (mine !== attempt || net.phase !== 'menu') return; clearTimeout(timer); if (e.type === 'unavailable-id' && tries < 5) create(who, tries + 1); else fail(); });
  p.on('connection', c => { if (mine === attempt) welcome(c); else c.close(); }); p.on('call', c => c.close()); // the game never uses voice or video
}
// The room maker's phone keeps a copy of the room, so that the room goes on when its page was reloaded or closed by mistake.
const KEEP = 600000; let saveT = 0; // ms: how long a closed room can be opened again
function save() {
  if (!net.host || net.phase === 'menu') return; saveT = performance.now(); Safe.tab.setItem('kite3dHost', net.code);
  Safe.local.setItem('kite3dRoom', JSON.stringify({ at: Date.now(), code: net.code, locked: net.locked, me, roster: roster.map(({ slot, name, kite, token }) => ({ slot, name, kite, token })),
    round: net.phase === 'play' && match && !match.over ? { o: round.o, left: match.left, t: match.t, people: match.players.map(p => ({ id: p.id, name: p.name, kite: p.kite, ai: p.ai ? 1 : 0, sums: [p.score, p.cuts, p.caught, p.lost, p.life] })) } : null }));
}
export function savedRoom() { // here: this very page was reloaded
  try { const s = JSON.parse(Safe.local.getItem('kite3dRoom')); return s && Date.now() - s.at < KEEP && /^[A-Z]{6}$/.test(s.code) ? { ...s, here: Safe.tab.getItem('kite3dHost') === s.code } : null; } catch { return null; }
}
export function resume(tries = 0, s = savedRoom()) {
  if (!s) return ui.home('રૂમ હવે રહ્યો નથી. નવો બનાવો.'); clearTimeout(joinTimer); const mine = ++attempt; peer?.destroy(); me = s.me; net.host = true; const p = peer = newPeer(PREFIX + s.code);
  const fail = () => { if (mine !== attempt || net.phase !== 'menu') return; leave(); ui.home('રૂમ પાછો ન ખૂલ્યો. નવો બનાવો.'); }; joinTimer = setTimeout(fail, 15000);
  p.on('error', e => { if (mine !== attempt || net.phase !== 'menu') return; clearTimeout(joinTimer); if (e.type === 'unavailable-id' && tries < 20) { p.destroy(); joinTimer = setTimeout(() => resume(tries + 1, s), 3000); } else fail(); }); // the old address can stay taken for a little while
  p.on('open', () => {
    if (mine !== attempt || net.phase !== 'menu') return; clearTimeout(joinTimer); net.code = s.code; net.slot = 0; net.locked = s.locked; const now = performance.now(), r = s.round;
    roster = s.roster.map(q => ({ ...q, token: q.slot ? q.token : token, c: null, on: !q.slot, seen: now })); if (!r || r.left < 3) { net.phase = 'lobby'; return spread(); }
    net.phase = 'play'; round = { o: r.o }; sendT = 0; match = ui.start({ ...r.o, people: r.people.map(seat), guest: false }); match.left = r.left; match.t = r.t;
    for (const q of r.people) { const w = match.byId(q.id); [w.score, w.cuts, w.caught, w.lost, w.life] = q.sums; if (w.remote) w.still = 99; } spread();
  });
  p.on('connection', c => { if (mine === attempt) welcome(c); else c.close(); }); p.on('call', c => c.close());
}
function welcome(c) {
  if (c.serialization !== 'json' || waiting.size >= 12) { c.close(); return; }
  waiting.add(c); const late = setTimeout(() => { waiting.delete(c); c.close(); }, 20000), settle = () => { clearTimeout(late); waiting.delete(c); }; let who = null, second = 0, count = 0;
  const gone = () => { settle(); if (who && who.c === c) { who.on = false; who.c = null; const p = match?.byId(who.slot); if (p) p.still = 99; if (net.phase === 'play') ui.status(who.name + ' નીકળી ગયા'); else roster = roster.filter(r => r !== who); spread(); } who = null; };
  c.on('data', m => {
    // A phone sends about 16 messages a second. More can arrive at once after this phone was asleep, so extra ones are only skipped.
    const s = Math.floor(performance.now() / 1000); if (s !== second) { second = s; count = 0; } if (++count > 100) { if (count > 3000) { gone(); c.close(); } return; }
    if (!m || typeof m !== 'object' || !net.host) return;
    if (m.t === 'join' && !who) {
      const key = typeof m.token === 'string' ? m.token.slice(0, 64) : ''; let r = roster.find(q => q.slot && key && q.token === key); const back = !!r;
      if (r) { const old = r.c; r.c = c; old?.close(); } else {
        if (net.locked) { post(c, { t: 'no', why: 'રૂમ બનાવનારે રૂમ લૉક કર્યો છે.' }); return; }
        const used = roster.map(q => q.slot); let slot = [0, 1, 2, 3, 4, 5].find(i => !used.includes(i));
        if (slot === undefined) { const free = roster.find(q => !q.on); if (free) { slot = free.slot; roster = roster.filter(q => q !== free); } }
        if (slot === undefined) { post(c, { t: 'no', why: 'રૂમ ભરાઈ ગયો છે (૬ જણ).' }); return; } r = { slot, token: key, c }; roster.push(r);
      }
      r.name = clean(m.name) || 'મિત્ર'; r.kite = int(m.kite, 0, kites - 1) ? m.kite : r.slot; r.on = true; r.seen = performance.now(); who = r; settle(); post(c, { t: 'you', slot: r.slot }); spread();
      if (net.phase === 'play') { // comes into the running round; a computer kite makes room
        const person = { id: r.slot, name: r.name, kite: r.kite, ai: 0 }, old = match.byId(r.slot); if (back && old?.remote) { match.gone(old, 0); old.still = 0; } else { match.add(seat(person)); ui.add(); for (const q of roster) if (q.c && q !== r) post(q.c, { t: 'add', p: person }); }
        post(c, { t: 'go', o: round.o, people: people(), life: match.byId(r.slot).life }); ui.status(r.name + ' આવ્યા!');
      } else if (net.phase === 'end') post(c, { t: 'wait' });
    } else if (who && who.c === c) { who.seen = performance.now(); if (m.t === 'bye') { gone(); c.close(); } else if (net.phase === 'play' && match) fromGuest(match.byId(who.slot), m); }
  });
  c.on('close', gone); c.on('error', gone);
}
function spread() { net.names = Object.fromEntries(roster.filter(r => r.on || net.phase === 'play').map(r => [r.slot, r.name])); tellAll({ t: 'room', names: net.names }); save(); if (net.phase === 'lobby') ui.lobby(); } // tell everyone who is in the room
export function toLobby() { if (!net.host) return; roster = roster.filter(r => r.on); net.phase = 'lobby'; match = null; tellAll({ t: 'lobby' }); spread(); }
export function lock() { net.locked = !net.locked; save(); ui.lobby(); }
export function kick(slot) { // the room locks too, or the same person could walk straight back in with the code
  const r = roster.find(q => q.slot === slot), c = r?.c; if (!net.host || !slot || !r) return; net.locked = true; r.c = null; roster = roster.filter(q => q !== r);
  if (c) { post(c, { t: 'no', why: 'રૂમ બનાવનારે તમને રૂમમાંથી કાઢ્યા.' }); setTimeout(() => c.close(), 500); } spread();
}
let round = null;
const people = () => match.players.map(p => ({ id: p.id, name: p.name, kite: p.kite, ai: p.ai ? 1 : 0 }));
const seat = p => { const i = p.id === net.slot ? 0 : p.id === 0 ? net.slot : p.id; return { ...p, i, kind: i === 0 ? 'me' : net.host && p.ai ? 'ai' : 'remote', home: p.ai ? undefined : HOME[p.id] }; }; // you always stand on your own terrace; the host takes your roof, the others stand on the same roof on every phone
export function start(o) { // o: { mins, night, bots, level }
  if (!net.host || roster.filter(r => r.on).length < 2) return; net.phase = 'play'; roster = roster.filter(r => r.on); const list = roster.map(r => ({ id: r.slot, name: r.name, kite: r.kite, ai: 0 })), used = list.map(p => p.id);
  for (let i = 1, n = 0; i < SEATS && n < o.bots; i++) if (!used.includes(i)) list.push({ id: i, name: '🤖 પતંગ ' + '૧૨૩૪૫'[n++], kite: (i * 3 + 1) % kites, ai: 1 });
  round = { o }; sendT = 0; match = ui.start({ ...o, people: list.map(seat), guest: false }); tellAll({ t: 'go', o, people: list, life: 0 });
}

// ---- guest: join a room, and come back after a dropped connection ----
export function join(who, room) { leave(); me = who; net.code = room; joinStart = performance.now(); dial(); }
function dial() {
  const mine = ++attempt; let over = false; clearTimeout(joinTimer); peer?.destroy(); link = null; const p = peer = newPeer();
  const again = why => { // the room maker may be in WhatsApp sending the link, so keep trying for a while
    if (mine !== attempt || over) return; over = true; clearTimeout(joinTimer); link = null;
    if (performance.now() - joinStart > GIVE_UP) { leave(); return ui.home(why === 'peer-unavailable' ? 'આ કોડનો રૂમ મળ્યો નહીં. કોડ તપાસો.' : 'જોડાણ ન થયું. ઇન્ટરનેટ તપાસીને ફરી કોશિશ કરો.'); }
    ui.wait(why === 'peer-unavailable' ? 'રૂમ હજી મળ્યો નથી. કોડ ' + net.code + ' સાચો છે? રૂમ બનાવનાર રમત ખુલ્લી રાખે. ફરી કોશિશ ચાલુ છે…' : 'ફરી જોડાય છે…'); joinTimer = setTimeout(dial, 2500);
  };
  joinTimer = setTimeout(() => again('timeout'), 14000); p.on('error', e => { if (!link?.open || e.type === 'peer-unavailable') again(e.type); });
  p.on('open', () => {
    if (mine !== attempt || link) return; const c = link = p.connect(PREFIX + net.code, { reliable: true, serialization: 'json' }); c.on('open', () => post(c, { t: 'join', name: me.name, kite: me.kite, token }));
    c.on('close', () => { if (mine === attempt && !over) { if (net.phase !== 'menu') joinStart = performance.now(); again('closed'); } }); c.on('data', m => { if (mine === attempt && m && typeof m === 'object') hear(m); });
  });
}
// Another phone sent this, so only well-formed values are used. A faulty or altered game must not break this one.
const okPerson = p => p && typeof p === 'object' && int(p.id, 0, SEATS - 1) ? { id: p.id, name: clean(p.name) || 'મિત્ર', kite: int(p.kite, 0, kites - 1) ? p.kite : 0, ai: p.ai ? 1 : 0 } : null;
const okState = a => { const [az, el, L, nose, ten, va, up, safe, qPull, qSlack, trick] = a; return { az: lim(az, -60, 60), el: lim(el, -10, 60), L: lim(L, 5, FAR), nose: lim(nose, -4, 4), ten: lim(ten, 0, 1), va: lim(va, -80, 80), up: lim(up, 0, 1), safe: !!safe, qPull: lim(qPull, 0, 1), qSlack: lim(qSlack, 0, .85), trick: !!trick }; };
const stateOf = k => [k.az, k.el, k.L, k.nose, k.ten, k.va].map(r2).concat(k.up < 1 ? Math.min(.99, r2(k.up)) : 1, k.safe > 0 ? 1 : 0, r2(k.qPull), r2(k.qSlack), k.trick > 0 ? 1 : 0);
const okDrop = a => Array.isArray(a) && a.length === 8 && a.every(Number.isFinite) ? { id: a[0], az: lim(a[1], -60, 60), el: lim(a[2], -10, 60), L: lim(a[3], MIN, FAR), va: lim(a[4], -60, 60), nose: lim(a[5], -7, 7), kite: int(a[6], 0, kites - 1) ? a[6] : 0, owner: a[7] < 0 ? null : match.byId(a[7]) || null, age: 0, by: [] } : null;
const dropOf = f => [f.id, r2(f.az), r2(f.el), r2(f.L), r2(f.va), r2(f.nose), f.kite, f.owner ? f.owner.id : -1];
function hear(m) {
  const ev = e => match.events.push(e);
  if (m.t === 'you') { if (!int(m.slot, 1, SEATS - 1)) return; clearTimeout(joinTimer); net.slot = m.slot; if (net.phase === 'menu') net.phase = 'lobby'; }
  else if (m.t === 'no') { leave(); ui.home(typeof m.why === 'string' ? m.why.slice(0, 80) : ''); }
  else if (m.t === 'hold') link?.close(); // the room maker's page closed, perhaps only for a reload: keep trying
  else if (m.t === 'bye') { leave(); ui.home('રૂમ બનાવનારે રૂમ બંધ કર્યો.'); }
  else if (m.t === 'room') { net.names = {}; for (let s = 0; s < SEATS; s++) { const n = clean(m.names?.[s]); if (n) net.names[s] = n; } if (net.phase === 'lobby') ui.lobby(); }
  else if (m.t === 'lobby' || m.t === 'wait') { net.phase = 'lobby'; match = null; if (net.slot in net.names) ui.lobby(); }
  else if (m.t === 'go') {
    const list = rows(m.people, SEATS).map(okPerson).filter((p, i, a) => p && a.findIndex(q => q?.id === p.id) === i); if (net.slot < 1 || !list.some(p => p.id === net.slot) || !list.some(p => p.id === 0)) return;
    const o = { mins: int(m.o?.mins, 1, 60) ? m.o.mins : 3, night: m.o?.night ? 1 : 0, level: 0 }; net.phase = 'play'; sendT = 0; heard = performance.now(); match = ui.start({ ...o, people: list.map(seat), guest: true }); match.me.life = int(m.life, 0, 1e9) ? m.life : 0;
  } else if (net.phase !== 'play' || !match) return;
  else if (m.t === 's') sky(m);
  else if (m.t === 'add') { const p = okPerson(m.p); if (p && p.id && p.id !== net.slot) { match.add(seat(p)); ui.add(); } }
  else if (m.t === 'cut') {
    const w = match.byId(m.w), l = m.l === null ? null : match.byId(m.l), x = m.l === null ? match.extras[m.x] : null, f = okDrop(m.f); if (!w || !l && !x || !f) return; match.falling.push(f); if (x) { x.out = BACK; x.hp = 1; }
    if (l) { match.gone(l, 5); if (int(m.life, 0, 1e9)) l.life = m.life; if (l === match.me) match.me.k.strain = 0; } ev({ type: 'cut', w, l, x, bonus: !!m.bonus, f });
  } else if (m.t === 'broke') { const f = okDrop(m.f); if (f && f.owner !== match.me) match.falling.push(f); }
  else if (m.t === 'grab') { const p = match.byId(m.p), f = match.falling.find(q => q.id === m.f); if (f) match.falling = match.falling.filter(q => q !== f); if (p) ev({ type: 'grab', p, f }); }
  else if (m.t === 'end') { sky(m); net.phase = 'end'; match.over = true; const r = match.rank(); match = null; ui.over(r); }
}
function sky(m) { // the host's news of the whole sky
  heard = performance.now();
  const t = lim(m.n, 0, 1e6); if (Math.abs(t - match.t) > .25) match.t = t; else match.t += (t - match.t) * .1; match.left = lim(m.left, 0, 3600);
  for (const r of rows(m.p, SEATS)) { if (!Array.isArray(r) || r.length !== 20 || !r.every(Number.isFinite)) continue; const p = match.byId(r[0]); if (!p) continue; [p.score, p.cuts, p.caught, p.lost] = r.slice(1, 5).map(v => Math.round(lim(v, -1e6, 1e6)));
    if (p === match.me) { if (r[7] === p.life) { p.odd = 0; if (!p.wait) p.k.str = lim(r[6], 0, 1); } else if (++p.odd > 40 && int(r[7], 0, 1e9)) { p.life = r[7]; p.odd = 0; } continue; } // when the two phones disagree for long about which kite this is, the host is right
    if (p.life !== r[7]) { p.life = r[7]; p.fresh = true; } p.wait = lim(r[5], 0, 9); p.k.str = lim(r[6], 0, 1); p.to = okState(r.slice(9)); if (!r[8]) p.still = 0; }
  match.setFights(rows(m.f, 6).filter(f => Array.isArray(f) && f.length === 2));
}
const snapshot = t => ({ t, n: r2(match.t), left: r2(match.left), p: match.players.map(p => [p.id, p.score, p.cuts, p.caught, p.lost, r2(p.wait), r2(Math.max(0, p.k.str)), p.life, p.away ? 1 : 0, ...stateOf(p.k)]), f: match.fights.map(f => [f.a.id, f.b.id]) });

function fromGuest(p, m) { // host: what a guest's phone says
  if (!p?.remote) return;
  if (m.t === 'k') { if (Array.isArray(m.k) && m.k.length === 11) match.hear(p, okState(m.k), m.life, rows(m.x, SEATS).filter(v => int(v, 0, SEATS - 1))); }
  else if (m.t === 'snip') match.snipBy(p, int(m.x, 0, 99) ? match.extras[m.x] : null, { az: lim(m.az, -60, 60), el: lim(m.el, 0, 60), L: lim(m.L, MIN, FAR) });
  else if (m.t === 'ask') { const f = match.falling.find(q => q.id === m.f); if (f) match.grab(p, f); }
  else if ((m.t === 'broke' || m.t === 'land') && m.life === p.life + 1 && !p.wait) { if (m.t === 'broke') match.broke(p, !!m.torn); else match.landed(p); }
}
export function relay(e) { // what happened in the round here, for the other phones
  if (net.phase !== 'play' || !match) return; const id = p => p ? p.id : null;
  if (net.host) {
    if (e.type === 'cut') tellAll({ t: 'cut', w: id(e.w), l: id(e.l), x: e.x ? match.extras.indexOf(e.x) : -1, bonus: e.bonus ? 1 : 0, f: dropOf(e.f), life: e.l ? e.l.life : 0 });
    else if (e.type === 'broke') tellAll({ t: 'broke', f: dropOf(e.f) }); else if (e.type === 'grab') tellAll({ t: 'grab', p: id(e.p), f: e.f.id }); else if (e.type === 'end') { tellAll(snapshot('end')); net.phase = 'end'; }
  } else if (e.type === 'snip') tell({ t: 'snip', x: match.extras.indexOf(e.x), az: r2(e.x.k[0]), el: r2(e.x.k[1]), L: r2(e.x.L) }); else if (e.type === 'ask') tell({ t: 'ask', f: e.f.id }); else if (e.type === 'land' || e.type === 'broke') tell({ t: e.type, life: match.me.life, torn: e.torn ? 1 : 0 });
}
export function frame(dt) { // after every step of a round
  if (net.phase !== 'play' || !match) return; match.stale = net.lost; if ((sendT -= dt) > 0) return; sendT = SEND;
  if (net.host) { if (performance.now() - saveT > 1000) save(); const s = snapshot('s'); for (const r of roster) if (r.c && !slow(r.c)) post(r.c, s); } else if (!slow(link) && !match.me.wait) tell({ t: 'k', life: match.me.life, k: stateOf(match.me.k), x: match.touches() });
}
setInterval(() => {
  const now = performance.now(); if (net.host && peer && !peer.destroyed && peer.disconnected && net.phase !== 'menu') peer.reconnect(); // stay findable
  if (net.host) { for (const r of roster) if (r.c && now - r.seen > GONE) r.c.close(); tellAll({ t: 'hi' }); } else tell({ t: 'hi' });
}, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && net.host && peer?.disconnected && !peer.destroyed) peer.reconnect(); });
addEventListener('pagehide', e => { if (!e.persisted) { if (net.host) tellAll({ t: 'hold' }); else tell({ t: 'bye' }); } });
