require("fs").mkdirSync("work",{recursive:true}); require("fs").mkdirSync("release",{recursive:true}); require("fs").mkdirSync("pages",{recursive:true})
const fs=require('fs'),sharp=require('sharp'),{PDFDocument}=require('pdf-lib'),crypto=require('crypto')
const {frame,create,script}=require('./src/layout.cjs')
const args=process.argv.slice(2),edit=args.includes('--redraw'),init=args.includes('--init'),check=args.includes('--check'),indices=args.filter(x=>/^\d+$/.test(x)).map(Number)
const stages=require('./src/stages.json')
const order=Array.from({length:require("./src/layout.json").frames.length},(_,i)=>i+1)
const z=n=>String(n).padStart(3,'0'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const file='work/cache.json',cache=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{}
const pc=require('./src/pc.cjs')()
async function build(){
 for(const [j,n] of order.entries()){
 let id=j+1,key=z(id),doc=(stages[n]?'work/':'pages/')+key+'.pcraft',path='work/'+key+'.png'
 if(indices.length&&!indices.includes(id))continue
 if(edit&&!indices.length)throw Error('Use --redraw with page numbers')
 if(stages[n]||edit||init&&!fs.existsSync(doc)){
 console.log('Create',key,frame(n))
 await create(pc,n,key)
 await pc.call('doc.close')
 }
 if(!fs.existsSync(doc))throw Error('Missing '+doc)
 if(cache[key]?.bounds&&cache[key].hash===hash(doc)&&fs.existsSync(path)&&!args.includes('--refresh'))continue
 await pc.call('doc.open',{path:doc})
 let {layers,width,height}=await pc.call('doc.inspect')
 if(width!==800||height>1280)throw Error('Invalid dimensions '+key)
 let texts=layers.filter(l=>l.kind=='Type').reverse().map(l=>({name:l.name,text:l.text.text.replace(/\s+/g,' ')}))
 await pc.call('doc.save',{path})
 await pc.call('doc.close')
 cache[key]={hash:hash(doc),bounds:layers.find(l=>l.name==="Рамка")?.bounds,texts,height,frame:frame(n),tile:n}
 fs.writeFileSync(file,JSON.stringify(cache,null,2))
 }
 if(indices.length)return
 const pdf=await PDFDocument.create();pdf.setTitle('Школа Учителя · Глава 7. Школа Учителя')
 let html='<!doctype html><html lang="ru"><meta charset="utf-8"><title>Школа Учителя · Глава 7. Школа Учителя</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#142b31}main{margin:auto;max-width:620px;background:white}img{display:block;width:100%;height:auto}</style><main>'
 let files=[],original=[],actual=[]
 for(const [j,n] of order.entries()){
 let key=z(j+1),{height,texts}=cache[key]
 const image=await require('../reader/flashbacks.cjs')('07',key,'work/'+key+'.png',cache[key].bounds)
 let buf=await sharp(image).jpeg({quality:93,mozjpeg:true,chromaSubsampling:'4:4:4'}).toBuffer()
 files.push(key+'.jpg');fs.writeFileSync('work/'+key+'.jpg',buf)
 let pic=await pdf.embedJpg(buf);pdf.addPage([480,height*.6]).drawImage(pic,{x:0,y:0,width:480,height:height*.6})
 let alt=texts.map(l=>l.name+' '+l.text).join(' ').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
 html+='<img id="p'+key+'" alt="'+alt+'" width="800" height="'+height+'" src="data:image/jpeg;base64,'+buf.toString('base64')+'">'
 actual.push(...texts.filter(l=>l.name.includes(' · ')).map(l=>l.text))
 original.push(...script(n).map(l=>l.text))
 }
 if(check){
 const assert=require('node:assert/strict')
 assert.deepEqual(actual,original)
 assert.deepEqual(original,Object.values(require('./src/text.json')).flat().map(x=>x.text))
 console.log('Checked',actual.length,'lines')
 }
 const root='release/School-07'
 fs.writeFileSync(root+'.html',html+'</main></html>');fs.writeFileSync(root+'.pdf',await pdf.save())
 console.log('Pages:',files.length)
}
build().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>pc.end())
