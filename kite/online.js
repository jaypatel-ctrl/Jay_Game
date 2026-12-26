// Online rooms. Phones connect directly to each other with PeerJS (WebRTC), the same way Snow Fight does.
// Each phone flies its own kite, so steering has no delay. The room maker's phone (the host) judges the
// string fights, flies the extra kites, and keeps time and score.
// Everyone sees one shared sky of 400 x 800 units, stretched to fit each screen.
const PREFIX = 'kitepol-', WW = 400, WH = 800, MAX = 6, SEND = 1 / 15;
const HAND = [.2, .6, .4, .1, .7, .5];                 // where each player stands on the terrace
const AWAY = 4000, GONE = 90000, GIVE_UP = 90000;      // ms: kite comes down, player is removed, stop trying to join
const px = v => v * W / WW, py = v => v * H / WH;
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
  const play = !id; $('dh').style.display = $('sg').style.display = play ? 'block' : 'none'; $('lv').hidden = !play || !online;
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
  roster = []; names = {}; G = view = my = online = null; mySlot = -1; isHost = locked = false; phase = 'menu'; hold = dheel = false; msgT = 0;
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
document.addEventListener('visibilitychange', () => { if (document.hidden) { hold = dheel = false; return; } if (phase === 'play') stayAwake(); if (isHost && peer?.disconnected && !peer.destroyed) peer.reconnect(); });
addEventListener('pagehide', e => { if (!e.persisted) { if (isHost) tellAll({ t: 'bye' }); else tell({ t: 'bye' }); } });

// ---- a round, on every phone ----
$('start').onclick = () => {
  if (!isHost || roster.length < 2) return; sound();
  G = { left: opt.mins * 60, p: {}, bots: [], fights: new Map(), duels: [], botId: 100, botT: 0 };
  phase = 'play'; roster.forEach(addPlayer); tellAll({ t: 'go', opt, life: 0 }); spread(); begin(0);
};
const freshKite = life => ({ x: HAND[mySlot] * WW, y: 670, a: 0, z: 1, up: 0, reel: 100, safe: 3, life });
function begin(life) {
  phase = 'play'; run = false; view = null; heard = performance.now(); my = freshKite(life); loose = []; fw = []; hold = dheel = false; msgT = 0;
  if (night !== !!opt.night) night = !!opt.night; size(); beat = 0; beatT = 0; horn = 5; songLabel(); online = play; show(''); pipudi(); stayAwake();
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
  if (k) loose.push({ x: px(k.x), y: py(k.y), a: k.a, cols: COLS[m.l % 6], vx: wind * 3, s: 28 / Math.pow(k.z, .55) });
  if (mineLost) { my = freshKite(m.life); hold = dheel = false; say(m.w >= 100 ? 'તમારી કપાઈ!' : nameOf(m.w) + ' એ કાપી!'); tone(300, .6, 'triangle', .2, 90); }
  else if (m.w === mySlot) { say(m.l >= 100 ? 'કાયપો છે!' : nameOf(m.l) + ' નો પતંગ કાપ્યો!'); dhol(); pipudi(); }
  else if (m.l < 100) say(m.w >= 100 ? nameOf(m.l) + ' ની કપાઈ!' : nameOf(m.w) + ' એ ' + nameOf(m.l) + ' નો કાપ્યો!');
}
function flyMine(dt, t) { // same handling as the one-phone game
  my.safe -= dt; const d = dheel && my.reel > 0;
  if (my.up < 1) {
    my.up = Math.min(1, my.up + dt * (hold ? .2 : .12)); const u = my.up * my.up * (3 - 2 * my.up);
    my.y = 670 + (WH * .42 - 670) * u; my.x = HAND[mySlot] * WW + Math.sin(t * 3) * 16 * (1 - my.up) + wind * u; my.a = Math.sin(t * 5) * .3 * (1 - my.up); my.safe = Math.max(my.safe, .8);
  } else if (d) {
    my.z = Math.min(24, my.z + dt * (hold ? 5.2 : 3.6)); my.reel = Math.max(0, my.reel - 4 * dt);
    const v = (hold ? 190 : 95) / Math.sqrt(my.z) * dt, k = Math.min(1, dt * .35);
    my.x += Math.sin(my.a) * v + wind * dt / Math.sqrt(my.z); my.y -= Math.cos(my.a) * v + 8 * dt; my.x += (WW * .74 - my.x) * k; my.y += (WH * .55 - 150 - my.y) * k;
  } else if (hold) {
    const v = 150 / Math.sqrt(my.z) * dt; my.x += Math.sin(my.a) * v; my.y -= Math.cos(my.a) * v; my.z = Math.max(1, my.z - dt * (.3 + my.z * .08)); my.reel = Math.min(100, my.reel + 9 * dt);
  } else { my.a += 2.1 * dt; my.y += 14 / my.z * dt; my.x += wind * dt / my.z; }
  my.x = Math.max(14, Math.min(WW - 14, my.x)); my.y = Math.max(75, Math.min(WH * .7, my.y));
  return d ? 2 : hold ? 1 : 0;
}

// ---- host: judge the round ----
function addPlayer(r) {
  const old = G.p[r.slot];
  if (old) { old.life++; old.up = 0; old.air = 0; old.at = performance.now(); return; }
  G.p[r.slot] = { id: r.slot, hx: HAND[r.slot] * WW, hy: 730, x: HAND[r.slot] * WW, y: 670, a: 0, z: 1, up: 0, mode: 0, safe: 3, life: 0, tired: [0, 0, 0], air: 0, cut: 0, lost: 0, at: performance.now() };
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
  phase = 'end'; online = null; hold = dheel = false; G = null; my = null; const tb = $('rows'); tb.textContent = '';
  rows.forEach(([id, n, cut, lost], i) => { const tr = tb.insertRow(); [i === 0 ? '🏆' : gu(i + 1), n, gu(cut), gu(lost)].forEach(v => tr.insertCell().textContent = v); if (id === mySlot) tr.style.background = '#ffe08a'; });
  $('again').hidden = !isHost; $('bw').textContent = isHost ? '' : (names[0] || 'મિત્ર') + ' ફરી શરૂ કરે તેની રાહ જુઓ…'; show('board'); dhol(); pipudi();
}

// ---- every frame ----
function outline(s, a, b, font, col = '#fff') { x.font = font; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#000a'; x.strokeText(s, a, b); x.fillStyle = col; x.fillText(s, a, b); }
const tilt = a => Math.atan2(Math.sin(a) * W / WW, Math.cos(a) * H / WH); // the sky is stretched, so point the kite where it really goes
function drawHand(slot, reel) {
  const a = px(HAND[slot] * WW), b = py(730);
  if (slot !== mySlot) { person(x, a, H - 22, 1.9, COLS[slot][0]); label(nameOf(slot), a, H - 6); return; }
  disc(x, '#8a5a3b', a, b + 4, 9); x.strokeStyle = '#8a5a3b'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(a + 34, H + 10); x.lineTo(a + 3, b + 8); x.moveTo(a - 40, H + 10); x.lineTo(a - 30, b + 38); x.stroke(); x.lineCap = 'butt';
  const fx = a - 30, fy = b + 30; rect(x, '#6d3f1f', fx - 20, fy - 3, 40, 6); rect(x, COLS[slot][0], fx - 3 - 10 * reel / 100, fy - 13, 6 + 20 * reel / 100, 26); rect(x, '#8b5a2b', fx - 16, fy - 15, 4, 30); rect(x, '#8b5a2b', fx + 12, fy - 15, 4, 30);
}
function play(dt, t) {
  music(dt); horn -= dt; if (horn < 0) { pipudi(); horn = 7 + Math.random() * 9; }
  if (view && !isHost) wind = view.wind;
  const mode = flyMine(dt, t), me_ = { t: 'k', life: my.life, x: r2(my.x), y: r2(my.y), a: r2(my.a), z: r2(my.z), up: my.up < 1 ? Math.min(.99, r2(my.up)) : 1, mode, safe: my.safe > 0 ? 1 : 0 };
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
  const meK = { ...my, id: mySlot, mode, hx: HAND[mySlot] * WW, hy: 730, col: mySlot }; list.sort((a, b) => b.z - a.z); list.push(meK);
  for (const s of Object.keys(names).map(Number)) if (s !== mySlot && view?.k.has(s)) drawHand(s);
  for (const k of list) {
    const mine = k === meK, line = strand(k).map(q => ({ x: px(q.x), y: py(q.y) }));
    string(line, mine ? '#fff' : k.id < 100 ? (night ? COLS[k.col][0] : shade(COLS[k.col][0], .7)) : night ? '#dfe6ff66' : '#2b2b2b99');
    if (night && k.up >= 1) tukkal(line);
    if ((mine ? my.safe > 0 : k.safe) && Math.floor(t * 7.7) % 2) continue;
    const s = (k.id < 100 ? 30 : 26) / Math.pow(k.z, .55), at = { x: px(k.x), y: py(k.y), a: tilt(k.a) }; kite(at, COLS[k.col], s);
    label(mine ? 'તમે' : nameOf(k.id), at.x, at.y + s * 1.4 + 12);
  }
  drawHand(mySlot, my.reel);
  for (const [a, b, m, hx, hy, near] of view?.d || []) {
    const mineIn = a === mySlot || b === mySlot, X = px(hx), Y = py(hy);
    if (m < 0) { if (near === mySlot) outline('ઢીલ આપો!', X, Y - 8, 'bold 12px system-ui'); continue; }
    for (let j = 0; j < 5; j++) rect(x, j % 2 ? '#fff' : '#ffd54f', X + Math.random() * 14 - 7, Y + Math.random() * 14 - 7, 2.5, 2.5);
    if (!mineIn) continue;
    if (Math.random() < .4) tone(1500 + Math.random() * 900, .04, 'square', .02);
    const mm = a === mySlot ? m : 1 - m, bx = Math.max(56, Math.min(W - 56, X)); // green = you are winning
    rect(x, '#0009', bx - 52, Y - 38, 104, 25); rect(x, mm > .5 ? '#4cd964' : '#ff453a', bx - 48, Y - 20, 96 * mm, 5);
    x.fillStyle = '#fff'; x.font = 'bold 12px system-ui'; x.textAlign = 'center'; x.fillText('પેચ! ' + nameOf(a === mySlot ? b : a), bx, Y - 25);
  }
  // score and time
  const score = (view?.sc || []).slice().sort((a, b) => b[1] - a[1] || a[2] - b[2]), mineS = score.find(s => s[0] === mySlot), sec = Math.max(0, Math.ceil(view?.left ?? opt.mins * 60));
  rect(x, '#0006', 8, 8, W - 16, 30); x.fillStyle = '#fff'; x.font = 'bold 14px system-ui'; x.textAlign = 'left';
  x.fillText('કાપી: ' + gu(mineS ? mineS[1] : 0) + '  ફીરકી: ' + gu(my.reel | 0) + '%', 16, 28); x.textAlign = 'right'; x.fillText('⏱ ' + gu((sec / 60 | 0) + ':' + String(sec % 60).padStart(2, '0')) + '  પવન ' + (wind > 0 ? '→' : '←'), W - 16, 28);
  x.textAlign = 'left'; x.fillText('દૂર: ' + gu(my.z * 100 | 0) + ' મી', 16, 58);
  x.font = 'bold 12px system-ui'; x.textAlign = 'right';
  score.forEach(([id, cut], i) => { const Y = 100 + i * 18, s = nameOf(id) + '  ' + gu(cut); x.lineWidth = 3; x.strokeStyle = '#000a'; x.strokeText(s, W - 26, Y); x.fillStyle = '#fff'; x.fillText(s, W - 26, Y); disc(x, COLS[id % 6][0], W - 16, Y - 4, 5); });
  if (my.up < 1) outline('પતંગ ચગે છે… દબાવો તો ઠુમકા', W / 2, H * .3 + 34, 'bold 17px system-ui');
  if (!isHost && performance.now() - heard > 2500) outline(link?.open ? (names[0] || 'મિત્ર') + ' ના ફોનની રાહ જોવાય છે…' : 'ફરી જોડાય છે…', W / 2, H * .5, 'bold 17px system-ui');
}

home();
$('jn').value = lastName();
