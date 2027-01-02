// Keeps the game on the phone so one-phone play opens without internet.
// With internet the newest files are used, so a normal push is enough. Change FILES when a file is added or renamed.
const CACHE='chhupo-rustam-3',FILES=[
 './',
 'room.js',
 'safe.js',
 'look.js',
 'mqtt-5.18.1.min.js',
 'fonts/fonts.css',
 'fonts/baloo-2-devanagari-600-normal.woff2',
 'fonts/baloo-2-devanagari-800-normal.woff2',
 'fonts/baloo-bhai-2-gujarati-600-normal.woff2',
 'fonts/baloo-bhai-2-gujarati-800-normal.woff2',
 'fonts/baloo-bhai-2-latin-600-normal.woff2',
 'fonts/baloo-bhai-2-latin-800-normal.woff2',
 'fonts/hind-devanagari-400-normal.woff2',
 'fonts/hind-devanagari-600-normal.woff2',
 'fonts/hind-vadodara-gujarati-400-normal.woff2',
 'fonts/hind-vadodara-gujarati-600-normal.woff2',
 'fonts/hind-vadodara-latin-400-normal.woff2',
 'fonts/hind-vadodara-latin-600-normal.woff2'];
const WAIT=4000; // on a very slow connection the saved copy is shown after this many milliseconds
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))))});
addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('chhupo-rustam-')&&k!==CACHE)await caches.delete(k); // the other games share this storage
  await clients.claim()})()));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  const page=r.mode==='navigate',key=page?new URL('./',registration.scope).href:u.origin+u.pathname;
  if(page&&!/\/(index\.html)?$/.test(u.pathname))return;
  const net=fetch(page?u.origin+u.pathname:r,{cache:'no-cache'}).then(async a=>{if(a.ok&&!a.redirected)await (await caches.open(CACHE)).put(key,a.clone());return a});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{const old=await caches.match(key,{cacheName:CACHE});if(!old)return net;
    return Promise.race([net.then(a=>a.ok?a:old).catch(()=>old),new Promise(f=>setTimeout(f,WAIT,old))])})());
});
