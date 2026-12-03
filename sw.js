const C='ehna-v13';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','logo.png','billiards.html','domino.html','manifest.webmanifest'].map(u=>new Request(u,{cache:'reload'})))).catch(()=>{}));self.skipWaiting()});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* الشبكة الأول، وبنتخطى كاش المتصفح (no-cache) عشان النسخة الجديدة توصل علطول؛ الكاش بس لو مفيش نت */
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request.mode==='navigate'?e.request.url:e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});
/* إشعارات التحديات: السيرفر بيبعت { title, body, tag, url } */
self.addEventListener('push',e=>{
let d={};try{d=e.data?e.data.json():{}}catch(_){}
e.waitUntil((async()=>{
await self.registration.showNotification(d.title||'إحنا وبس 🎮',{body:d.body||'',icon:'icon-192.png',tag:d.tag||'challenge',renotify:true,dir:'rtl',lang:'ar',data:{url:d.url||'./'}});
const cs=await clients.matchAll({type:'window',includeUncontrolled:true});
cs.forEach(c=>{if(c.visibilityState==='visible')c.postMessage({t:'push',tag:d.tag})})})())});
self.addEventListener('notificationclick',e=>{
e.notification.close();
const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
const c=cs.find(x=>{const p=new URL(x.url).pathname;return p.endsWith('/')||p.endsWith('/index.html')});
return c?c.focus():clients.openWindow(u)}))});
