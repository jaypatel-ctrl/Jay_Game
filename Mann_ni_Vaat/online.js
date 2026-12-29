// Online rooms. Phones connect to the room maker's phone (the host) with PeerJS (WebRTC), the same way the kite and snow games do.
// The host runs the round with rules.js. Each phone picks and keeps its own secret; the other one gets only a fingerprint until the round ends (lock.js).
// What the screen shows is in screen.js: it reads the variables below, and online.js calls draw() and goHome().
const PREFIX = 'mannivaat-', GONE = 40000, GIVE_UP = 90000, GIVE_UP_PLAYING = 900000; // ms: phone counts as gone, stop trying to join, stop trying to come back
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => Array.from({ length: CODE }, () => LETTERS[randomBelow(23)]).join(''); // 41 million million codes
const clean = (n, most = 14) => (typeof n === 'string' ? n : '').slice(0, 200).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, most); // the last two ranges flip text direction
const keep = (store, key, v) => { try { if (v === null) store.removeItem(key); else store.setItem(key, JSON.stringify(v)); } catch {} };
const kept = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch { return null; } };

let peer = null, link = null, isHost = false, code = '', attempt = 0, joinTimer = 0, joinStart = 0, heard = 0;
let phase = 'menu';   // menu, lobby or game
let people = [];      // every phone, for the lobby: { id, name, wins, friends: names this player typed }
let myId = -1, view = null, trouble = ''; // trouble: a key from text.js while the connection is down
let opt = { cat: 'any' };
let typed = [];       // the friends' names typed on this phone, shown to the other player in the room
// host only
let roster = [], nextId = 0; // { id, name, token, c: connection, on, seen, seat, wins, friends }
let solo = false, botTimer = 0; // solo: the other player is the computer in bot.js, on this phone
let G = null, locked = false, past = { r: 0, cat: '', used: {} };

const post = (c, m) => { if (c?.open && c.say) c.say(m); }; // encrypted, see lock.js
const newPeer = id => id ? new Peer(id, window.PEER_OPTS || {}) : new Peer(window.PEER_OPTS || {});

function leave() {
  clearTimeout(joinTimer); attempt++;
  clearTimeout(botTimer);
  if (solo) solo = false; else if (isHost) { for (const r of roster) post(r.c, { t: 'bye' }); keep(localStorage, 'vaatRoom', null); keep(sessionStorage, 'vaatHost', null); } else post(link, { t: 'bye' });
  keep(sessionStorage, 'vaatJoin', null);
  const old = peer; peer = link = null; if (old) setTimeout(() => old.destroy(), 150); // let the goodbye go out first
  roster = []; people = []; G = view = null; myId = -1; isHost = locked = false; phase = 'menu'; trouble = ''; opt = { cat: 'any' }; typed = []; past = { r: 0, cat: '', used: {} };
}

// ---- host: open a room ----
async function createRoom(name, saved, tries = 0) { // saved: a game that was cut off when the host's page closed
  clearTimeout(joinTimer); peer?.destroy(); isHost = true;
  const mine = ++attempt, room = saved ? saved.code : newCode(); let p = null;
  const fail = () => { if (mine !== attempt || phase !== 'menu') return; attempt++; peer = null; p?.destroy(); isHost = false; goHome('noRoom', saved ? 'home' : 'make'); };
  joinTimer = setTimeout(fail, 20000); let keys; try { keys = await roomKeys(room); } catch { return fail(); } if (mine !== attempt || phase !== 'menu') return;
  p = peer = newPeer(PREFIX + keys.address);
  p.on('open', () => {
    if (mine !== attempt || phase !== 'menu') return; clearTimeout(joinTimer); code = room;
    if (saved) {
      ({ roster, nextId, G, locked, opt, past } = saved); roster.forEach(r => { r.c = null; r.on = r.id === 0; r.seen = Date.now(); });
    } else { roster = [{ id: 0, name, token: '', c: null, on: true, seen: 0, seat: -1, wins: 0, friends: [] }]; nextId = 1; }
    myId = 0; keep(sessionStorage, 'vaatHost', code); step();
  });
  p.on('error', e => {
    if (mine !== attempt || phase !== 'menu') return; clearTimeout(joinTimer);
    // after a reload the old address can stay taken for a little while
    if (e.type === 'unavailable-id' && tries < (saved ? 20 : 5)) { p.destroy(); joinTimer = setTimeout(() => createRoom(name, saved, tries + 1), saved ? 3000 : 0); } else fail();
  });
  p.on('connection', c => { if (mine === attempt) welcome(c, keys.base); else c.close(); });
  p.on('call', c => c.close()); // the game never uses voice or video
}
const savedRoom = () => { const s = kept(localStorage, 'vaatRoom'); return s && s.G?.id && s.code?.length === CODE && Date.now() - s.at < 6 * 3600e3 ? s : null; };
function saveRoom() { if (G) keep(localStorage, 'vaatRoom', { at: Date.now(), code, nextId, G, locked, opt, past, roster: roster.map(r => ({ ...r, c: null })) }); else keep(localStorage, 'vaatRoom', null); }

const waiting = new Set(); // connections that have not joined yet
let left = ''; // who chose to leave, shown in the lobby
function welcome(c, base) {
  if (c.serialization !== 'json' || waiting.size >= 15) { c.close(); return; }
  waiting.add(c); const late = setTimeout(() => { waiting.delete(c); c.close(); }, 20000), settle = () => { clearTimeout(late); waiting.delete(c); };
  let who = null, second = 0, count = 0;
  const gone = said => {
    settle(); const r = who; who = null; if (!r || r.c !== c) return;
    r.on = false; r.c = null; // during a round a dropped phone keeps its place and can come back
    if (!G || said === true) { roster = roster.filter(q => q !== r); G = null; if (said === true) { left = r.name; past.r = 0; roster.forEach(q => q.wins = 0); } }
    step();
  };
  c.on('data', () => { // counted before anything is opened
    const s = Math.floor(Date.now() / 1000); if (s !== second) { second = s; count = 0; }
    if (++count > 40) { if (count > 1000) { gone(); c.close(); } return; } // a phone sends only a few small messages a second
  });
  secure(c, base, true, m => {
    if (!isHost || !c.open) return;
    if (m.t === 'join' && !who) {
      const key = typeof m.token === 'string' ? m.token.slice(0, 64) : '';
      let r = roster.find(q => q.id && key && q.token === key);
      if (r) { const old = r.c; r.c = c; if (old) { post(old, { t: 'no', why: 'other' }); setTimeout(() => old.close(), 500); } }
      else {
        const why = locked ? 'locked' : roster.length >= MAX_PLAYERS ? 'full' : '';
        if (why) { settle(); post(c, { t: 'no', why }); setTimeout(() => c.close(), 500); return; }
        const base = clean(m.name) || '?'; let name = base; for (let i = 2; roster.some(q => q.name === name); i++) name = base.slice(0, 11) + ' ' + i;
        r = { id: nextId++, name, token: key, c, seat: -1, wins: 0, friends: [] }; roster.push(r); left = '';
      }
      r.on = true; r.seen = Date.now(); who = r; settle(); post(c, { t: 'you', id: r.id }); step();
    } else if (who && who.c === c) {
      who.seen = Date.now();
      if (m.t === 'bye') { gone(true); c.close(); }
      else if (m.t === 'act' && G && who.seat >= 0) act(who.seat, m);
      else if (m.t === 'names') { who.friends = okNames(m.v); step(); }
    }
  }, () => { gone(); c.close(); });
  c.on('close', gone); c.on('error', gone);
}
function kick(id) { // the room locks too, or the same person could walk straight back in with the code
  const r = roster.find(q => q.id === id), c = r?.c; if (!isHost || !id || !r) return;
  locked = true; roster = roster.filter(q => q !== r); r.c = null; G = null; past.r = 0; roster.forEach(q => q.wins = 0);
  if (c) { post(c, { t: 'no', why: 'kicked' }); setTimeout(() => c.close(), 500); }
  step();
}
// ---- host: run the game ----
async function startGame() { // the first round, and every next one
  if (!isHost || G && G.ph !== 'end' || roster.length < 2) return;
  roster.forEach((r, i) => { r.seat = i; }); 
  const g = newRound(roster.map(r => r.name), opt.cat, allFriends(roster), past, solo), was = G;
  if (!solo) { g.salt = hex(random(16)); g.com = [await fingerprint(g.id, 0, g.sec[0], g.salt), '']; if (G !== was || roster.length < 2) return; }
  G = g; step();
}
function toLobby() { if (!isHost) return; G = null; roster = roster.filter(r => r.on); roster.forEach(r => r.seat = -1); step(); }
function setCat(c) { if (isHost && CATS.includes(c)) { opt.cat = c; step(); } }
async function act(seat, m) { // m.r and m.n: the round and move the phone was looking at, so a move sent twice counts once
  if (!G) return; const g = G, on = m.r === g.r && m.n === g.n; let v = m.v;
  if (m.k === 'open') { // the friend's secret at the end of the round: does it fit the fingerprint from the start?
    if (!on || seat !== 1 || g.ph !== 'open' || !okSecret(g, v?.s) || typeof v.salt !== 'string') return;
    const same = await fingerprint(g.id, 1, v.s, v.salt.slice(0, 64)) === g.com[1]; if (G !== g || g.ph !== 'open') return; v = { s: v.s, same };
  }
  const ok = m.r === G.r && (m.k === 'flag' || m.n === G.n) && move(G, seat, m.k, v);
  if (!ok) return tell(roster.find(r => r.seat === seat)); // the phone was behind: show it the real game again
  G.n++; if (G.ph === 'end' && m.k !== 'flag') roster.forEach(r => r.wins += G.won[r.seat] || 0); step();
}
function tell(r) {
  if (!r || solo && r.id) return;
  const m = G ? { t: 'view', v: { ...viewFor(G, r.seat), wins: roster.map(q => q.wins), off: roster.map(q => q.on ? 0 : 1) } }
    : { t: 'room', people: roster.map(q => ({ id: q.id, name: q.name, wins: q.wins, friends: q.friends })), opt };
  if (r.id) post(r.c, m); else hear(structuredClone(m));
}
function step() { // after every change: save and tell everyone
  if (!isHost) return; if (!solo) saveRoom(); roster.slice().forEach(tell); clearTimeout(botTimer);
  if (solo && G && G.ph !== 'end' && (G.ph === 'answer' ? G.turn === 0 : G.turn === 1)) botTimer = setTimeout(() => { // the computer's move, after a moment of thinking
    const [k, v] = G.ph === 'answer' ? ['ans', botAnswer(G, 1, G.log[G.log.length - 1].q)] : botMove(G, 1); act(1, { r: G.r, n: G.n, k, v });
  }, G.ph === 'answer' ? 1100 : 1900);
}
function playAlone(name, computer) {
  isHost = solo = true; myId = 0; code = ''; left = '';
  roster = [name, computer].map((name, id) => ({ id, name, token: '', c: null, on: true, seen: 0, seat: -1, wins: 0, friends: [] })); nextId = 2; step();
}

// ---- the friends list: both players type names, and the secrets come from all of them ----
const same = n => n.normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
function okNames(v) { const out = []; for (const n of Array.isArray(v) ? v.slice(0, MAX_FRIENDS) : []) { const c = clean(n, 20); if (c && !out.some(o => same(o) === same(c))) out.push(c); } return out; }
const allFriends = list => list.flatMap(p => p.friends).filter((n, i, a) => a.findIndex(o => same(o) === same(n)) === i);
function setFriends(list) {
  typed = okNames(list); if (typed.length) keep(localStorage, 'vaatFriends', typed); // on this phone only, offered again next time
  if (isHost) { roster[0].friends = typed; step(); } else post(link, { t: 'names', v: typed });
}

// ---- guest: join a room, and come back after a dropped connection ----
function joinRoom(name, room) {
  leave(); code = room; joinStart = Date.now(); keep(sessionStorage, 'vaatJoin', { name, code }); dial(name);
}
function seatToken() { // lets a player come back to the same cards; a new one for every room, so one host cannot use it in another room
  let s = kept(localStorage, 'vaatSeat');
  if (s?.code !== code) keep(localStorage, 'vaatSeat', s = { code, token: Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-') });
  return s.token;
}
async function dial(name) {
  const mine = ++attempt; let over = false; clearTimeout(joinTimer);
  peer?.destroy(); link = null; const keys = await roomKeys(code); if (mine !== attempt) return; const p = peer = newPeer(); done = '';
  const again = why => { // the room maker may be in WhatsApp sending the link, so keep trying for a while
    if (mine !== attempt || over) return; over = true; clearTimeout(joinTimer); link = null;
    const lost = why === 'peer-unavailable';
    if (Date.now() - joinStart > (phase === 'menu' ? GIVE_UP : GIVE_UP_PLAYING)) { const back = phase === 'menu' ? 'join' : 'home'; leave(); return goHome(lost ? 'notFound' : 'noLink', back); }
    trouble = lost ? 'seeking' : 'again'; draw(); joinTimer = setTimeout(() => dial(name), 2500);
  };
  joinTimer = setTimeout(() => again('timeout'), 14000);
  p.on('error', e => { if (!link?.open || e.type === 'peer-unavailable') again(e.type); });
  p.on('open', () => {
    if (mine !== attempt || link) return;
    const c = link = p.connect(PREFIX + keys.address, { reliable: true, serialization: 'json' });
    c.on('close', () => { if (mine === attempt && !over) { if (phase !== 'menu') joinStart = Date.now(); again('closed'); } });
    secure(c, keys.base, false, m => {
      if (mine !== attempt) return;
      heard = Date.now(); if (m.t === 'you') { clearTimeout(joinTimer); trouble = ''; if (typed.length) post(c, { t: 'names', v: typed }); } hear(m);
    }, () => { c.close(); again('closed'); });
    c.on('open', () => post(c, { t: 'join', name, token: seatToken() }));
  });
}

// Another phone sent this, so only well-formed values are used. A faulty or altered game must not break this one.
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, bit = v => v ? 1 : 0;
function okEntry(g, e) {
  if (!e || typeof e !== 'object' || !int(e.s, 0, 1)) return null;
  if (e.k === 'give') return { k: 'give', s: e.s };
  if (e.k === 'guess') return okSecret(g, e.v) ? { k: 'guess', s: e.s, v: e.v, ok: e.ok === -1 ? -1 : bit(e.ok) } : null;
  const q = e.k === 'ask' && int(e.a, -1, 3) && okQuestion(g, e.q); return q ? { k: 'ask', s: e.s, q, a: e.a, said: e.a === 3 ? clean(e.said, SAY_MOST) || '…' : '', lie: bit(e.lie) } : null;
}
function okView(v) {
  if (!v || typeof v !== 'object') return null;
  const two = (a, f) => Array.isArray(a) && a.length === 2 && a.every(f), flag = x => int(x, 0, 1);
  if (!int(v.r, 1, 1e6) || !int(v.n, 0, 1e6) || !['seal', 'ask', 'answer', 'last', 'check', 'open', 'end'].includes(v.ph) || !/^[0-9a-f]{24}$/.test(v.id) || !flag(v.turn) || !flag(v.me) || v.cat === 'any' || !CATS.includes(v.cat)) return null;
  if (WORDS[v.cat] ? !Object.hasOwn(WORDS[v.cat], v.kind) : v.kind !== '') return null;
  if (!two(v.names, n => typeof n === 'string') || !two(v.won, flag) || !two(v.off, flag) || !two(v.wins, x => int(x, 0, 1e6)) || !Array.isArray(v.log) || v.log.length > LOG_MOST) return null;
  const g = { id: v.id, r: v.r, n: v.n, ph: v.ph, turn: v.turn, me: v.me, cat: v.cat, kind: v.kind, names: v.names.map(n => clean(n) || '?'), won: v.won, off: v.off, wins: v.wins, sec: v.sec };
  g.friends = v.cat === 'friends' && Array.isArray(v.friends) ? v.friends.slice(0, 2 * MAX_FRIENDS).map(n => clean(n, 20) || '?') : [];
  if (!two(v.sec, x => x === -1 || okSecret(g, x)) || v.ph === 'end' && v.sec.includes(-1)) return null;
  g.foul = Array.isArray(v.foul) ? [bit(v.foul[0]), bit(v.foul[1])] : [0, 0];
  g.com = !isHost && typeof v.com?.[0] === 'string' ? v.com[0].slice(0, 64) : ''; g.salt = typeof v.salt === 'string' ? v.salt.slice(0, 64) : '';
  g.log = v.log.map(e => okEntry(g, e)); const last = g.log[g.log.length - 1];
  return g.log.includes(null) || v.ph === 'answer' && last?.k !== 'ask' || v.ph === 'check' && last?.k !== 'guess' ? null : g;
}
function hear(m) {
  if (m.t === 'you') { if (int(m.id, 1, 1e9)) myId = m.id; }
  else if (m.t === 'no') { const why = ['locked', 'full', 'kicked', 'other'].includes(m.why) ? m.why : 'closed'; leave(); goHome(why); }
  else if (m.t === 'bye') { leave(); goHome('closed'); }
  else if (m.t === 'room' && Array.isArray(m.people)) {
    people = m.people.slice(0, MAX_PLAYERS).filter(p => p && int(p.id, 0, 1e9)).map(p => ({ id: p.id, name: clean(p.name) || '?', wins: int(p.wins, 0, 1e6) ? p.wins : 0, friends: okNames(p.friends) }));
    opt = { cat: CATS.includes(m.opt?.cat) ? m.opt.cat : 'any' };
    phase = 'lobby'; view = null; draw();
  } else if (m.t === 'view') { const v = okView(m.v); if (v) { if (!isHost) mySecret(v); const old = view; view = v; phase = 'game'; draw(old); if (!isHost) duty(v); } }
}

// ---- guest: this phone keeps its own secret ----
let done = ''; // the last step done by itself, so it is not done twice
const own = () => kept(localStorage, 'vaatMine'); // { id: the round, s: my secret, salt, com: the room maker's fingerprint }
function mySecret(v) { const m = own(); if (m?.id === v.id && okSecret(v, m.s)) v.sec[v.me] = m.s; }
async function duty(v) { // what this phone does without asking the player
  if (v.me !== 1 || v.ph === 'end') { if (v.ph === 'end') checkMaker(v); return; }
  const key = v.id + v.n; if (done === key || !['seal', 'check', 'open'].includes(v.ph)) return; done = key;
  let m = own(); const act = (k, x) => post(link, { t: 'act', k, v: x, r: v.r, n: v.n });
  if (v.ph === 'seal') {
    if (m?.id !== v.id) keep(localStorage, 'vaatMine', m = { id: v.id, s: pickSecret(v.cat, v.kind, v.friends, past), salt: hex(random(16)), com: v.com });
    act('seal', await fingerprint(v.id, 1, m.s, m.salt));
  } else if (m?.id !== v.id) return; // the secret is gone: only a new round helps
  else if (v.ph === 'check') act('check', v.log[v.log.length - 1].v === m.s ? 1 : 0);
  else act('open', { s: m.s, salt: m.salt });
}
async function checkMaker(v) { // did the room maker's secret stay the same, and was every guess of mine judged right?
  const m = own(); if (m?.id !== v.id) return;
  const same = await fingerprint(v.id, 0, v.sec[0], v.salt) === m.com && v.log.every(e => e.k !== 'guess' || e.s !== 1 || e.ok === (e.v === v.sec[0] ? 1 : 0));
  if (!same && view?.id === v.id) { view.foul[0] = 1; draw(); }
}
function send(k, v) { // my question, answer, guess or mark
  const m = { t: 'act', k, v, r: view.r, n: view.n }; if (isHost) { if (G) act(0, m); } else post(link, m);
}

setInterval(() => {
  if (phase === 'menu') return; const now = Date.now();
  if (isHost) {
    if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); // stay findable
    for (const r of roster) if (r.c) { if (now - r.seen > GONE) r.c.close(); else post(r.c, { t: 'hi' }); }
  } else if (link?.open) { post(link, { t: 'hi' }); if (now - heard > GONE) link.close(); }
}, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  for (const r of roster) r.seen = Date.now(); heard = Date.now(); // this phone was asleep, so give the others time to be heard again
  if (isHost && peer?.disconnected && !peer.destroyed) peer.reconnect();
});
