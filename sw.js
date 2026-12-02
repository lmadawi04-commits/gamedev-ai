/* NOOR cross-device PWA service worker */
const VERSION = 'noor-pwa-v3';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).catch(()=>{}));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('noor-pwa-')&&k!==VERSION).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET' || new URL(req.url).origin!==self.location.origin) return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).then(res=>{
      const copy=res.clone(); caches.open(VERSION).then(c=>c.put('./index.html',copy)); return res;
    }).catch(async()=> (await caches.match('./index.html')) || (await caches.match('./'))));
    return;
  }
  event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
    if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(req,copy));}
    return res;
  })));
});
self.addEventListener('push', event => {
  let data={title:'نُور 🌙',body:'لديك تذكير من نُور',url:'./'};
  try { if(event.data){const raw=event.data.text();try{data={...data,...JSON.parse(raw)}}catch{data.body=raw||data.body}} } catch {}
  event.waitUntil(self.registration.showNotification(data.title||'نُور 🌙',{
    body:data.body||'لديك تذكير من نُور',
    icon:'./icon-192.png',badge:'./icon-192.png',
    dir:'rtl',lang:'ar',tag:data.tag||'noor-push',
    data:{url:data.url||'./'},
    renotify:false
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target=new URL(event.notification.data?.url||'./',self.registration.scope).href;
  event.waitUntil((async()=>{
    const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of list){if('focus' in client){await client.focus();if('navigate' in client) await client.navigate(target);return;}}
    if(self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
