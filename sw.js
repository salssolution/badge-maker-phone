// Keeps the app working with no internet. Change VERSION when any file changes, so phones fetch the new copy.
const VERSION='badge-maker-7';
const FILES=['./','index.html','style.css','app.js','card.js','jspdf.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','fonts/arabic-400.woff2','fonts/arabic-700.woff2','fonts/latin-400.woff2','fonts/latin-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
