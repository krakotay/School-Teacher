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
 const takes=require('./voices.json')
 p.on('pageerror',error=>errors.push(error.message))
 await p.addInitScript(()=>{
  window.clips=[]
  window.lengths=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   window.lengths.push(args[2])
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
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['1.3.1'].clips.ru)
 // Narration uses the same visible text and playback cue as an ordinary line.
 for (const [ch,frames] of [[1,[15,18,19,20,21]],[2,[3,4,8,11,12,13,14,15,16,17,40]]]) {
  for (const frame of frames) {
   const line=await p.evaluate(([ch,frame])=>readerScenes[ch-1][frame-1].lines[0],[ch,frame])
   assert.equal(line.voice,'master')
   assert.equal(line.tone,'soft')
   assert.deepEqual(line.clips[0],takes[ch+'.'+frame+'.1'].clips.ru)
  }
 }
 await p.evaluate(()=>{clips.length=lengths.length=0;jump(14)})
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['1.15.1'].clips.ru)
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
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['1.3.1'].clips.en)
 const [firstOffset,firstLength]=takes['1.4.1'].clips.en
 const [secondOffset]=takes['1.4.2'].clips.en
 await p.evaluate(()=>jump(15))
 await p.waitForSelector('.spark.steel',{state:'attached'})
 await p.waitForFunction(()=>clips.includes(1.05))
 // On a short screen the second bubble is below the fold. Wait longer
 // than the first take and ensure that neither audio nor accent runs ahead.
 await p.setViewportSize({width:360,height:420})
 await p.evaluate(()=>{clips.length=0;openChapter(0,3)})
 await p.waitForSelector('figure:nth-child(4) .accent',{state:'attached',timeout:5000})
 await p.waitForTimeout(firstLength*1000+500)
 assert.deepEqual(await p.evaluate(()=>clips),[firstOffset])
 assert.equal(await p.locator('.accent').count(),1)
 assert.deepEqual(await p.evaluate(()=>main.children[3].letters.items.map(g=>[g.done,g.start===null])),[[true,false],[false,true]])
 // The lower line is covered by the progress bar until the last scroll.
 await p.evaluate(()=>scrollBy(0,75))
 await p.waitForTimeout(350)
 assert.deepEqual(await p.evaluate(()=>clips),[firstOffset])
 await p.evaluate(()=>scrollBy(0,50))
 await p.waitForFunction(()=>clips.length===2)
 assert.deepEqual(await p.evaluate(()=>clips),[firstOffset,secondOffset])
 await p.evaluate(()=>scrollBy(0,3))
 await p.waitForTimeout(400)
 assert.equal(await p.evaluate(()=>clips.length),2)
 // Jump into the middle of a panel. The top line is behind the header.
 await p.setViewportSize({width:1200,height:550})
 await p.evaluate(()=>{clips.length=0;openChapter(2,7,.48)})
 await p.waitForFunction(()=>clips.length===1)
 assert.equal(await p.evaluate(()=>clips[0]),takes['3.8.2'].clips.en[0])
 // Both lines fit. Scroll back up before the second line's turn.
 await p.setViewportSize({width:1200,height:840})
 await p.evaluate(()=>{clips.length=0;openChapter(0,3)})
 await p.waitForFunction(()=>clips.length===1)
 await p.evaluate(()=>scrollBy(0,-130))
 await p.waitForTimeout(firstLength*1000+500)
 assert.deepEqual(await p.evaluate(()=>clips),[firstOffset])
 await p.evaluate(()=>scrollBy(0,130))
 await p.waitForFunction(()=>clips.length===2)
 // With both bubbles visible, the second voice starts only after the first ends.
 await p.evaluate(()=>{clips.length=0;openChapter(0,3)})
 await p.waitForFunction(()=>clips.length===1)
 await p.waitForTimeout(600)
 assert.deepEqual(await p.evaluate(()=>main.children[3].letters.items.map(g=>g.start!==null)),[true,false])
 assert.deepEqual(await p.evaluate(()=>clips),[firstOffset])
 await p.waitForFunction(()=>clips.length===2)
 assert.deepEqual(await p.evaluate(()=>clips),[firstOffset,secondOffset])
 // A slow download must not silently discard a still-visible flashback.
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>{
  const original=window.fetch
  window.fetch=async (...args)=>{
   if(args[0]==='voices/master-2-en.mp3')await new Promise(resolve=>setTimeout(resolve,1800))
   return original(...args)
  }
  clips.length=lengths.length=0
  openChapter(1,2)
 })
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['2.3.1'].clips.en)
 await p.setViewportSize({width:1200,height:840})
 // Delay the first voice download, skip the panel and let it finish offscreen.
 await p.evaluate(()=>{
  const original=window.fetch
  window.fetch=async (...args)=>{
   if(args[0]==='voices/rebel-2-en.mp3')await new Promise(resolve=>window.releaseVoice=resolve)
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
 assert.equal(await p.evaluate(()=>new Set(readerScenes.flat().flatMap(p=>p.lines.map(l=>l.voice))).size),17)
 assert.equal(await p.evaluate(()=>readerScenes.every((chapter,c)=>chapter.every((p,i)=>p.lines.every(l=>
  l.clips.length===3 && l.clips.every(([start,len])=>start>=0 && len>0) && l.height>0 && l.y-l.height/2>=0 && l.y+l.height/2<=book[c][i][0])))),true)
 await p.goto('http://127.0.0.1:'+server.address().port+'/?ch=1&lang=zh&page=1')
 await p.waitForSelector('figure:first-child img')
 await p.evaluate(()=>jump(2))
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['1.3.1'].clips.zh)
 assert.equal(await p.locator('.lettering').count(),0)
 assert.equal(await p.evaluate(()=>readerScenes.flat().every(s=>s.lines.every((line,i)=>
  s.reveal?.groups.some(g=>g.voice===i && g.rows.length===3 && g.rows.every(rows=>rows.length))))),true)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForSelector('#motion[aria-pressed=true]')
 // On a short screen the impact is still below the fold. The text, flare
 // and effect must all wait for the fist to appear.
 await p.setViewportSize({width:360,height:320})
 await p.evaluate(()=>{clips.length=0;openChapter(4,12)})
 await p.waitForFunction(()=>!!main.children[12].letters?.blank)
 await p.waitForTimeout(450)
 assert.equal(await p.evaluate(()=>main.children[12].letters.items[0].start),null)
 assert.equal(await p.locator('.spark').count(),0)
 assert.deepEqual(await p.evaluate(()=>clips),[])
 await p.evaluate(()=>scrollBy(0,120))
 await p.waitForSelector('.spark.hit',{state:'attached'})
 await p.waitForFunction(()=>clips.includes(2.5) && clips.includes(.05))
 await p.waitForFunction(()=>main.children[12].read)
 // A short text-only panel should remain selected even on tall screens.
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>openChapter(1,53))
 // The entire line is already in the upper tenth. No canvas or dwell time.
 await p.waitForFunction(()=>main.children[53].read && main.children[53].done)
 assert.equal(await p.inputValue('article input'),'54')
 assert.equal(await p.locator('figure:nth-child(54) .lettering').count(),0)
 // Skipped pages stay printed even when first loaded on the return trip.
 await p.evaluate(()=>jump(18))
 await p.waitForSelector('figure:nth-child(19) img')
 assert.equal(await p.evaluate(()=>main.children[18].read && !main.children[18].letters),true)
 // Move a long line up while typing, then reverse before it finishes.
 await p.evaluate(()=>{openChapter(2,4);scrollBy(0,-215);pos()})
 await p.waitForFunction(()=>!!main.children[4].letters?.blank)
 const pace=await p.evaluate(()=>{
  const f=main.children[4], g=f.letters.items[0]
  const initial=g.factor
  scrollBy(0,135);pos()
  const faster=g.factor
  scrollBy(0,-135);pos()
  return [initial,faster,g.factor,g.delay]
 })
 assert.ok(pace[0]>.5 && pace[0]<1 && pace[1]>0 && pace[1]<pace[0])
 assert.equal(pace[1],pace[2])
 assert.ok(pace[3]*pace[1]<100)
 assert.equal(await p.evaluate(()=>{
  scrollBy(0,245);pos()
  const f=main.children[4]
  return f.read && !f.letters
 }),true)
 await p.evaluate(()=>scrollBy(0,-200))
 assert.equal(await p.locator('figure:nth-child(5) .lettering').count(),0)
 // Below the reading line, a tap can still finish the entire panel.
 await p.evaluate(()=>openChapter(0,3))
 await p.waitForFunction(()=>!!main.children[3].letters?.blank)
 assert.deepEqual(await p.evaluate(()=>main.children[3].letters.items.map(g=>g.factor)),[0,1])
 await p.locator('figure:nth-child(4)').click()
 assert.equal(await p.evaluate(()=>main.children[3].read && !main.children[3].letters),true)
 console.log('Height-dependent delay, typing, skipped pages and reverse scroll passed')
 await p.evaluate(()=>openChapter(1,49))
 await p.waitForFunction(()=>main.children[49].letters?.items.some(g=>g.counting))
 await p.click('#motion')
 assert.equal(await p.locator('.lettering,.effects').count(),0)
 await p.reload()
 await p.waitForSelector('#motion[aria-pressed=false]')
 await p.waitForSelector('figure:nth-child(50) img')
 await p.waitForTimeout(450)
 assert.equal(await p.locator('.lettering,.effects').count(),0)
 await p.click('#motion')
 await p.evaluate(()=>openChapter(3,9))
 await p.waitForFunction(()=>!!main.children[9].letters?.blank)
 assert.equal(await p.evaluate(()=>main.children[9].letters.items[0].count),3)
 await p.evaluate(()=>openChapter(4,71))
 await p.waitForFunction(()=>main.children[71].letters?.items[1].start!=null)
 assert.equal(await p.evaluate(()=>main.children[71].letters.items.at(-1).start),null)
 await p.waitForFunction(()=>main.children[71].read)
 console.log('Lettering, tap, saved animation preference, impact timing and final caption passed')
 // The sixth chapter now leads to a seventh, whose last panorama is silent.
 await p.selectOption('#lang',{label:'Русский'})
 await p.evaluate(()=>openChapter(5,56))
 assert.equal(await p.locator('nav button').count(),await p.evaluate(()=>book.length))
 assert.equal(await p.locator('footer button').innerText(),'Далее · Школа Учителя →')
 await p.click('footer button')
 await p.waitForSelector('figure:first-child .leaf',{state:'attached'})
 assert.equal(await p.locator('main figure').count(),84)
 assert.equal(await p.locator('footer button').innerText(),'Далее · Настоящая сила →')
 assert.equal(await p.evaluate(()=>readerScenes[6].flatMap(s=>s.lines).length),55)
 await p.evaluate(()=>{clips.length=0;lengths.length=0;jump(6)})
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['7.7.1'].clips.ru)
 // Compare the unspoken second balloon with the empty typeset plate,
 // including the inked outline, before its voice or letters have started.
 assert.equal(await p.evaluate(()=>{
  const v=main.children[6].letters, g=v.items[1]
  if(g.start!==null || !v.blank) return false
  const y=g.rows[0][1]-48, h=g.rows.at(-1)[3]-y+48
  const c=document.createElement('canvas')
  c.width=800;c.height=h
  const ctx=c.getContext('2d')
  ctx.drawImage(v.blank,0,-y)
  const paper=ctx.getImageData(0,0,800,h).data
  const shown=v.ctx.getImageData(0,y,800,h).data
  return paper.some((v,i)=>i%4===0 && v<80) && paper.every((v,i)=>v===shown[i])
 }),true)
 await p.evaluate(()=>{clips.length=0;jump(83)})
 await p.waitForSelector('figure:last-child img')
 await p.waitForTimeout(450)
 assert.deepEqual(await p.evaluate(()=>clips),[])
 assert.equal(await p.evaluate(()=>readerScenes[6].at(-1).reveal),undefined)
 assert.equal(await p.locator('#pdf').getAttribute('title'),'Скачать главу в PDF')
 await p.click('footer button')
 assert.equal(await p.locator('main figure').count(),65)
 assert.equal(await p.locator('footer button').innerText(),'Далее · Расходы великой секты →')
 await p.evaluate(()=>{clips.length=lengths.length=0;jump(5)})
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['8.6.1'].clips.ru)
 await p.evaluate(()=>jump(26))
 await p.waitForFunction(()=>main.children[26].letters?.items[0].count===4)
 // A double-resolution stage keeps the same logical scroll and audio coordinates.
 await p.evaluate(()=>{clips.length=lengths.length=0;jump(32)})
 await p.waitForFunction(()=>main.children[32].letters?.blank)
 assert.ok(await p.evaluate(()=>{
  const {canvas}=main.children[32].letters
  return canvas.width===1600 && canvas.height===book[7][32][0]*2
 }))
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['8.33.1'].clips.ru)
 await p.evaluate(()=>{clips.length=lengths.length=0;jump(64)})
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['8.65.1'].clips.ru)
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
 await p.waitForFunction(()=>clips.length===2)
 assert.deepEqual(await p.evaluate(()=>[clips[1],lengths[1]]),takes['8.65.2'].clips.ru)
 await p.click('footer button')
 assert.equal(await p.locator('main figure').count(),42)
 assert.equal(await p.locator('footer button').innerText(),'Далее · Девушка моей мечты →')
 assert.equal(await p.evaluate(()=>readerScenes[8][31].reveal.groups.length),5)
 await p.evaluate(()=>{clips.length=lengths.length=0;jump(41)})
 await p.waitForFunction(()=>clips.length===1)
 assert.deepEqual(await p.evaluate(()=>[clips[0],lengths[0]]),takes['9.42.1'].clips.ru)
 await p.waitForTimeout(1550)
 assert.equal(await p.evaluate(()=>clips.length),1)
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
 await p.waitForFunction(()=>clips.length===2)
 assert.deepEqual(await p.evaluate(()=>[clips[1],lengths[1]]),takes['9.42.2'].clips.ru)
 await p.click('footer button')
 assert.equal(await p.locator('main figure').count(),75)
 await p.waitForFunction(()=>main.children[0].letters?.blank)
 assert.equal(await p.evaluate(()=>main.children[0].letters.canvas.width),1600)
 await p.evaluate(()=>jump(72))
 await p.waitForFunction(()=>main.children[72].letters?.items[0].count===3)
 for(const ch of await p.evaluate(()=>book.slice(10).map((_,i)=>10+i))){
  await p.click('footer button')
  await p.waitForSelector('figure:first-child img')
  assert.equal(await p.locator('main figure').count(),await p.evaluate(ch=>book[ch].length,ch))
 }
 assert.equal(await p.locator('footer button').innerText(),'К началу ↑')
 console.log('New chapters, abacus, sparring flashback, inner voice and final question passed')
 for (const [lang,label] of [['English','Back to start ↑'],['简体中文','回到开头 ↑']]){
  await p.selectOption('#lang',{label:lang})
  assert.equal(await p.locator('footer button').innerText(),label)
  await p.waitForSelector('figure:last-child img')
 }
 console.log('Chapter seven, empty speech balloons, translated navigation and silent finale passed')
 assert.deepEqual(errors,[])
 console.log('Autoplay, saved mute, dialogue, sword, punch and reduced motion passed')
 }finally{await b?.close();server.close()}
})
