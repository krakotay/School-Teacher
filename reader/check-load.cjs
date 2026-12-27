const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('node:assert/strict')
const script=fs.readFileSync('docs/book.js','utf8'),first=JSON.parse(script.slice(11,-2))[0][0][1]
let attempts=0
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 let path=url.pathname==='/'?'/index.html':url.pathname
 if(path==='/book.js'&&!url.search){res.setHeader('Content-Type','text/javascript');res.end(script.replace(first,'aaaaaaaaaaaaaaaaaa'));return}
 if(path==='/p/'+first+'.jpg'&&attempts++===0){res.writeHead(503);res.end();return}
 if(!/^\/[a-z0-9./-]+$/.test(path)||path.includes('..')||!fs.existsSync('docs'+path)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'js':'text/javascript','html':'text/html','webp':'image/webp','jpg':'image/jpeg','mp3':'audio/mpeg'})[path.split('.').pop()])
 fs.createReadStream('docs'+path).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 let b
 try{
 b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:["--autoplay-policy=no-user-gesture-required"]})
 let p=await b.newPage()
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.addInitScript(()=>{
  window.clips=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   window.clips.push(this.loop?'ambient':args[1])
   return start.apply(this,args)
  }
 })
 await p.goto('http://127.0.0.1:'+server.address().port+'/?ch=1&lang=ru')
 await p.waitForSelector('figure:first-child img',{timeout:15000})
 assert.ok((await p.locator('figure:first-child img').getAttribute('src')).includes(first))
 assert.ok(attempts>=2)
 console.log('Stale index and 503 recovered',attempts)
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 console.log('Service worker installed')
 const state=async name=>p.waitForSelector('#sound[data-state='+name+']',{timeout:5000})
 await state('on')
 await p.waitForFunction(()=>clips.includes('ambient')&&clips.includes(5))
 await p.waitForSelector('.leaf',{state:'attached'})
 await p.click('#sound')
 await state('muted')
 await p.reload()
 await state('muted')
 await p.setViewportSize({width:360,height:740})
 await p.selectOption('#lang',{label:'English'})
 await p.evaluate(()=>jump(2))
 await p.waitForSelector('.accent',{state:'attached'})
 assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Enable sound')
 assert.equal(await p.evaluate(()=>clips.length),0)
 await p.click('#sound')
 await state('on')
 await p.waitForFunction(()=>clips.filter(off=>off<2.4).length>1)
 await p.evaluate(()=>jump(15))
 await p.waitForSelector('.spark.steel',{state:'attached'})
 await p.waitForFunction(()=>clips.includes(3.5))
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.evaluate(()=>openChapter(4,12))
 await p.waitForFunction(()=>clips.includes(2.5))
 assert.equal(await p.locator('.effects').count(),0)
 assert.deepEqual(errors,[])
 console.log('Autoplay, saved mute, dialogue, sword, punch and reduced motion passed')
 }finally{await b?.close();server.close()}
})
