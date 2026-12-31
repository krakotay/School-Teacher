// Check a staged conversation followed by a second illustration in the same strip.
const {chromium}=require('playwright')
const http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict')
const takes=require('./voices.json')
const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const file='docs'+(path==='/'?'/index.html':path)
 if(!/^docs\/[a-z0-9./-]+$/.test(file)||file.includes('..')||!fs.existsSync(file)){
  res.writeHead(404);res.end();return
 }
 const mime={js:'text/javascript',html:'text/html',webp:'image/webp',jpg:'image/jpeg',mp3:'audio/mpeg'}
 res.setHeader('Content-Type',mime[file.split('.').at(-1)])
 fs.createReadStream(file).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--autoplay-policy=no-user-gesture-required']})
  const p=await browser.newPage({viewport:{width:360,height:640}})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',error=>errors.push(error.message))
  await p.addInitScript(()=>{
   window.tape=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    tape.push(args.slice(1,3))
    return start.apply(this,args)
   }
  })
  await p.goto('http://127.0.0.1:'+server.address().port+'/?ch=11&lang=ru')
  await p.waitForFunction(()=>document.querySelectorAll('figure').length===65)
  await p.evaluate(()=>{tape.length=0;jump(1)})
  await p.waitForFunction(()=>main.children[1].done)
  assert.equal(await p.evaluate(()=>readerScenes[10].flatMap(s=>s.lines).length),64)
  await p.click('footer button')
  await p.waitForFunction(()=>main.children.length===58)
  assert.equal(await p.evaluate(()=>readerScenes[11][32].lines.map(l=>l.voice).join()),'senior,junior')
  assert.equal(await p.evaluate(()=>readerScenes[11][45].reveal.groups.length),4)
  for(const [lang,index] of [['ru',0],['en',1],['zh',2]]){
   if(index)await p.selectOption('#lang',{index})
   await p.evaluate(()=>{tape.length=0;openChapter(11,57)})
   await p.waitForFunction(()=>tape.length===1)
   assert.deepEqual(await p.evaluate(()=>tape[0]),takes['12.58.1'].clips[lang])
   await p.waitForTimeout(450)
   assert.equal(await p.evaluate(()=>tape.length),1)
   await p.evaluate(()=>jump(57,.33))
   await p.waitForFunction(()=>tape.length===2)
   assert.deepEqual(await p.evaluate(()=>tape[1]),takes['12.58.2'].clips[lang])
   await p.waitForTimeout(450)
   assert.equal(await p.evaluate(()=>tape.length),2)
   await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
   await p.waitForFunction(()=>tape.length===3)
   assert.ok(await p.evaluate(()=>tape[2][0]===0 && Math.abs(tape[2][1]-1.8)<.05))
   await p.evaluate(()=>jump(57,.55))
   await p.waitForTimeout(300)
   assert.equal(await p.evaluate(()=>tape.length),3)
   console.log(lang,'final dialogue, scroll pause and single page turn passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser?.close();server.close()}
})
