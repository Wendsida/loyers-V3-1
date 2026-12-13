const CACHE='gestion-loyers-v3-5';
const FILES=['./','./index.html','./manifest.webmanifest','./firebase-config.js','./firebase-sdk.js','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(FILES);
  await self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});

// Réseau d'abord, mais bascule sur la copie locale après 4 secondes (mauvaise connexion)
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  // Uniquement les fichiers de l'application. Le reste (API Firestore, Auth…) passe sans interception.
  if(r.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const net=fetch(r).then(res=>{if(res.ok)cache.put(r,res.clone());return res;});
    try{
      return await Promise.race([net,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),4000))]);
    }catch(err){
      const hit=await cache.match(r,{ignoreVary:true});
      if(hit){net.catch(()=>{});return hit;}
      if(r.mode==='navigate'){const h=await cache.match('./index.html',{ignoreSearch:true});if(h)return h;}
      return net.catch(()=>Response.error());
    }
  })());
});
