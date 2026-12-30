// Uygulamayı telefona kaydeder, internet yoksa bu kopyadan açar ve bildirimleri gösterir.
const C='quest-log-v16',FILES=['./','index.html','manifest.webmanifest','simge-180.png','simge-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('quest-log-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(C).then(async c=>{
    const nav=e.request.mode==='navigate',hit=await c.match(nav?'./':e.request,{ignoreSearch:true});
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(nav?'./':e.request,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net}))});

const kv=(mode,f)=>new Promise((ok,no)=>{const o=indexedDB.open('quest-log',1);o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onerror=()=>no(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('kv',mode),r=f(t.objectStore('kv'));t.oncomplete=()=>{o.result.close();ok(r.result)};t.onerror=()=>{o.result.close();no(t.error)}}});
const get=k=>kv('readonly',s=>s.get(k)),set=(k,v)=>kv('readwrite',s=>s.put(v,k));
const show=(title,body,tag,id)=>self.registration.showNotification(title,{body,tag,icon:'simge-180.png',data:{id}});

// Gelen dürtme boştur; ne yazılacağı telefondaki plandan okunur.
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let plan=[],from=0,test=0,last=null;
  try{[plan,from,test,last]=[await get('plan')||[],await get('shown')||0,await get('test')||0,await get('last')]}catch{}
  const now=Date.now(),lim=now+18e4;
  if(now-test<6e5){await set('test',0);return show('QuestLog','Bildirimler çalışıyor.','test')}
  const due=plan.filter(x=>x.t<=lim&&x.t>Math.max(from,now-1728e5));
  if(due.length){
    const one=[...new Map(due.map(x=>[x.id,x])).values()];
    await set('shown',due[due.length-1].t);await set('last',one[one.length-1]);
    if(one.length>4)return show(one.length+' görev seni bekliyor',one.map(x=>x.title).join(', ').slice(0,180),'toplu');
    for(const x of one)await show(x.title,x.body,x.id,x.id);
    return}
  // iPhone her dürtmede bir bildirim gösterilmesini şart koşar.
  if(last)return show(last.title,last.body,last.id,last.id);
  return show('QuestLog','Görevlerine göz atma zamanı.','genel')})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const id=e.notification.data?.id||'';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(c=>{
    if(c[0]){c[0].postMessage({open:id});return c[0].focus()}
    return self.clients.openWindow('./'+(id?'?q='+encodeURIComponent(id):''))}))});
