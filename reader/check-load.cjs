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
 p.setDefaultTimeout(6000)
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.addInitScript(()=>{
  window.clips=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   window.clips.push(this.loop?'music':args[1])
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

 await p.waitForSelector('.leaf',{state:'attached'})
 assert.deepEqual(await p.evaluate(()=>clips),[])
 await p.evaluate(()=>jump(2))
 await p.waitForFunction(()=>clips.length===1)
 assert.equal(await p.evaluate(()=>clips[0]),.05)
 await p.click('#music')
 await p.waitForFunction(()=>clips.includes('music'))
 await p.click('#sound')
 await state('muted')
 assert.equal(await p.locator('#music').getAttribute('data-state'),'on')
 await p.click('#music')
 await p.waitForSelector('#music[data-state=muted]')
 await p.reload()
 await state('muted')
 await p.setViewportSize({width:360,height:740})
 await p.selectOption('#lang',{label:'English'})
 await p.evaluate(()=>jump(2))
 await p.waitForSelector('.accent',{state:'attached'})
 assert.equal(await p.locator('#sound').getAttribute('aria-label'),'Enable voices and effects')
 assert.equal(await p.evaluate(()=>clips.length),0)
 await p.click('#sound')
 await state('on')
 await p.waitForFunction(()=>clips.length===1)
 await p.evaluate(()=>jump(15))
 await p.waitForSelector('.spark.steel',{state:'attached'})
 await p.waitForFunction(()=>clips.includes(1.05))
 // On a short screen the second bubble is below the fold. Wait longer
 // than the first take and ensure that neither audio nor accent runs ahead.
 await p.setViewportSize({width:360,height:420})
 await p.evaluate(()=>{clips.length=0;openChapter(0,3)})
 await p.waitForSelector('figure:nth-child(4) .accent',{state:'attached',timeout:5000})
 await p.waitForTimeout(2100)
 assert.deepEqual(await p.evaluate(()=>clips),[.05])
 assert.equal(await p.locator('.accent').count(),1)
 // The lower line is covered by the progress bar until the last scroll.
 await p.evaluate(()=>scrollBy(0,75))
 await p.waitForTimeout(350)
 assert.deepEqual(await p.evaluate(()=>clips),[.05])
 await p.evaluate(()=>scrollBy(0,50))
 await p.waitForFunction(()=>clips.length===2)
 assert.deepEqual(await p.evaluate(()=>clips),[.05,1.766])
 await p.evaluate(()=>scrollBy(0,3))
 await p.waitForTimeout(400)
 assert.equal(await p.evaluate(()=>clips.length),2)
 // Jump into the middle of a panel. The top line is behind the header.
 await p.setViewportSize({width:1200,height:550})
 await p.evaluate(()=>{clips.length=0;openChapter(2,7,.48)})
 await p.waitForFunction(()=>clips.length===1)
 assert.equal(await p.evaluate(()=>clips[0]),await p.evaluate(()=>readerScenes[2][7].lines[1].offset))
 // Both lines fit. Scroll back up before the second line's turn.
 await p.setViewportSize({width:1200,height:840})
 await p.evaluate(()=>{clips.length=0;openChapter(0,3)})
 await p.waitForFunction(()=>clips.length===1)
 await p.evaluate(()=>scrollBy(0,-130))
 await p.waitForTimeout(2100)
 assert.deepEqual(await p.evaluate(()=>clips),[.05])
 await p.evaluate(()=>scrollBy(0,130))
 await p.waitForFunction(()=>clips.length===2)
 // With both bubbles visible, the second voice starts only after the first ends.
 await p.evaluate(()=>{clips.length=0;openChapter(0,3)})
 await p.waitForFunction(()=>clips.length===1)
 await p.waitForTimeout(600)
 assert.deepEqual(await p.evaluate(()=>clips),[.05])
 await p.waitForFunction(()=>clips.length===2)
 assert.deepEqual(await p.evaluate(()=>clips),[.05,1.766])
 // Delay the first voice download, skip the panel and let it finish offscreen.
 await p.evaluate(()=>{
  const original=window.fetch
  window.fetch=async (...args)=>{
   if(args[0]==='voices/rebel.mp3')await new Promise(resolve=>window.releaseVoice=resolve)
   return original(...args)
  }
  clips.length=0
  openChapter(1,18)
 })
 await p.waitForFunction(()=>!!window.releaseVoice)
 await p.evaluate(()=>{jump(0);releaseVoice()})
 await p.waitForSelector('.leaf',{state:'attached'})
 await p.waitForTimeout(500)
 assert.deepEqual(await p.evaluate(()=>clips),[])
 console.log('Bubble visibility, progress bar, delayed loads, scroll and dialogue order passed')
 await p.evaluate(()=>{clips.length=0})
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.evaluate(()=>openChapter(4,12))
 await p.waitForFunction(()=>clips.includes(2.5) && clips.includes(.05))
 assert.equal(await p.locator('.effects').count(),0)
 await p.evaluate(()=>openChapter(1,60))
 assert.equal(await p.evaluate(()=>readerScenes[1][60].lines[0].voice),'rebel')
 assert.equal(await p.evaluate(()=>new Set(readerScenes.flat().flatMap(p=>p.lines.map(l=>l.voice))).size),13)
 assert.equal(await p.evaluate(()=>readerScenes.every((chapter,c)=>chapter.every((p,i)=>p.lines.every(l=>
  l.duration>0 && l.height>0 && l.y-l.height/2>=0 && l.y+l.height/2<=book[c][i][0])))),true)
 assert.deepEqual(errors,[])
 console.log('Autoplay, saved mute, dialogue, sword, punch and reduced motion passed')
 }finally{await b?.close();server.close()}
})
