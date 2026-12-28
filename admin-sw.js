const CACHE='plotmark-admin-shell-v1';
const SHELL=['/','/index.html','/style.css','/app.js','/config.js','/supabase.js','/manifest.webmanifest','/icon-192.png','/icon-512.png','/plotmark-symbol.svg','/plotmark-logo.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('plotmark-admin-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 event.respondWith(fetch(request).catch(()=>caches.match(request).then(response=>response||(request.mode==='navigate'?caches.match('/index.html'):Response.error()))));
});
