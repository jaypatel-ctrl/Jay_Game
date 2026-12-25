// Connects this phone to a room, with no game server and no accounts.
// Each phone sends its small state through free public MQTT message relays, encrypted with a key made from the room code.
// Several relays are used at once, so the game keeps going if one of them is down.
const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const BEAT = 15000;    // how often a phone repeats its state
const SILENT = 100000; // a phone not heard for this long has left (browsers slow a background page to one beat a minute)
const MAX_PHONES = 20, MAX_TEXT = 6000;

function openRoom(code, id, { onPeers, onState }) {
  const seen = new Map(); // id -> { s: message number, at, p: state }
  const enc = new TextEncoder(), dec = new TextDecoder();
  let state = null, num = Date.now(), key, topic, clients = [], closed = false, up = false, greet, farewell;

  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function seal(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12); return out;
  }
  const open = async buf => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12))));

  const tell = () => { if (!closed) onPeers([...seen.values()].filter(x => x.p).map(x => x.p)); };
  async function send(to = clients, bye) {
    if (!key || !(state || bye)) return;
    const msg = await seal({ id, s: ++num, p: bye ? null : state });
    for (const c of to) if (c.connected) c.publish(topic, msg, { qos: 0 });
    if (!bye) farewell = await seal({ id, s: ++num, p: null }); // ready in advance: a closing page has no time to encrypt
  }
  async function hear(buf) {
    if (closed || buf.length > MAX_TEXT) return;
    let m; try { m = await open(buf); } catch { return; }
    if (closed || !m || typeof m.id !== 'string' || m.id.length > 10 || m.id === id || !Number.isSafeInteger(m.s)) return;
    const old = seen.get(m.id);
    if (old && m.s <= old.s) return; // the same message through another relay, or an older one
    if (!old && seen.size >= MAX_PHONES) return;
    seen.set(m.id, { s: m.s, at: Date.now(), p: m.p });
    if (m.p && !old?.p && !greet) greet = setTimeout(() => { greet = 0; if (!closed) send(); }, 150); // let newcomers see us soon; one reply serves all who came in the meantime
    if (JSON.stringify(old?.p) !== JSON.stringify(m.p)) tell();
  }
  const link = () => { const now = clients.some(c => c.connected); if (now !== up && !closed) { up = now; onState(up); } };

  (async () => {
    const raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('imposter-party-game'), iterations: 200000 }, raw, 512);
    key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    topic = 'imposter-party/' + hex(bits.slice(32, 48));
    if (closed) return;
    clients = RELAYS.map(url => {
      const c = mqtt.connect(url, { keepalive: 30, reconnectPeriod: 3000, connectTimeout: 10000, clean: true, queueQoSZero: false, clientId: 'ip' + hex(crypto.getRandomValues(new Uint8Array(9))) });
      c.on('connect', () => c.subscribe(topic, { qos: 0 }, e => { if (!e) { link(); send([c]); } }));
      c.on('close', link); c.on('error', () => {});
      c.on('message', (_, buf) => hear(buf));
      return c;
    });
  })();

  const beat = setInterval(() => {
    send();
    let gone = false;
    for (const [k, x] of seen) if (Date.now() - x.at > SILENT) { gone ||= !!x.p; seen.delete(k); }
    if (gone) tell();
  }, BEAT);
  const wake = () => { if (closed || document.hidden) return; for (const c of clients) if (!c.connected) c.reconnect(); send(); };
  const hide = e => { if (!e.persisted && farewell) for (const c of clients) if (c.connected) c.publish(topic, farewell, { qos: 0 }); };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('pagehide', hide);
  return {
    publish(s) { state = structuredClone(s); send(); },
    async close() {
      closed = true; clearInterval(beat);
      document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); removeEventListener('pagehide', hide);
      await send(clients, true); for (const c of clients) c.end(false);
    },
  };
}
