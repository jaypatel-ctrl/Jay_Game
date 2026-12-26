// Online rooms. Phones connect directly to each other with PeerJS (WebRTC), the same way Snow Fight does.
// Each phone flies its own kite, so steering has no delay. The room maker's phone (the host) judges the
// string fights, flies the extra kites, and keeps time and score.
// Everyone sees one shared sky of 400 x 800 units, each from their own hand on the same terrace.
const PREFIX = 'kitepol-', MAX = 6, SEND = 1 / 15;
const HAND = [.5, .36, .64, .43, .57, .3];             // where each player stands on the terrace
const AWAY = 4000, GONE = 90000, GIVE_UP = 90000;      // ms: kite comes down, player is removed, stop trying to join
const lim = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a;
const r2 = v => Math.round(v * 100) / 100;
const clean = n => (typeof n === 'string' ? n : '').slice(0, 200).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14); // the last two ranges flip text direction
const rand32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => Array.from({ length: 6 }, () => LETTERS[rand32() % 23]).join(''); // 148 million codes, so a stranger cannot guess one
const newToken = () => Array.from({ length: 4 }, rand32).join('-');
const token = (() => { try { return sessionStorage.kiteId ||= newToken(); } catch { return newToken(); } })(); // lets a dropped player come back to the same score

let peer = null, isHost = false, code = '', link = null;
let roster = [];      // host: { slot, name, token, c: connection, seen, on }
let names = {};       // slot -> name, on every phone
let mySlot = -1, phase = 'menu', opt = { night: 0, mins: 2, bots: 1 };
let locked = false;   // host: nobody new can join
let G = null;         // host: the running round
let view = null;      // every phone: the latest snapshot, for drawing
let my = null, sendT = 0, heard = 0, joinTimer = 0, joinStart = 0, wake = null, attempt = 0;

// ---- screens ----
const PANELS = ['home', 'make', 'join', 'lobby', 'setup', 'board'];
function show(id) {
  PANELS.forEach(p => $(p).hidden = p !== id); $('m').style.display = id ? 'flex' : 'none';
  const play = !id; $('pl').style.display = $('dh').style.display = $('sg').style.display = play ? 'block' : 'none'; $('lv').hidden = !play || !online;
}
const saveName = n => { try { localStorage.kiteName = n; } catch {} };
const lastName = () => { try { return localStorage.kiteName || ''; } catch { return ''; } };
const invited = ((/[#&]r=([A-Za-z]{6})$/.exec(location.hash) || [])[1] || '').toUpperCase();
function home(err = '') {
  leave();
  if (invited) { // an invite link offers only name + Join
    $('jroom').textContent = 'રૂમ ' + invited; $('jroom').hidden = false; $('jcode').hidden = true;
    document.querySelector('#join [data-back]').hidden = true; $('jerr').textContent = err; show('join');
  } else { $('herr').textContent = err; show('home'); }
}
$('goMake').onclick = () => { $('merr').textContent = ''; $('mn').value ||= lastName(); show('make'); };
$('goJoin').onclick = () => { $('jerr').textContent = ''; $('jn').value ||= lastName(); show('join'); };
$('goSolo').onclick = () => { $('n0').value ||= lastName(); show('setup'); };
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => home());
$('leave').onclick = $('bh').onclick = () => home();
$('lv').onclick = () => { if ($('lv').dataset.sure) home(); else { $('lv').dataset.sure = 1; $('lv').textContent = 'ફરી દબાવો = રૂમ છોડો'; setTimeout(resetLeave, 2500); } };
function resetLeave() { delete $('lv').dataset.sure; $('lv').textContent = '✕ રૂમ છોડો'; }
$('again').onclick = () => { if (phase === 'menu') show('setup'); else if (isHost) toLobby(); };
function sound() { try { A = A || new (window.AudioContext || window.webkitAudioContext)(); A.resume(); } catch {} }

function leave() {
  clearTimeout(joinTimer); attempt++;
  if (isHost) tellAll({ t: 'bye' }); else tell({ t: 'bye' });
  const old = peer; peer = link = null; if (old) setTimeout(() => old.destroy(), 150); // let the goodbye go out first
  roster = []; names = {}; G = view = my = online = null; mySlot = -1; isHost = locked = false; phase = 'menu'; letGo(); msgT = 0;
  $('bw').textContent = ''; $('again').hidden = false; $('mk').disabled = $('jb').disabled = false; resetLeave();
  try { wake?.release(); } catch {} wake = null;
}
async function stayAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch {} }

// ---- messages ----
const post = (c, m) => { try { if (c?.open) c.send(m); } catch {} };
const slow = c => (c?.dataChannel?.bufferedAmount || 0) > 40000; // skip positions a slow phone has not taken yet
const tell = m => post(link, m);
const tellAll = m => { for (const r of roster) if (r.c) post(r.c, m); };
const newPeer = id => id ? new Peer(id, window.PEER_OPTS || {}) : new Peer(window.PEER_OPTS || {});

// ---- host: make a room ----
$('mk').onclick = () => {
  const n = clean($('mn').value); if (!n) { $('merr').textContent = 'પહેલા તમારું નામ લખો'; return; }
  saveName(n); sound(); document.activeElement.blur(); create(n);
};
function create(name, tries = 0) {
  leave(); isHost = true; $('merr').textContent = 'રૂમ બને છે…'; $('mk').disabled = true;
  const mine = attempt, room = newCode(), p = peer = newPeer(PREFIX + room);
  const fail = () => { if (mine !== attempt || phase !== 'menu') return; leave(); show('make'); $('merr').textContent = 'રૂમ ન બન્યો. ઇન્ટરનેટ તપાસીને ફરી દબાવો.'; };
  const timer = setTimeout(fail, 15000);
  p.on('open', () => {
    if (mine !== attempt || phase !== 'menu') return; clearTimeout(timer);
    code = room; mySlot = 0; roster = [{ slot: 0, name, token, c: null, on: true, seen: 0 }]; toLobby();
  });
  p.on('error', e => {
    if (mine !== attempt || phase !== 'menu') return; clearTimeout(timer);
    if (e.type === 'unavailable-id' && tries < 5) create(name, tries + 1); else fail();
  });
  p.on('connection', c => { if (mine === attempt) welcome(c); else c.close(); });
  p.on('call', c => c.close()); // the game never uses voice or video
}
const waiting = new Set(); // connections that have not joined yet
function welcome(c) {
  if (c.serialization !== 'json' || waiting.size >= 12) { c.close(); return; }
  waiting.add(c); const late = setTimeout(() => { waiting.delete(c); c.close(); }, 20000), settle = () => { clearTimeout(late); waiting.delete(c); };
  let who = null, second = 0, count = 0;
  const gone = () => { settle(); if (who && who.c === c) { who.on = false; who.c = null; if (G) say(who.name + ' નીકળી ગયા'); if (phase !== 'play') roster = roster.filter(r => r !== who); spread(); } who = null; };
  c.on('data', m => {
    // A phone sends about 16 messages a second. More can arrive at once after this phone was asleep, so extra ones are only skipped.
    const s = Math.floor(performance.now() / 1000); if (s !== second) { second = s; count = 0; }
    if (++count > 100) { if (count > 3000) { gone(); c.close(); } return; }
    if (!m || typeof m !== 'object' || !isHost) return;
    if (m.t === 'join' && !who) {
      const key = typeof m.token === 'string' ? m.token.slice(0, 64) : '';
      let r = roster.find(q => q.slot && key && q.token === key);
      if (r) { const old = r.c; r.c = c; old?.close(); }
      else {
        if (locked) { post(c, { t: 'no', why: 'રૂમ બનાવનારે રૂમ લૉક કર્યો છે.' }); return; }
        const used = roster.map(q => q.slot); let slot = [0, 1, 2, 3, 4, 5].find(i => !used.includes(i));
        if (slot === undefined) { const free = roster.find(q => !q.on); if (free) { slot = free.slot; roster = roster.filter(q => q !== free); if (G) delete G.p[slot]; } }
        if (slot === undefined) { post(c, { t: 'no', why: 'રૂમ ભરાઈ ગયો છે (૬ જણ).' }); return; }
        r = { slot, token: key, c }; roster.push(r);
      }
      r.name = clean(m.name) || 'મિત્ર'; r.on = true; r.seen = performance.now(); who = r; settle();
      post(c, { t: 'you', slot: r.slot });
      if (G) { addPlayer(r); post(c, { t: 'go', opt, life: G.p[r.slot].life }); say(r.name + ' આવ્યા!'); }
      spread(); if (phase === 'end') post(c, { t: 'wait' });
    } else if (who && who.c === c) {
      who.seen = performance.now();
      if (m.t === 'bye') { gone(); c.close(); }
      else if (m.t === 'k' && G) hearKite(G.p[who.slot], m);
    }
  });
  c.on('close', gone); c.on('error', gone);
}
function spread() { // tell everyone who is in the room
  const m = { t: 'room', names: Object.fromEntries(roster.map(r => [r.slot, r.name])), play: phase === 'play' };
  names = m.names; tellAll(m); if (phase === 'lobby') drawLobby();
}
function toLobby() { roster = roster.filter(r => r.on); phase = 'lobby'; G = null; online = null; tellAll({ t: 'lobby' }); spread(); drawLobby(); }
function drawLobby() {
  $('code').textContent = code; const ul = $('list'); ul.textContent = '';
  const slots = Object.keys(names).map(Number);
  slots.forEach(s => { const li = document.createElement('li'); li.textContent = (s ? '🪁 ' : '👑 ') + names[s] + (s === mySlot ? ' (તમે)' : ''); ul.append(li);
    if (isHost && s) { const b = document.createElement('button'); b.textContent = '✕'; b.setAttribute('aria-label', names[s] + ' ને કાઢો'); b.onclick = () => { if (b.dataset.sure) kick(s); else { b.dataset.sure = 1; b.textContent = 'કાઢી મૂકો?'; } }; li.append(b); }
  });
  $('lock').hidden = !isHost; $('lock').textContent = locked ? '🔒 રૂમ લૉક છે. ખોલવા દબાવો' : '🔓 બધા આવી ગયા? રૂમ લૉક કરો';
  $('opts').hidden = $('start').hidden = !isHost; $('start').disabled = slots.length < 2;
  $('wait').textContent = isHost ? (slots.length < 2 ? 'મિત્રોની રાહ જોવાય છે… લિંક મોકલીને અહીં પાછા આવો. કોઈ ન આવે તો રૂમ છોડીને કોમ્પ્યુટર સાથે રમો.' : 'બધા આવી જાય એટલે ચગાવો!') : (names[0] || 'મિત્ર') + ' શરૂ કરે તેની રાહ જુઓ…';
  show('lobby');
}
$('lock').onclick = () => { locked = !locked; drawLobby(); };
function kick(slot) { // the room locks too, or the same person could walk straight back in with the code
  const r = roster.find(q => q.slot === slot), c = r?.c; if (!isHost || !slot || !r) return;
  locked = true; r.c = null; roster = roster.filter(q => q !== r);
  if (c) { post(c, { t: 'no', why: 'રૂમ બનાવનારે તમને રૂમમાંથી કાઢ્યા.' }); setTimeout(() => c.close(), 500); }
  spread();
}
choose('omd', v => opt.night = v); choose('otm', v => opt.mins = v); choose('obt', v => opt.bots = v);
$('inv').onclick = async () => {
  const url = location.origin + location.pathname + '#r=' + code, text = '🪁 પતંગ લડાવવા આવો! રૂમ ' + code;
  try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); $('wait').textContent = 'લિંક કૉપિ થઈ. WhatsApp માં મોકલો.'; } catch { $('wait').textContent = url; }
};

// ---- guest: join a room, and come back after a dropped connection ----
$('jb').onclick = () => {
  const n = clean($('jn').value), room = invited || $('jc').value.trim().toUpperCase();
  if (!n) { $('jerr').textContent = 'પહેલા તમારું નામ લખો'; return; }
  if (!/^[A-Z]{6}$/.test(room)) { $('jerr').textContent = 'મિત્રે મોકલેલો ૬ અક્ષરનો કોડ લખો'; return; }
  saveName(n); sound(); document.activeElement.blur(); leave(); code = room; $('jb').disabled = true; $('jerr').textContent = 'જોડાય છે…';
  joinStart = performance.now(); dial(n);
};
function dial(name) {
  const mine = ++attempt; let over = false; clearTimeout(joinTimer);
  peer?.destroy(); link = null; const p = peer = newPeer();
  const again = why => { // the room maker may be in WhatsApp sending the link, so keep trying for a while
    if (mine !== attempt || over) return; over = true; clearTimeout(joinTimer); link = null;
    if (performance.now() - joinStart > GIVE_UP) return home(why === 'peer-unavailable' ? 'આ કોડનો રૂમ મળ્યો નહીં. કોડ તપાસો.' : 'જોડાણ ન થયું. ઇન્ટરનેટ તપાસીને ફરી કોશિશ કરો.');
    const t = why === 'peer-unavailable' ? 'રૂમ હજી મળ્યો નથી. કોડ ' + code + ' સાચો છે? રૂમ બનાવનાર રમત ખુલ્લી રાખે. ફરી કોશિશ ચાલુ છે…' : 'ફરી જોડાય છે…';
    if (phase === 'menu') $('jerr').textContent = t; else if (phase === 'lobby') $('wait').textContent = t;
    joinTimer = setTimeout(() => dial(name), 2500);
  };
  joinTimer = setTimeout(() => again('timeout'), 14000);
  p.on('error', e => { if (!link?.open || e.type === 'peer-unavailable') again(e.type); });
  p.on('open', () => {
    if (mine !== attempt || link) return;
    const c = link = p.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    c.on('open', () => post(c, { t: 'join', name, token }));
    c.on('close', () => { if (mine === attempt && !over) { if (phase !== 'menu') joinStart = performance.now(); again('closed'); } });
    c.on('data', m => { if (mine === attempt && m && typeof m === 'object') hear(m, () => clearTimeout(joinTimer)); });
  });
}
// Another phone sent this, so only well-formed values are used. A faulty or altered game must not break this one.
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, nums = r => Array.isArray(r) && r.every(Number.isFinite), rows = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const okSnap = m => ({
  left: lim(m.left, 0, 3600), wind: lim(m.wind, -200, 200),
  k: rows(m.k, 40).filter(r => nums(r) && r.length === 11 && int(r[0], 0, 1e9)).map(([id, x_, y, a, z, up, mode, safe, hx, hy, col]) =>
    [id, lim(x_, -WW, 2 * WW), lim(y, -WH, 2 * WH), lim(a, -1e6, 1e6), lim(z, 1, 24), lim(up, 0, 1), int(mode, 0, 2) ? mode : 0, safe ? 1 : 0, lim(hx, 0, WW), lim(hy, 0, WH), int(col, 0, 5) ? col : 0]),
  d: rows(m.d, 60).filter(r => nums(r) && r.length === 6),
  sc: rows(m.sc, MAX).filter(r => nums(r) && r.length === 3 && int(r[0], 0, MAX - 1)),
});
function hear(m, joined) {
  heard = performance.now();
  if (m.t === 'you') { if (!int(m.slot, 1, MAX - 1)) return; joined(); mySlot = m.slot; $('jb').disabled = false; $('jerr').textContent = ''; if (phase === 'menu') phase = 'lobby'; }
  else if (m.t === 'no') home(typeof m.why === 'string' ? m.why.slice(0, 80) : '');
  else if (m.t === 'bye') home('રૂમ બનાવનારે રૂમ બંધ કર્યો.');
  else if (m.t === 'room') { names = {}; for (let s = 0; s < MAX; s++) { const n = clean(m.names?.[s]); if (n) names[s] = n; } if (phase === 'lobby' && !m.play) drawLobby(); }
  else if (m.t === 'lobby') { phase = 'lobby'; online = null; if (mySlot in names) drawLobby(); }
  else if (m.t === 'wait') { phase = 'lobby'; online = null; }
  else if (m.t === 'go') { if (mySlot < 0) return; opt = { night: m.opt?.night ? 1 : 0, mins: int(m.opt?.mins, 1, 60) ? m.opt.mins : 2, bots: m.opt?.bots ? 1 : 0 }; begin(int(m.life, 0, 1e9) ? m.life : 0); }
  else if (m.t === 's') takeView(okSnap(m));
  else if (m.t === 'cut') { if ([m.w, m.l, m.life ?? 0].every(v => int(v, 0, 1e9))) onCut(m); }
  else if (m.t === 'end') board(rows(m.rows, MAX).filter(r => Array.isArray(r) && nums([r[0], r[2], r[3]])).map(r => [r[0], clean(r[1]) || 'મિત્ર', r[2], r[3]]));
}
const tick = setInterval(() => {
  const now = performance.now();
  if (peer && !peer.destroyed && peer.disconnected && isHost && phase !== 'menu') peer.reconnect(); // stay findable
  if (isHost) { for (const r of roster) if (r.c && now - r.seen > GONE) r.c.close(); tellAll({ t: 'hi' }); } else tell({ t: 'hi' });
}, 3000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); return; } if (phase === 'play') stayAwake(); if (isHost && peer?.disconnected && !peer.destroyed) peer.reconnect(); });
addEventListener('pagehide', e => { if (!e.persisted) { if (isHost) tellAll({ t: 'bye' }); else tell({ t: 'bye' }); } });

// ---- a round, on every phone ----
$('start').onclick = () => {
  if (!isHost || roster.length < 2) return; sound();
  G = { left: opt.mins * 60, p: {}, bots: [], fights: new Map(), duels: [], botId: 100, botT: 0 };
  phase = 'play'; roster.forEach(addPlayer); tellAll({ t: 'go', opt, life: 0 }); spread(); begin(0);
};
const freshKite = life => ({ ...newKite(HAND[mySlot] * WW), life });
function begin(life) {
  phase = 'play'; run = false; view = null; heard = performance.now(); my = freshKite(life); loose = []; fw = []; letGo(); msgT = 0;
  night = !!opt.night; beat = 0; beatT = 0; horn = 5; songLabel(); online = play; show(''); pipudi(); stayAwake();
}
function takeView(m) {
  if (phase !== 'play') return;
  const old = view; view = { ...m, k: new Map() };
  for (const [id, x_, y, a, z, up, mode, safe, hx, hy, col] of m.k) {
    const o = old?.k.get(id);
    view.k.set(id, { id, tx: x_, ty: y, ta: a, tz: z, up, mode, safe, hx, hy, col, x: o ? o.x : x_, y: o ? o.y : y, a: o ? o.a : a, z: o ? o.z : z });
  }
}
const nameOf = id => id >= 100 ? '🤖' : names[id] || 'મિત્ર';
function onCut(m) {
  if (phase !== 'play') return;
  const mineLost = m.l === mySlot, k = mineLost ? my : view?.k.get(m.l);
  if (k) loose.push({ x: k.x, y: k.y, a: k.a, z: k.z, cols: COLS[m.l % 6] });
  if (mineLost) { my = freshKite(m.life); hold = dheel = false; say(m.w >= 100 ? 'તમારી કપાઈ!' : nameOf(m.w) + ' એ કાપી!'); tone(300, .6, 'triangle', .2, 90); }
  else if (m.w === mySlot) { say(m.l >= 100 ? 'કાયપો છે!' : nameOf(m.l) + ' નો પતંગ કાપ્યો!'); dhol(); pipudi(); }
  else if (m.l < 100) say(m.w >= 100 ? nameOf(m.l) + ' ની કપાઈ!' : nameOf(m.w) + ' એ ' + nameOf(m.l) + ' નો કાપ્યો!');
}
// ---- host: judge the round ----
function addPlayer(r) {
  const old = G.p[r.slot];
  if (old) { old.life++; old.up = 0; old.air = 0; old.at = performance.now(); return; }
  G.p[r.slot] = { id: r.slot, hx: HAND[r.slot] * WW, hy: BASE, x: HAND[r.slot] * WW, y: 600, a: 0, z: 1, up: 0, mode: 0, safe: 3, life: 0, tired: [0, 0, 0], air: 0, cut: 0, lost: 0, at: performance.now() };
}
function hearKite(p, m) {
  if (!p || m.life !== p.life) return; // sent before the phone knew its kite was cut
  p.x = lim(m.x, 0, WW); p.y = lim(m.y, 0, WH); p.a = lim(m.a, -1e6, 1e6); p.z = lim(m.z, 1, 24); p.up = lim(m.up, 0, 1); p.mode = [0, 1, 2].includes(m.mode) ? m.mode : 0; p.safe = m.safe ? 1 : 0; p.at = performance.now();
  if (p.air > 20) { p.up = 1; p.safe = 0; } // a new kite is protected while it climbs, about 10 seconds, however long a phone claims
}
function addBot() {
  const side = Math.random() < .5 ? -1 : 1, z = 3 + Math.random() * 12; let x0 = 0, gap = -1;
  for (let i = 0; i < 8; i++) { const q = WW * (.08 + Math.random() * .84), g = Math.min(WW, ...G.bots.map(b => Math.abs(b.x - q))); if (g > gap) { gap = g; x0 = q; } }
  const hx = Math.max(0, Math.min(WW, x0 + side * WW * (.08 + Math.random() * .2))), hy = WH * (.55 + .31 / z);
  G.bots.push({ id: G.botId++, bot: true, hx, hy, x: x0, y: hy, base: WH * (.12 + Math.random() * .28), a: 0, z, up: G.left > opt.mins * 60 - 2 ? 1 : 0, vx: -side * (5 + Math.random() * 7) / Math.sqrt(z), ph: Math.random() * 7, str: .5 + Math.random() * .15, mode: 0, safe: 0 });
}
const sag = k => k.mode === 1 ? 4 : k.mode === 2 ? 60 : k.id >= 100 ? 24 / k.z : 30;
const strand = k => sagPts({ x: k.hx, y: k.hy }, k, sag(k));
// Pulling (kheench) and giving line (dheel) both win ground, but each tires within about 3 seconds, so good players alternate.
const power = k => k.bot ? k.str : k.mode ? 1.15 - .7 * k.tired[k.mode] : .2;
function judge(dt) {
  G.left -= dt; const now = performance.now();
  const people = Object.values(G.p), up = people.filter(p => now - p.at < AWAY || p.id === 0);
  const want = opt.bots ? Math.max(2, 5 - up.length) : 0; G.botT -= dt;
  if (G.bots.length < want && G.botT <= 0) { addBot(); G.botT = G.bots.length < want && G.left > opt.mins * 60 - 2 ? 0 : 4; }
  for (const b of G.bots) {
    b.up = Math.min(1, b.up + dt / 9); const u = b.up * b.up * (3 - 2 * b.up); b.x += b.vx * dt; b.ph += dt * .45;
    b.y = b.hy + (b.base - b.hy) * u + Math.sin(b.ph * 1.4) * 16 / b.z * u; b.a = Math.sin(b.ph * 2) * .35; if (b.x < 30 && b.vx < 0 || b.x > WW - 30 && b.vx > 0) b.vx *= -1;
  }
  for (const p of up) p.air += dt;
  for (const p of people) for (const m of [1, 2]) p.tired[m] = lim(p.tired[m] + (p.mode === m ? dt / 3 : -dt / 2), 0, 1);
  G.duels = []; const lost = new Set(), all = [...up, ...G.bots].map(k => [k, strand(k)]);
  for (let i = 0; i < up.length; i++) for (let j = i + 1; j < all.length; j++) {
    const [a, pa] = all[i], [b, pb] = all[j], key = a.id + '-' + b.id;
    if (a.up < 1 || b.up < 1 || a.safe > 0 || b.safe > 0 || lost.has(a) || lost.has(b)) { G.fights.delete(key); continue; }
    const h = touch(pa, pb); let m = G.fights.get(key) ?? .5;
    if (!h) { if (m !== .5) { m += (.5 - m) * dt * .5; G.fights.set(key, m); } continue; }
    // the kites must be about equally far away; a bot kite can also be cut from beyond it
    const near = b.bot ? (a.z < b.z - 1.2 ? a : null) : Math.abs(a.z - b.z) > 4 ? (a.z < b.z ? a : b) : null;
    if (near) { G.duels.push([a.id, b.id, -1, r2(h.x), r2(h.y), near.id]); continue; }
    m += (power(a) - power(b)) * dt * .45; G.fights.set(key, m); G.duels.push([a.id, b.id, r2(lim(m, 0, 1)), r2(h.x), r2(h.y), 0]);
    if (m >= 1 || m <= 0) { const [w, l] = m >= 1 ? [a, b] : [b, a]; lost.add(l); cutKite(w, l); }
  }
}
function cutKite(w, l) {
  for (const k of G.fights.keys()) if (k.split('-').includes(String(l.id))) G.fights.delete(k);
  if (!w.bot) w.cut++;
  if (l.bot) { G.bots.splice(G.bots.indexOf(l), 1); G.botT = 5; } else { l.lost++; l.life++; l.up = 0; l.air = 0; l.mode = 0; l.safe = 3; }
  const m = { t: 'cut', w: w.id, l: l.id, life: l.life }; tellAll(m); onCut(m);
}
function snapshot() {
  const now = performance.now(), row = k => [k.id, r2(k.x), r2(k.y), r2(k.a), r2(k.z), r2(k.up), k.mode, k.safe > 0 ? 1 : 0, r2(k.hx), r2(k.hy), k.id % 6];
  return { t: 's', left: r2(G.left), wind: r2(wind), k: [...Object.values(G.p).filter(p => p.id === 0 || now - p.at < AWAY), ...G.bots].map(row), d: G.duels, sc: Object.values(G.p).map(p => [p.id, p.cut, p.lost]) };
}
function board(rows) {
  phase = 'end'; online = null; letGo(); G = null; my = null; const tb = $('rows'); tb.textContent = '';
  rows.forEach(([id, n, cut, lost], i) => { const tr = tb.insertRow(); [i === 0 ? '🏆' : gu(i + 1), n, gu(cut), gu(lost)].forEach(v => tr.insertCell().textContent = v); if (id === mySlot) tr.className = 'mine'; });
  $('again').hidden = !isHost; $('bw').textContent = isHost ? '' : (names[0] || 'મિત્ર') + ' ફરી શરૂ કરે તેની રાહ જુઓ…'; show('board'); dhol(); pipudi();
}

// ---- every frame ----
function play(dt, t) {
  music(dt); horn -= dt; if (horn < 0) { pipudi(); horn = 7 + Math.random() * 9; }
  if (view && !isHost) wind = view.wind;
  const hx = HAND[mySlot] * WW, mode = fly(my, hx, dt, t); follow(my, hx, dt);
  const me_ = { t: 'k', life: my.life, x: r2(my.x), y: r2(my.y), a: r2(my.a), z: r2(my.z), up: my.up < 1 ? Math.min(.99, r2(my.up)) : 1, mode, safe: my.safe > 0 ? 1 : 0 };
  if (isHost) { hearKite(G.p[0], me_); judge(dt); if (!G) return; }
  sendT -= dt;
  if (sendT <= 0) {
    sendT = SEND;
    if (isHost) { const s = snapshot(); takeView(s); for (const r of roster) if (r.c && !slow(r.c)) post(r.c, s); } else if (!slow(link)) tell(me_);
  }
  if (isHost && G.left <= 0) {
    const rows = Object.values(G.p).sort((a, b) => b.cut - a.cut || a.lost - b.lost).map(p => [p.id, nameOf(p.id), p.cut, p.lost]);
    tellAll({ t: 'end', rows }); board(rows); return;
  }
  const e = 1 - Math.exp(-14 * dt), list = [];
  for (const k of view?.k.values() || []) {
    if (k.id === mySlot) continue;
    k.x += (k.tx - k.x) * e; k.y += (k.ty - k.y) * e; k.a += (k.ta - k.a) * e; k.z += (k.tz - k.z) * e; list.push(k);
  }
  const mine = strand({ ...my, id: mySlot, mode, hx, hy: BASE }); list.sort((a, b) => b.z - a.z);
  for (const k of list) {
    const line = onScreen(strand(k)); string(line, k.id < 100 ? lineCol(COLS[k.col][0]) : night ? '#dfe6ff88' : '#2b2b2b99', 1.2); if (night && k.up >= 1) tukkal(line);
    if (!(k.safe && Math.floor(t * 7.7) % 2)) drawKite(k, COLS[k.col], nameOf(k.id), t);
  }
  drawMine(my, COLS[mySlot], mine, mode, dt, t);
  for (const [a, b, m, hx_, hy, near] of view?.d || []) {
    const q = P(hx_, hy); if (m < 0) { if (near === mySlot) needSlack(q); continue; }
    if (a === mySlot || b === mySlot) { if (Math.random() < .4) tone(1500 + Math.random() * 900, .04, 'square', .02); fightMeter(q, nameOf(a === mySlot ? b : a), a === mySlot ? m : 1 - m); }
    else for (let j = 0; j < 5; j++) rect(x, j % 2 ? '#fff' : '#ffd54f', q.x + Math.random() * 14 - 7, q.y + Math.random() * 14 - 7, 2.5, 2.5);
  }
  // score and time
  const score = (view?.sc || []).slice().sort((a, b) => b[1] - a[1] || a[2] - b[2]), mineS = score.find(s => s[0] === mySlot);
  drawPads(stick, my.reel); hud(mineS ? mineS[1] : 0, my, view?.left ?? opt.mins * 60);
  x.font = 'bold 12px system-ui'; x.textAlign = 'right';
  score.forEach(([id, cut], i) => { const Y = 100 + i * 18, s = nameOf(id) + '  ' + gu(cut); x.lineWidth = 3; x.strokeStyle = '#000a'; x.strokeText(s, W - 26, Y); x.fillStyle = '#fff'; x.fillText(s, W - 26, Y); disc(x, COLS[id % 6][0], W - 16, Y - 4, 5); });
  if (my.up < 1) climbing();
  if (!isHost && performance.now() - heard > 2500) outline(link?.open ? (names[0] || 'મિત્ર') + ' ના ફોનની રાહ જોવાય છે…' : 'ફરી જોડાય છે…', W / 2, H * .5, 'bold 17px system-ui');
}

home();
$('jn').value = lastName();
