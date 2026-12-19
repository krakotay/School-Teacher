const version='school-v1'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./index.html','./book.js','./read.js'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET')return
 const key=e.request.mode==='navigate'?new URL('index.html',self.registration.scope).href:u.href
 e.respondWith((async()=>{
  const c=await caches.open(version),saved=await c.match(key)
  if(saved&&u.pathname.includes('/p/'))return saved
  try{
   let r=await fetch(e.request,{signal:AbortSignal.timeout(saved?3500:32000)})
   if(r.ok){const copy=r.clone();c.put(key,copy).catch(()=>{})}
   return !r.ok&&saved?saved:r
  }catch(err){if(saved)return saved;throw err}
 })())
})
