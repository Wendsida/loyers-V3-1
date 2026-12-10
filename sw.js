const CACHE='gestion-loyers-v3-2';
const FILES=['./','./index.html','./manifest.webmanifest','./firebase-config.js','./icon-192.png','./icon-512.png'];
const SDK='https://www.gstatic.com/firebasejs/10.14.1/';
const MODS=['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(x=>SDK+x);

// Met en cache le SDK Firebase et ses sous-modules, pour pouvoir rouvrir l'application hors connexion
async function cacheModule(c,url,seen){
  if(seen.has(url))return;seen.add(url);
  const res=await fetch(url);if(!res.ok)return;
  await c.put(url,res.clone());
  const txt=await res.text(),re=/(?:from|import)\s*["']([^"']+)["']/g,subs=[];let m;
  while((m=re.exec(txt))){try{const u=new URL(m[1],url).href;if(u.indexOf(SDK)===0)subs.push(u);}catch(e){}}
  for(const u of subs)await cacheModule(c,u,seen);
}
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(FILES);
  try{const seen=new Set();for(const u of MODS)await cacheModule(c,u,seen);}catch(err){}
  await self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});

// Réseau d'abord, mais bascule sur la copie locale après 4 secondes (mauvaise connexion)
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  // Uniquement les fichiers de l'application et le SDK Firebase (gstatic). Le reste (API Firestore, Auth…) passe sans interception.
  if(r.method!=='GET'||!(u.origin===location.origin||u.hostname==='www.gstatic.com'))return;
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
