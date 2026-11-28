const C='edt-v5';
const SHELL=['./','index.html','manifest.json','supabase.js','icon-180.png','icon-192.png','icon-512.png','icon-180.png?v=2','icon-192.png?v=2','icon-512.png?v=2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Réseau d'abord, mais jamais plus de 2,5 s : sans réseau (ou avec un réseau faible), l'appli s'ouvre depuis la copie enregistrée
const put=(req,r)=>{if(r&&r.ok&&r.type!=='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp)).catch(()=>{})}return r};
const fromCache=async req=>{const c=await caches.open(C);return (await c.match(req,{ignoreSearch:req.mode==='navigate'}))||(req.mode==='navigate'||/\.html$/.test(new URL(req.url).pathname)?(await c.match('index.html'))||(await c.match('./')):undefined)};
self.addEventListener('fetch',e=>{const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  const net=fetch(req).then(r=>put(req,r));
  if(req.mode==='navigate'||/\.(html|js|json)$/.test(u.pathname)||u.pathname.endsWith('/')){
    e.respondWith(new Promise(res=>{let done=false;const go=r=>{if(!done&&r){done=true;res(r)}};
      const t=setTimeout(async()=>{const c=await fromCache(req);if(c)go(c)},2500);
      net.then(r=>{clearTimeout(t);go(r)}).catch(async()=>{clearTimeout(t);const c=await fromCache(req);go(c||new Response('Hors ligne',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}}))});
      e.waitUntil(net.catch(()=>{}))}));
  }else{
    // Images, icônes… : copie enregistrée tout de suite, mise à jour en arrière-plan
    e.respondWith(fromCache(req).then(c=>{if(c){e.waitUntil(net.catch(()=>{}));return c}return net.catch(async()=>(await fromCache(req))||Response.error())}));
  }});
// Rappels : affichage des notifications envoyées par le serveur
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'Planning',body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'Planning',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./'},tag:d.tag||undefined}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow(url)}))});
