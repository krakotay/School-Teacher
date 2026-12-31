const version='school-v13'
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(['index.html','book.js','read.js','scenes.js','lettering.js','motion.js'].map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET')return
 const immutable=u.pathname.includes('/p/')
 const retry=u.searchParams.has('retry')
 u.searchParams.delete('retry')
 const key=e.request.mode==='navigate'?new URL('index.html',self.registration.scope).href:u.href
 e.respondWith((async()=>{
  const c=await caches.open(version).catch(()=>null)
  const saved=await c?.match(key)||await caches.match(key).catch(()=>null)
  if(saved&&immutable&&!retry)return saved
  try{
   const r=await fetch(e.request,{cache:'no-store',signal:AbortSignal.timeout(saved?5000:60000)})
   if(r.ok&&c){
    c.put(key,r.clone()).catch(()=>{})
   }
   return !r.ok&&saved?saved:r
  }catch(err){if(saved)return saved;throw err}
 })())
})
