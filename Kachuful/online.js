// Online rooms. Phones connect to the room maker's phone (the host) with PeerJS (WebRTC), the same way the kite and snow games do.
// The host shuffles, checks every move against rules.js, and sends each phone only its own cards.
// What the screen shows is in screen.js: it reads the variables below, and online.js calls draw() and goHome().
const BOT = '🤖 ', LONGEST = 14 + BOT.length; // a computer player's name always starts with the robot
const PREFIX = 'kachuful-', GONE = 40000, GIVE_UP = 90000, GIVE_UP_PLAYING = 900000; // ms: phone counts as gone, stop trying to join, stop trying to come back
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => Array.from({ length: 6 }, () => LETTERS[randomBelow(23)]).join(''); // 148 million codes, so a stranger cannot guess one
const clean = (n, most = 14) => (typeof n === 'string' ? n : '').slice(0, 200).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, most); // the last two ranges flip text direction
const keep = (store, key, v) => { try { if (v === null) store.removeItem(key); else store.setItem(key, JSON.stringify(v)); } catch {} };
const kept = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch { return null; } };

let peer = null, link = null, isHost = false, code = '', attempt = 0, joinTimer = 0, joinStart = 0, heard = 0;
let phase = 'menu';   // menu, lobby or game
let people = [];      // every phone, for the lobby: { id, name, bot }
let myId = -1, view = null, trouble = ''; // trouble: a key from text.js while the connection is down
let opt = { peak: MAX_CARDS, down: 1, score: 0, hook: 1 };
// host only
let roster = [], nextId = 0; // { id, name, token, c: connection, on, seen, bot, seat, skipped }
let G = null, locked = false, stepTimer = 0, turnAt = 0;

const post = (c, m) => { try { if (c?.open) c.send(m); } catch {} };
const newPeer = id => id ? new Peer(id, window.PEER_OPTS || {}) : new Peer(window.PEER_OPTS || {});

function leave() {
  clearTimeout(joinTimer); clearTimeout(stepTimer); attempt++;
  if (isHost) { for (const r of roster) post(r.c, { t: 'bye' }); keep(localStorage, 'kachufulRoom', null); keep(sessionStorage, 'kachufulHost', null); } else post(link, { t: 'bye' });
  keep(sessionStorage, 'kachufulJoin', null);
  const old = peer; peer = link = null; if (old) setTimeout(() => old.destroy(), 150); // let the goodbye go out first
  roster = []; people = []; G = view = null; myId = -1; isHost = locked = false; phase = 'menu'; trouble = '';
}

// ---- host: open a room ----
function createRoom(name, saved, tries = 0) { // saved: a game that was cut off when the host's page closed
  clearTimeout(joinTimer); peer?.destroy(); isHost = true;
  const mine = ++attempt, room = saved ? saved.code : newCode(), p = peer = newPeer(PREFIX + room);
  const fail = () => { if (mine !== attempt || phase !== 'menu') return; attempt++; peer = null; p.destroy(); isHost = false; goHome('noRoom', saved ? 'home' : 'make'); };
  joinTimer = setTimeout(fail, 15000);
  p.on('open', () => {
    if (mine !== attempt || phase !== 'menu') return; clearTimeout(joinTimer); code = room;
    if (saved) {
      ({ roster, nextId, G, locked, opt } = saved); roster.forEach(r => { r.c = null; r.on = !!r.bot || r.id === 0; r.seen = Date.now(); });
    } else { roster = [{ id: 0, name, token: '', c: null, on: true, seen: 0, seat: -1 }]; nextId = 1; }
    myId = 0; keep(sessionStorage, 'kachufulHost', code); step();
  });
  p.on('error', e => {
    if (mine !== attempt || phase !== 'menu') return; clearTimeout(joinTimer);
    // after a reload the old address can stay taken for a little while
    if (e.type === 'unavailable-id' && tries < (saved ? 20 : 5)) { p.destroy(); joinTimer = setTimeout(() => createRoom(name, saved, tries + 1), saved ? 3000 : 0); } else fail();
  });
  p.on('connection', c => { if (mine === attempt) welcome(c); else c.close(); });
  p.on('call', c => c.close()); // the game never uses voice or video
}
const savedRoom = () => { const s = kept(localStorage, 'kachufulRoom'); return s && s.G && Date.now() - s.at < 6 * 3600e3 ? s : null; };
function saveRoom() { if (G) keep(localStorage, 'kachufulRoom', { at: Date.now(), code, nextId, G, locked, opt, roster: roster.map(r => ({ ...r, c: null })) }); else keep(localStorage, 'kachufulRoom', null); }

const waiting = new Set(); // connections that have not joined yet
function welcome(c) {
  if (c.serialization !== 'json' || waiting.size >= 15) { c.close(); return; }
  waiting.add(c); const late = setTimeout(() => { waiting.delete(c); c.close(); }, 20000), settle = () => { clearTimeout(late); waiting.delete(c); };
  let who = null, second = 0, count = 0;
  const gone = said => {
    settle(); const r = who; who = null; if (!r || r.c !== c) return;
    r.on = false; r.c = null; r.skipped = said === true; // someone who chose to leave is not waited for
    if (!G || r.seat < 0) roster = roster.filter(q => q !== r);
    step();
  };
  c.on('data', m => {
    const s = Math.floor(Date.now() / 1000); if (s !== second) { second = s; count = 0; }
    if (++count > 40) { if (count > 1000) { gone(); c.close(); } return; } // a phone sends only a few small messages a second
    if (!m || typeof m !== 'object' || !isHost) return;
    if (m.t === 'join' && !who) {
      const key = typeof m.token === 'string' ? m.token.slice(0, 64) : '';
      let r = roster.find(q => q.id && !q.bot && key && q.token === key);
      if (r) { const old = r.c; r.c = c; if (old) { post(old, { t: 'no', why: 'other' }); setTimeout(() => old.close(), 500); } }
      else {
        const why = locked ? 'locked' : roster.length >= MAX_PLAYERS ? 'full' : '';
        if (why) { settle(); post(c, { t: 'no', why }); setTimeout(() => c.close(), 500); return; }
        const base = clean(m.name) || '?'; let name = base; for (let i = 2; roster.some(q => q.name === name); i++) name = base.slice(0, 11) + ' ' + i;
        r = { id: nextId++, name, token: key, c, seat: -1 }; roster.push(r);
      }
      r.on = true; r.skipped = false; r.seen = Date.now(); who = r; settle(); post(c, { t: 'you', id: r.id }); step();
    } else if (who && who.c === c) {
      who.seen = Date.now();
      if (m.t === 'bye') { gone(true); c.close(); }
      else if (m.t === 'act' && G && who.seat >= 0) act(who.seat, m); // m.r: the round the phone was looking at
    }
  });
  c.on('close', gone); c.on('error', gone);
}
function kick(id) { // the room locks too, or the same person could walk straight back in with the code
  const r = roster.find(q => q.id === id), c = r?.c; if (!isHost || !id || !r) return;
  if (!r.bot) locked = true; roster = roster.filter(q => q !== r); r.c = null; // during a game the computer plays the empty seat
  if (c) { post(c, { t: 'no', why: 'kicked' }); setTimeout(() => c.close(), 500); }
  step();
}
function addBot() {
  if (roster.length >= MAX_PLAYERS) return;
  let no = 1; while (roster.some(r => r.no === no)) no++;
  roster.push({ id: nextId++, no, called: '', name: BOT + no, bot: true, on: true, seat: -1 }); step();
}
const botName = id => roster.find(r => r.id === id)?.called || '';
function renameBot(id, typed) { // a friend's name for a computer player; without one it keeps its number
  const r = roster.find(q => q.id === id && q.bot); if (!r || G) return;
  r.called = clean(typed); r.name = BOT + (r.called || r.no); roster.forEach(q => { if (q.id) tell(q); }); // this phone is not drawn again while its owner is typing
}

// ---- host: run the game ----
function startGame() {
  if (!isHost || G || roster.length < 2) return;
  roster.forEach((r, i) => { r.seat = i; r.skipped = false; }); G = newGame(roster.map(r => r.name), opt); step();
}
function toLobby() { G = null; roster = roster.filter(r => r.on); roster.forEach(r => r.seat = -1); step(); }
function act(seat, m) {
  const ok = m.r === G.r && (m.k === 'bid' ? placeBid(G, seat, m.v) : m.k === 'card' ? playCard(G, seat, m.v) : false);
  if (ok) step(); else tell(roster.find(r => r.seat === seat)); // the phone was behind: show it the real table again
}
function autoPlay() { const s = G.turn; if (G.ph === 'bid') placeBid(G, s, autoBid(G, s)); else if (G.ph === 'play') playCard(G, s, autoCard(G, s)); step(); }
function nextRound() { if (isHost && G?.ph === 'score') { deal(G); step(); } }
const who = seat => roster.find(r => r.seat === seat);
function tell(r) {
  if (!r || r.bot) return;
  const m = G ? { t: 'view', v: { ...viewFor(G, r.seat), off: G.names.map((_, s) => who(s)?.on ? 0 : 1) } } : { t: 'room', people: roster.map(q => ({ id: q.id, name: q.name, bot: q.bot ? 1 : 0 })), opt };
  if (r.id) post(r.c, m); else hear(structuredClone(m));
}
function step() { // after every change: tell everyone, save, and plan what happens by itself
  clearTimeout(stepTimer); if (!isHost) return;
  saveRoom(); roster.slice().forEach(tell); if (!G) return;
  const after = (ms, f) => stepTimer = setTimeout(f, ms);
  if (G.ph === 'trick') after(2300, () => { finishTrick(G); step(); });
  else if (G.ph === 'score') after(15000, nextRound);
  else if (G.ph !== 'end') {
    const r = who(G.turn); turnAt = Date.now();
    if (!r || r.bot) after(1000, autoPlay);
    else if (!r.on) after(r.skipped ? 1500 : 45000, () => { r.skipped = true; autoPlay(); }); // waits once for a dropped phone, then keeps the game moving until it is back
  }
}

// ---- guest: join a room, and come back after a dropped connection ----
function joinRoom(name, room) {
  leave(); code = room; joinStart = Date.now(); keep(sessionStorage, 'kachufulJoin', { name, code }); dial(name);
}
function seatToken() { // lets a player come back to the same cards; a new one for every room, so one host cannot use it in another room
  let s = kept(localStorage, 'kachufulSeat');
  if (s?.code !== code) keep(localStorage, 'kachufulSeat', s = { code, token: Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-') });
  return s.token;
}
function dial(name) {
  const mine = ++attempt; let over = false; clearTimeout(joinTimer);
  peer?.destroy(); link = null; const p = peer = newPeer();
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
    const c = link = p.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    c.on('open', () => post(c, { t: 'join', name, token: seatToken() }));
    c.on('close', () => { if (mine === attempt && !over) { if (phase !== 'menu') joinStart = Date.now(); again('closed'); } });
    c.on('data', m => {
      if (mine !== attempt || !m || typeof m !== 'object') return;
      heard = Date.now(); if (m.t === 'you') { clearTimeout(joinTimer); trouble = ''; } hear(m);
    });
  });
}

// Another phone sent this, so only well-formed values are used. A faulty or altered game must not break this one.
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, bit = v => v ? 1 : 0;
function okView(v) {
  if (!v || typeof v !== 'object' || !Array.isArray(v.names) || !int(v.names.length, 2, MAX_PLAYERS)) return null;
  const N = v.names.length, all = (a, lo, hi, n = N) => Array.isArray(a) && a.length === n && a.every(x => int(x, lo, hi)), card = c => int(c, 0, 51), big = 1e6;
  const good = ['bid', 'play', 'trick', 'score', 'end'].includes(v.ph) && int(v.me, -1, N - 1) && int(v.tot, 1, 2 * MAX_CARDS) && int(v.r, 0, v.tot - 1) && int(v.n, 1, MAX_CARDS) && int(v.trump, 0, 3)
    && int(v.dealer, 0, N - 1) && int(v.turn, 0, N - 1) && int(v.win, -1, N - 1) && int(v.ban, -1, MAX_CARDS) && all(v.bids, -1, MAX_CARDS) && all(v.won, 0, MAX_CARDS) && all(v.pts, 0, big) && all(v.off, 0, 1)
    && Array.isArray(v.hand) && v.hand.length <= v.n && v.hand.every(card) && Array.isArray(v.trick) && v.trick.length <= N && v.trick.every(t => Array.isArray(t) && int(t[0], 0, N - 1) && card(t[1]))
    && Array.isArray(v.hist) && v.hist.length <= v.tot && v.hist.every(h => Array.isArray(h) && int(h[0], 1, MAX_CARDS) && all(h[1], 0, MAX_CARDS) && all(h[2], 0, MAX_CARDS) && all(h[3], 0, big)) && (v.ph !== 'score' && v.ph !== 'end' || v.hist.length);
  return good ? { ...v, opt: { score: bit(v.opt?.score) }, names: v.names.map(n => clean(n, LONGEST) || '?') } : null;
}
function hear(m) {
  if (m.t === 'you') { if (int(m.id, 1, 1e9)) myId = m.id; }
  else if (m.t === 'no') { const why = ['locked', 'full', 'kicked', 'other'].includes(m.why) ? m.why : 'closed'; leave(); goHome(why); }
  else if (m.t === 'bye') { leave(); goHome('closed'); }
  else if (m.t === 'room' && Array.isArray(m.people)) {
    people = m.people.slice(0, MAX_PLAYERS).filter(p => p && int(p.id, 0, 1e9)).map(p => ({ id: p.id, name: clean(p.name, LONGEST) || '?', bot: bit(p.bot) }));
    if (!isHost) opt = { peak: int(m.opt?.peak, 1, MAX_CARDS) ? m.opt.peak : MAX_CARDS, down: bit(m.opt?.down), score: bit(m.opt?.score), hook: bit(m.opt?.hook) };
    phase = 'lobby'; view = null; draw();
  } else if (m.t === 'view') { const v = okView(m.v); if (v) { const old = view; view = v; phase = 'game'; draw(old); } }
}
function send(k, v) { // my bid or my card
  if (isHost) { if (G) act(0, { k, v, r: view.r }); } else post(link, { t: 'act', k, v, r: view.r });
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
