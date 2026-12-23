const C='equipment-v28',LIB='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
const FILES=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./apple-touch-icon.png',LIB];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('equipment-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// اول شبکه تا نسخه جدید برسد؛ بدون اینترنت از حافظه. دیتابیس هرگز کش نمی‌شود
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||(u.origin!==location.origin&&r.url!==LIB))return;
 e.respondWith(fetch(r.url,{cache:'no-cache'}).then(res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
