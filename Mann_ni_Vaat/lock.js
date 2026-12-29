// Locks. PeerJS already encrypts phone to phone, but its meeting server could in theory put itself in the middle, and the room maker's phone used to know both secrets.
// 1. Every message is encrypted once more with AES-256-GCM. The keys come from the 10-letter room code, which only the two players have: the meeting server sees an address made from the code, never the code.
// 2. Each phone picks its own secret and first sends only a fingerprint (SHA-256) of it. The secret itself is sent when the round is over, and the other phone checks that it was not changed.
const CODE = 10, ROUNDS = 600000, bytes = s => new TextEncoder().encode(s), hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const random = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let lastKeys = {}; // the last room's keys, so a reconnect does not work them out again
async function roomKeys(code) { // slow on purpose, so trying every code would take far too long
  if (lastKeys.code === code) return lastKeys;
  const all = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('mann-ni-vaat room v1'), iterations: ROUNDS }, await crypto.subtle.importKey('raw', bytes(code), 'PBKDF2', false, ['deriveBits']), 512);
  return lastKeys = { code, address: hex(all.slice(0, 16)), base: await crypto.subtle.importKey('raw', all.slice(32), 'HKDF', false, ['deriveKey']) };
}
const PART = 11000, MOST_PARTS = 40; // PeerJS drops a message above about 16 KB, so long ones go in parts
function secure(c, base, host, hear, fail) { // adds c.say(message); hear(message) gets what the other phone says; fail() when something does not open
  const mine = random(16); let keys = null, ready, sent = 0, got = 0, parts = [], outbox = new Promise(r => ready = r), inbox = Promise.resolve(), dead = false;
  const bad = () => { if (!dead) { dead = true; fail(); } }, iv = n => { const v = new Uint8Array(12); new DataView(v.buffer).setUint32(8, n); return v; }; // the count makes old messages useless
  c.say = m => { const text = bytes(JSON.stringify(m)); outbox = outbox.then(async () => {
    if (dead || !c.open) return; const s = b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv(sent++) }, keys.out, text)), n = Math.ceil(s.length / PART);
    for (let i = 0; i < n; i++) c.send({ i, n, s: s.slice(i * PART, (i + 1) * PART) });
  }).catch(() => {}); return outbox; };
  const hello = () => c.send({ hello: b64(mine) }); if (c.open) hello(); else c.on('open', hello);
  c.on('data', m => {
    if (dead || !m || typeof m !== 'object') return;
    if (!keys && typeof m.hello === 'string' && m.hello.length === 24) { // new keys for every connection, one for each direction
      keys = {}; let theirs; try { theirs = unb64(m.hello); } catch { return bad(); } const salt = new Uint8Array(32); salt.set(host ? mine : theirs); salt.set(host ? theirs : mine, 16);
      inbox = inbox.then(async () => {
        const key = (who, use) => crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: bytes(who) }, base, { name: 'AES-GCM', length: 256 }, false, [use]);
        keys.out = await key(host ? 'maker' : 'friend', 'encrypt'); keys.in = await key(host ? 'friend' : 'maker', 'decrypt'); ready();
      }).catch(bad); return;
    }
    if (!keys || typeof m.s !== 'string' || m.s.length > PART || !Number.isInteger(m.n) || m.n < 1 || m.n > MOST_PARTS || m.i !== parts.length) return bad();
    parts.push(m.s); if (parts.length < m.n) return; const s = parts.join(''); parts = [];
    inbox = inbox.then(async () => { if (dead) return; const w = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv(got++) }, keys.in, unb64(s)))); if (w && typeof w === 'object' && !dead) hear(w); }).catch(e => { if (e?.name === 'OperationError' || e instanceof SyntaxError) bad(); else setTimeout(() => { throw e; }); });
  });
}
const fingerprint = async (id, seat, s, salt) => hex(await crypto.subtle.digest('SHA-256', bytes([id, seat, s, salt].join('|')))); // the fingerprint of a secret
