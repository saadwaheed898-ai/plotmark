const CACHE='plotmark-market-v11';
const MEDIA_CACHE='plotmark-public-media-v1';
const SUPABASE_HOST='rszxrndyjwghindqaghx.supabase.co';
const SHELL=['./','./index.html','./style.css','./app-public.js','./config.js','./supabase.js','./hero.jpg','./manifest.webmanifest','./icon-192.png','./icon-512.png','./plotmark-symbol.svg','./plotmark-logo.svg','./catalogue.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('plotmark-market-')&&k!==CACHE)||(k.startsWith('plotmark-public-media-')&&k!==MEDIA_CACHE)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.hostname===SUPABASE_HOST&&u.pathname.startsWith('/storage/v1/object/public/plotmark-public/')&&(e.request.destination==='image'||/\\.(webp|jpe?g|png)$/i.test(u.pathname))){
    e.respondWith(caches.open(MEDIA_CACHE).then(async cache=>{
      try{
        const response=await fetch(e.request);
        if(response.ok||response.type==='opaque'){
          await cache.put(e.request,response.clone());
          const keys=await cache.keys();
          if(keys.length>120)await cache.delete(keys[0]);
        }
        return response;
      }catch{
        return await cache.match(e.request)||Response.error();
      }
    }));
    return;
  }
  if(u.origin!==self.location.origin)return;
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
