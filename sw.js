/* Life HQ service worker: lets the installed app open without a connection.
   The page itself always comes from the network when there is one, so a new version shows on the next opening.
   Nothing from the database passes through here; the page keeps its own copy of that (see shim.js). */
const CACHE='life-hq-1',PAGE=new URL('./',self.registration.scope).href;
const FILES=['manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const LIBS=['fonts.googleapis.com','fonts.gstatic.com','cdnjs.cloudflare.com'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll([PAGE,...FILES].map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('life-hq-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
const page=async e=>{const c=await caches.open(CACHE);
  const net=fetch(PAGE,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(PAGE,r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  const old=await c.match(PAGE);if(!old)return net;
  const slow=new Promise(res=>setTimeout(()=>res(old.clone()),3500));
  return Promise.race([net.then(r=>r.ok?r:old,()=>old),slow])};
const kept=async(e,req)=>{const c=await caches.open(CACHE),old=await c.match(req);if(old)return old;
  const r=await fetch(req);if(r.ok||r.type==='opaque')e.waitUntil(c.put(req,r.clone()));return r};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(r.mode==='navigate'&&u.origin+u.pathname===PAGE)e.respondWith(page(e));
  else if(LIBS.includes(u.hostname)||FILES.some(f=>u.href===PAGE+f))e.respondWith(kept(e,r))});
