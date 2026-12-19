const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('node:assert/strict')
const script=fs.readFileSync('docs/book.js','utf8'),first=JSON.parse(script.slice(11,-2))[0][0][1]
let attempts=0
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 let path=url.pathname==='/'?'/index.html':url.pathname
 if(path==='/book.js'&&!url.search){res.setHeader('Content-Type','text/javascript');res.end(script.replace(first,'aaaaaaaaaaaaaaaaaa'));return}
 if(path==='/p/'+first+'.jpg'&&attempts++===0){res.writeHead(503);res.end();return}
 if(!/^\/[a-z0-9./-]+$/.test(path)||path.includes('..')||!fs.existsSync('docs'+path)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'js':'text/javascript','html':'text/html','webp':'image/webp','jpg':'image/jpeg'})[path.split('.').pop()])
 fs.createReadStream('docs'+path).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 let b
 try{
 b=await chromium.launch({headless:true})
 let p=await b.newPage()
 p.on('pageerror',console.error)
 await p.goto('http://127.0.0.1:'+server.address().port+'/?ch=1&lang=ru')
 await p.waitForSelector('figure:first-child img',{timeout:15000})
 assert.ok((await p.locator('figure:first-child img').getAttribute('src')).includes(first))
 assert.ok(attempts>=2)
 console.log('Stale index and 503 recovered',attempts)
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 console.log('Service worker installed')
 }finally{await b?.close();server.close()}
})
