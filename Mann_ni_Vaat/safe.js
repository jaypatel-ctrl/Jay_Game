// Keeps what the game saves on this phone encrypted (AES-256-GCM). The browser makes the key, keeps it in IndexedDB and never shows it, so a copy of the saved data cannot be read elsewhere.
// It does not stop someone who uses this browser on this phone, and every page of this website shares the key. Each game has its own copy of this code: change them all together.
// Safe.local and Safe.tab work like localStorage and sessionStorage once Safe.open() is done. Older, plain saves are read and then encrypted.
const Safe = (() => {
  const TAG = 'enc1:', enc = new TextEncoder(), dec = new TextDecoder(); let key = null;
  const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function findKey() {
    const fresh = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); // false: no page can read it out
    const db = await new Promise((ok, no) => { const r = indexedDB.open('game-safe', 1); r.onupgradeneeded = () => r.result.createObjectStore('key'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
    try { return await new Promise((ok, no) => { const t = db.transaction('key', 'readwrite'), s = t.objectStore('key'), r = s.get('aes'); let k; r.onsuccess = () => { k = r.result; if (!k) s.put(k = fresh, 'aes'); }; t.oncomplete = () => ok(k); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
  }
  function box(find) {
    let store = null, line = Promise.resolve(); try { store = find(); } catch {} const mem = new Map();
    const write = name => { line = line.then(async () => {
      const v = mem.get(name); if (v === undefined || !key || !store) return; const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(name) }, key, enc.encode(v))), all = new Uint8Array(12 + body.length); all.set(iv); all.set(body, 12);
      if (mem.get(name) === v) store.setItem(name, TAG + b64(all)); // not when it was changed or removed meanwhile
    }).catch(() => {}); };
    return {
      getItem: n => mem.has(n) ? mem.get(n) : null,
      setItem(n, v) { mem.set(n, String(v)); write(n); }, // without a key it is kept only until the page closes, never saved unencrypted
      removeItem(n) { mem.delete(n); try { store?.removeItem(n); } catch {} },
      async load(starts) {
        let names = []; try { names = Object.keys(store).filter(n => starts.some(s => n.startsWith(s))); } catch {}
        for (const n of names) {
          const raw = store.getItem(n); if (raw === null) continue; if (!raw.startsWith(TAG)) { mem.set(n, raw); write(n); continue; } if (!key) continue;
          try { const all = unb64(raw.slice(TAG.length)); mem.set(n, dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: enc.encode(n) }, key, all.slice(12)))); } catch { store.removeItem(n); } // changed by someone, or the key is gone
        }
      },
      saved: () => line,
    };
  }
  const local = box(() => localStorage), tab = box(() => sessionStorage);
  return { local, tab, async open(starts) { // starts: how the names of this game's saves begin
    try { key = await Promise.race([findKey(), new Promise((_, no) => setTimeout(no, 3000))]); } catch {} await local.load(starts); await tab.load(starts);
  } };
})();

// The saves are decrypted first, then the game's own files start, in this order.
{ const { starts, files } = document.currentScript.dataset; Safe.open(starts.split(' ')).then(() => { for (const f of files.split(' ')) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.append(s); } }); }
