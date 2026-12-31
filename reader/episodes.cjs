// Build vertical strips directly from artwork and staged scenes. All language variants
// share the same composition and balloon outlines.
const fs=require('node:fs')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const manuscript=require('./manuscript.cjs')
const translations=require('./translations.json')
const stage=require('./stage.cjs')
const {number,episodes}=require('./chapters.cjs')
const dir=process.env.FIRA_DIR||'/usr/share/fonts/opentype/fira'
for(const [key,face] of [['s','Medium'],['b','Heavy']])
 GlobalFonts.registerFromPath(dir+'/FiraSansCondensed-'+face+'.otf','Letter'+key)
const ctx=createCanvas(1,1).getContext('2d')
const ink='#17232b',gold='#ffda87',jade='#104e55'
const memory=require('./memory.cjs')
function source(ch,id){
 if(id.image)return [number(id.chapter||ch)+'/art/frames/'+id.image+'.webp']
 if(id==='town')return ['08/art/inserts.webp',6,630,619,606]
 if(id==='grin')return ['08/art/inserts.webp',638,630,617,606]
 if(ch!==9||!Number.isInteger(id))throw Error('Invalid art source '+JSON.stringify(id))
 const n=id-1
 return ['09/art/'+(1+Math.floor(n/12))+'.webp',n%3*362+6,Math.floor(n%12/3)*362+6,350,350]
}
const images=new Map()
async function draw(g,ch,id,x,y,w,h,scale=1){
 if(id.stage||id==='hero'||id==='visitors'){
  const scene=require('../'+number(id.chapter||ch)+'/src/'+(id.stage||id)+'.json')
  await stage.render(scene,w*scale,h*scale,async(_,png)=>g.drawImage(await loadImage(png),x,y,w,h))
 }else{
  const [path,...crop]=source(ch,id)
  // Only cache shared sheets. Full-size paintings are used once.
  if(id.image){
   g.drawImage(await loadImage(path),x,y,w,h)
  }else{
   if(!images.has(path))images.set(path,await loadImage(path))
   g.drawImage(images.get(path),...crop,x,y,w,h)
  }
 }
 if(id.memory)memory(g,x*scale,y*scale,w*scale,h*scale)
 g.strokeStyle=ink;g.lineWidth=3.5;g.strokeRect(x+2,y+2,w-4,h-4)
}
function wrap(t,z,w,face,zh){
 ctx.font=zh?z+'px "Noto Sans CJK SC"':z+'px Letter'+face
 const lines=['']
 for(const part of (zh?t.match(/.[，！？、。…？！：]*/gu):t.split(' '))){
  const next=(lines.at(-1)+(zh?'':' ')+part).trim()
  if(lines.at(-1)&&ctx.measureText(next).width>w)lines.push(part)
  else lines[lines.length-1]=next
 }
 return lines
}
function plan(line,tip,ledger){
 const {text,kind}=line
 const note=kind==='справка',thought=kind==='мысль'
 const emph=/^(ЩЁЛК|ТУК!|ШУРХ!|БАХ!|БУ[-У]*М|4800 СЕРЕБ|Квази-ВО)/u.test(text)
 const z=ledger?35:emph?(text==='БУМ!'?79:48):text.length>85?35:text.length>40?38:42
 const face=emph||ledger&&text.startsWith('Всего')?'b':'s'
 const variants=[text,...translations[text]]
 const pad=note||thought?64:110
 let w=ledger?730:Math.min(738,Math.max(287,...variants.map((s,i)=>{
  const lines=wrap(s,z,630,face,i===2)
  return Math.ceil(Math.max(...lines.map(l=>ctx.measureText(l).width)))+pad
 })))
 const lines=variants.map((s,i)=>wrap(s,z,w-pad,face,i===2))
 const slots=Math.max(...lines.map(a=>a.length))
 const h=Math.ceil(z*1.22)*slots+(ledger?25:56)
 const cx=Math.round(Math.max(30+w/2,Math.min(770-w/2,400+((tip??.5)-.5)*455)))
 return {...line,z,face,note,thought,tip,w,h,cx,emph,pad,slots,ru:lines[0]}
}
function box(g,x,y,w,h,r,fill,stroke){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
 if(stroke){g.strokeStyle=stroke;g.lineWidth=3.5;g.stroke()}
}
function balloon(g,s,y,top,ledger,index){
 const {w,h,cx,tip}=s,x=cx-w/2
 if(ledger){
  box(g,x,y,w,h,0,index===0||index===4?'#fae4b4':'#fffaef','#b58453')
 }else if(s.note){
  box(g,x+6,y+6,w,h,0,'#ecaa43')
  box(g,x,y,w,h,0,'#fffaef',ink)
 }else if(s.thought){
  box(g,x,y,w,h,22,'#e2f5f2')
  for(const [d,r] of [[15,9],[35,5]]){
   g.beginPath();g.arc(cx-d*.42,top?y+h+d:y-d,r,0,Math.PI*2);g.fillStyle='#73aba9';g.fill()
  }
 }else{
  box(g,x,y,w,h,Math.min(80,h/2),'white',ink)
  if(tip==null||s.kind==='за кадром')return
  const target=60+680*tip,root=Math.min(cx+w*.21,Math.max(cx-w*.21,target+(tip<.5?56:-56)))
  g.save();g.translate(root,top?y+h-2:y+2);g.scale(1,top?1:-1)
  g.beginPath();g.moveTo(-18,-5);g.quadraticCurveTo(-14,24,target-root,67)
  g.quadraticCurveTo(14,24,18,-5);g.fillStyle='white';g.fill();g.stroke()
  box(g,-21,-10,42,10,0,'white');g.restore()
 }
}
async function page(ch,n,layout,story,dest){
 const ledger=ch===9&&n===32,cover=n===1
 const art=[].concat(layout.frames[n-1])
 const lines=story.frames[n-1].map((v,i)=>plan(v,layout.focus[n]?.[i],ledger))
 // Compose at device resolution while keeping layout positions in 800 units.
 const scale=art.some(id=>id.stage||id.image||id.pair)?2:1
 const above=ledger||lines.length===1&&layout.below.includes(n)?null:lines[0]
 const below=lines.filter(l=>l!==above)
 // An establishing shot precedes the two duellists' cards.
 const spectators=art[0]==='visitors'?art.shift():null
 const topMargin=spectators?866:42
 const artY=topMargin+(above?above.h+54:0)
 const gap=ch>=10?24:0
 const foot=below.length?58+(below.length-1)*gap+below.reduce((h,l)=>h+l.h,0):0
 const big=ch>=10?art.some(p=>p.height>p.width):ch===8?[4,14,32,39,43,48,49,56,58,62,65].includes(n):[1,22,28,30,33,38,42].includes(n)
 const w=Math.min(big||cover?784:730,art.length===1&&!spectators?1280-artY-foot-58:730)
 const dims=art.map(id=>{
  if(id.stage||id.image||id.pair){
   if(![id.width,id.height].every(v=>Number.isInteger(v)&&v>0))throw Error("Invalid dimensions "+ch+"/"+n)
   return {id,width:id.width,h:id.height}
  }
  const width=art.length===1?w:big?780:674
  return {id,width,h:id==='hero'?Math.round(width*1.38):width}
 })
 let y=artY
 // A final silent beat can follow the conversation, with its own caption.
 const coda=art.at(-1).afterDialogue?dims.pop():null
 for(const d of dims){d.y=y;y+=d.h+40}
 const end=y-40
 if(coda){
  coda.y=end+foot-lines.at(-1).h+coda.id.afterDialogue
  dims.push(coda)
 }
 const height=end+foot+(coda?coda.id.afterDialogue+coda.h+54:0)+(cover?250:big?100:58)
 const g=createCanvas(800*scale,height*scale).getContext('2d'),layers=[]
 g.scale(scale,scale)
 g.fillStyle='white';g.fillRect(0,0,800,height)
 g.lineJoin='round';g.imageSmoothingQuality='high'
 if(spectators)await draw(g,ch,spectators,10,42,780,780,scale)
 for(const {id,width,y,h} of dims){
  const x=(800-width)/2
  if(id.pair){
   const side=(width-12)/2
   for(const [i,panel] of id.pair.entries())await draw(g,ch,panel,x+i*(side+12),y,side,h,scale)
  }else await draw(g,ch,id,x,y,width,h,scale)
 }
 function lettering(name,t,cx,cy,z,w,f,col,slots){
  layers.push({name,t,x:cx,y:cy,z,w,f,col,slots,b:[cx-w/2,cy-slots*z*.6,w,slots*z*1.2]})
 }
 if(cover){
  box(g,0,height-211,800,211,0,'#12383f')
  lettering('Название','ШКОЛА УЧИТЕЛЯ',400,height-128,85,742,'b','#fff9e6',1)
  lettering('Глава','ГЛАВА '+ch+' / '+story.title.toUpperCase(),400,height-47,31,734,'s',gold,1)
 }
 y=end+54
 for(const [i,s] of lines.entries()){
  if(coda&&s===lines.at(-1))y=coda.y+coda.h+54
  const top=s===above,Y=top?topMargin:y
  balloon(g,gap&&!top&&s!==below[0]?{...s,tip:null}:s,Y,top,ledger,i)
  lettering(s.role+' · '+s.kind+' '+(i+1),s.ru.join('\n'),s.cx,Y+s.h/2,s.z,s.w-s.pad,s.face,s.thought?jade:s.emph?'#a13719':ink,s.slots)
  if(!top)y+=s.h+gap
 }
 const k=dest+'/'+String(n).padStart(3,'0')
 const bare=g.canvas.toBuffer('image/png')
 if(layers.length)fs.writeFileSync(k+'.png',bare)
 for(const l of layers){
  g.font=l.z+'px Letter'+l.f;g.fillStyle=l.col;g.textAlign='center'
  const parts=l.t.split('\n')
  for(const [i,line] of parts.entries()){
   const m=g.measureText(line)
   if(m.width>l.w+1)throw Error('Overflow '+k+' '+line)
   g.fillText(line,l.x,l.y+(i-(parts.length-1)/2)*l.z*1.2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
  }
 }
 fs.writeFileSync(k+'-ru.png',layers.length?g.canvas.toBuffer('image/png'):bare)
 fs.writeFileSync(k+'.json',JSON.stringify(layers))
}
async function build(ch){
 const dest='reader/work/'+number(ch)
 fs.mkdirSync(dest,{recursive:true})
 const layout=require('../'+number(ch)+'/src/layout.json'),story=manuscript(ch)
 if(story.frames.length!==layout.frames.length)throw Error('Frame count '+ch)
 for(let n=1;n<=story.frames.length;n++)await page(ch,n,layout,story,dest)
 console.log(ch,story.title,story.frames.length)
}
if(require.main===module)(async()=>{for(const ch of process.argv.length>2?process.argv.slice(2).map(Number):episodes)await build(ch)})()
module.exports=build
