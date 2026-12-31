const fs=require('fs'), sharp=require('sharp'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {items,pages}=require('./items.cjs'),tr=require('./translations.json'),crypto=require('crypto')
const {episodes,number}=require('./chapters.cjs')
const total=475+episodes.reduce((sum,c)=>sum+require("../"+number(c)+"/src/layout.json").frames.length,0)
if(pages.length!==total||items.some(t=>tr[t]?.length!==2))throw Error('Missing pages or translations')
for(const [f,w] of Object.entries({s:'Medium',b:'Heavy',h:'HeavyItalic',i:'MediumItalic',r:'Medium'}))
 GlobalFonts.registerFromPath((process.env.FIRA_DIR||'/usr/share/fonts/opentype/fira')+'/FiraSansCondensed-'+w+'.otf','Letter'+f)
const light='#fff9e6',gold='#ffda87',ink='#17232b',jade='#104e55'
function pc(l){
 if(l.slots)return l
 const [left,top,width,h]=l.b,n=l.name
 const heavy=!n.includes(' · ')||l.z>=47||(!l.chapter&&l.id>=376)
 let col=n.includes('мысль')||n==='Финал'?jade:ink
 if(/^(Название|Представление|Время|Ступень|Слева|Справа|Имя|Сведения)/.test(n))col=light
 if(/^(Глава|Персонаж|Знамя|Поединок|Участник|Техника)/.test(n)||l.id===380)col=gold
 if(n==='Вывеска'||n.startsWith('Объявление'))col=n==='Объявление 0'?'#973825':'#442016'
 if(n==='Вывеска школы')col=gold
 if(n==='Удар'||n==='Усиление')col=l.id===366?jade:'#a13719'
 if(l.chapter===6&&n.startsWith('Надпись')&&l.card)col=light
 const w=({'Название':750,'Глава':720,'Вывеска':490,'Время':398,'Слева':326,'Справа':326,'Сведения':610,'Представление':395,'Знамя':54,'Финал':650,'Ступень':550,'Персонаж':520,'Техника':570,'Удар':700})[n]||
 (/^(Участник|Ступень |Имя)/.test(n)?348:n.startsWith('Восприятие')?112:width+26)
 return {...l,x:left+width/2,y:top+h/2,w,col,f:heavy?'b':'s'}
}
function letter(ctx,src,t,zh){
 const l=src.b?pc(src):src
 const {x,w,f,col,m,stroke,d}=l
 const y=m?(l.y+l.end)/2:l.y
 const vertical=l.name==='Знамя', count=l.slots||l.t.split('\n').length
 const maxH=count*1.21*l.z
 let z=zh?Math.round(l.z*.95):l.z,lines
 ctx.save()
 if(m)ctx.setTransform(...m)
 for(;z>=9;z--){
  ctx.font=zh?((f==='b'||f==='h'?'bold ':'')+z+'px "Noto Sans CJK SC"'):z+'px Letter'+f
  if(vertical){lines=Array.from(t);if(z*1.13*lines.length<=maxH)break;continue}
  lines=['']
  let join=zh?'':' '
  for(const part of (zh?t.match(/.[，！？、。…？！：]*/gu):t.split(' '))){
   let line=(lines.at(-1)+join+part).trim()
   if(lines.at(-1)&&ctx.measureText(line).width>w)lines.push(part)
   else lines[lines.length-1]=line
  }
  if(lines.length*z*1.16<=maxH+3&&lines.every(s=>ctx.measureText(s).width<=w+2))break
 }
 if(z<l.z*.64)console.log('fit',l.id,z,t)
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.fillStyle=col
 const pitch=z*1.16
 lines.forEach((s,i)=>{
  const a=ctx.measureText(s),cy=y+(i-(lines.length-1)/2)*pitch+(a.actualBoundingBoxAscent-a.actualBoundingBoxDescent)/2
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=d;ctx.strokeText(s,x,cy,w)}
  ctx.fillText(s,x,cy,w)
 })
 ctx.restore()
}
const site='docs',images=site+'/p'
fs.mkdirSync(images,{recursive:true})
const hash=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,18)
async function encode(src){
 const {data,info}=await sharp(src).flatten({background:'#ffffff'}).jpeg({quality:88,progressive:true,chromaSubsampling:'4:2:0'}).toBuffer({resolveWithObject:true})
 const name=hash(data)
 if(!fs.existsSync(images+'/'+name+'.jpg')||!fs.existsSync(images+'/'+name+'.webp')){
  fs.writeFileSync(images+'/'+name+'.jpg',data)
  await sharp(data).resize(144).webp({quality:55}).toFile(images+'/'+name+'.webp')
 }
 return [name,info.height,data.length,info.width]
}
const scenes=require('./scenes.cjs')(pages)
const reveals=require('./reveals.cjs')
async function page(panel){
 const {dir,ch,k,layers}=panel
 const translations=[]
 const src=dir+'/'+k
 const ru=await encode(+ch<=2?ch+'/pages/'+k+'.jpg':src+'-ru.png')
 const a=[ru]
 // Scene positions and page heights use the reader's 800-unit grid.
 const scale=ru[3]/800,scene=scenes[ch-1][k-1]
 if(!Number.isInteger(scale)||ru[1]%scale)throw Error('Invalid image scale '+src)
 if(scale>1)scene.scale=scale
 ru[1]/=scale
 if(!layers.length)return [ru,ru,ru]
 const im=await loadImage(src+'.png')
 if(ru[1]*scale!==im.height||ru[3]!==im.width)throw Error(src)
 for(let i=0;i<2;i++){
  const c=createCanvas(im.width,im.height),ctx=c.getContext('2d')
  ctx.drawImage(im,0,0)
  ctx.scale(scale,scale)
  for(const l of layers)letter(ctx,l,tr[items[l.id]][i],i===1)
  const png=c.toBuffer('image/png')
  translations.push(png)
  a.push(await encode(png))
 }
 await reveals(panel,scene,translations,im.height,encode)
 return a
}
;(async()=>{
 const book=[]
 for(let i=0;i<pages.length;i+=6){
  const part=pages.slice(i,i+6)
  const rows=await Promise.all(part.map(page))
  rows.forEach((row,j)=>{
   const p=part[j],chapter=book[p.ch-1]??=[]
   chapter.push([row[0][1],...row.map(x=>x[0])])
  })
 }
 for(const [i,chapter] of book.entries()){
  const cover=chapter[0][1]
  await sharp(images+'/'+cover+'.jpg').resize(142,142,{position:'centre'}).webp({quality:85}).toFile(site+'/'+i+'.webp')
 }
 const used=new Set(book.flat().flatMap(r=>r.slice(1)))
 fs.writeFileSync(site+'/book.js','const book='+JSON.stringify(book)+';\n')
 fs.writeFileSync(site+'/scenes.js','window.readerScenes='+JSON.stringify(scenes)+';\n')
 console.log(book.map(x=>x.length),used.size)
})()
