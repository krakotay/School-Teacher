// Russian release edition. The site also builds translations and audio cues.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const sharp=require('sharp')
const {PDFDocument}=require('pdf-lib')
const manuscript=require('./manuscript.cjs')
const build=require('./episodes.cjs')

async function publish(ch){
 const story=manuscript(ch)
 await build(ch)
 const chapter=String(ch).padStart(2,'0'),work='reader/work/'+chapter
 const dir=chapter+'/release',root=dir+'/School-'+chapter
 fs.mkdirSync(dir,{recursive:true})
 const title='Школа Учителя · Глава '+ch+'. '+story.title
 const pdf=await PDFDocument.create()
 pdf.setTitle(title)
 const files=[]
 let html='<!doctype html><html lang="ru"><meta charset="utf-8"><title>'+title+'</title>'+
  '<meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<style>body{margin:0;background:#192c30}main{max-width:620px;background:white;margin:auto}img{display:block;width:100%;height:auto}</style><main>'
 for(const [i,lines] of story.frames.entries()){
  const k=String(i+1).padStart(3,'0')
  const jpg=await sharp(work+'/'+k+'-ru.png').jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer()
  const pic=await pdf.embedJpg(jpg)
  const size=pic.scale(480/pic.width)
  pdf.addPage([size.width,size.height]).drawImage(pic,{x:0,y:0,...size})
  const alt=lines.map(l=>l.role+' · '+l.text).join(' ').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  html+='<img id="p'+k+'" alt="'+alt+'" width="'+pic.width+'" height="'+pic.height+'" src="data:image/jpeg;base64,'+jpg.toString('base64')+'">'
  fs.writeFileSync(work+'/'+k+'.jpg',jpg)
  files.push(k+'.jpg')
 }
 fs.writeFileSync(root+'.html',html+'</main></html>')
 fs.writeFileSync(root+'.pdf',await pdf.save())
 const zip=path.resolve(root+'-Webtoon.zip')
 execFileSync('zip',['-q','-0','-FS',zip,...files],{cwd:work})
 execFileSync('unzip',['-tq',zip])
}

;(async()=>{for(const ch of process.argv.slice(2))await publish(Number(ch))})()
