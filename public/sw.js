// Lets the site open without a connection, for game nights off the grid.
// Always asks the network first, so a new deploy shows up on the next visit.
const CACHE='fair-shores-1';
const FILES=['/','/icon.svg','/manifest.webmanifest','/src/style.css','/src/fonts/grenze-700.woff2','/src/fonts/cabin-var.woff2',
  ...['app','draft','export','generator','geometry','links','names','numerals','pieces','render','scenarios','starts','worker'].map(f=>`/src/${f}.js`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const {request}=e;
  if(request.method!=='GET'||new URL(request.url).origin!==location.origin)return;
  e.respondWith(fetch(request).then(response=>{
    if(response.ok){const copy=response.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(request,copy)));}
    return response;
  }).catch(async()=>await caches.match(request,{ignoreSearch:true})??(request.mode==='navigate'?await caches.match('/'):null)??Response.error()));
});
