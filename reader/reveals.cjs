// Derive masks from the actual typeset pixels. This also handles perspective,
// revised Russian layouts and vertical Chinese without shipping browser fonts.
const sharp=require('sharp')

function bands(base,paint,height,width){
 const rows=[]
 for(let y=0;y<height;y++){
  let left=width,right=0
  for(let x=0,i=y*width*3;x<width;x++,i+=3){
   if(Math.abs(base[i]-paint[i])+Math.abs(base[i+1]-paint[i+1])+Math.abs(base[i+2]-paint[i+2])<36)continue
   left=Math.min(left,x)
   right=x+1
  }
  if(!right)continue
  const last=rows.at(-1)
  if(last && y<=last[3]+2){
   last[0]=Math.min(last[0],left)
   last[2]=Math.max(last[2],right)
   last[3]=y+1
  }else rows.push([left,y,right,y+1])
 }
 return rows
}

function center(l){
 if(l.b)return l.b[1]+l.b[3]/2
 const [,b,,d,,ty]=l.m
 return b*l.x+d*(l.y+l.end)/2+ty
}
function cues(page,scene){
 const cues=[]
 for(const l of page.layers){
  const y=Math.round(center(l))
  const line=scene.lines.findIndex(s=>Math.abs(s.y-y)<3)
  const shout=page.ch==='01'&&page.k==='060'&&y<200
  const voice=shout?0:line
  const key=page.ch+'/'+page.k
  let kind=voice>=0?'speech':l.role==='N'||l.name?.startsWith('Автор')?'story':'label'
  if(/^(БУ[-У]*М!|БАХ!|ШУРХ!|ТУК!)/.test(l.t)||shout||l.name==='Удар'||l.name==='Усиление'||key==='08/058'||key==='01/016')kind='impact'
  if(voice<0 && l.name?.includes(' · речь '))kind='story'
  if(key==='02/058'||key==='07/049'||l.name==='Счёты')kind='story'
  if(l.name==='Финал'||l.t.startsWith('КОНЕЦ'))kind='end'
  // Marks printed on the same book, paired stats and split exclamations
  // belong together. Keep the two speakers of an exchange independent.
  const prev=cues.find(c=>voice>=0?c.voice===voice:c.kind===kind&&Math.abs(c.y-y)<12)
  if(prev)continue
  cues.push({y:shout?105:y,kind,voice})
 }
 return cues.sort((a,b)=>a.y-b.y)
}
function nearest(groups,y){
 return groups.reduce((a,b)=>Math.abs(a.y-y)<=Math.abs(b.y-y)?a:b)
}
function assign(groups,rects,field,scale){
 for(const [x,y,r,b] of rects){
  const group=nearest(groups,(y+b)/(2*scale))
  const box=[Math.max(0,x-3),y,Math.min(800*scale,r+3),b]
  group.rows[field].push(box)
 }
}
async function pixels(input,height,width){
 return sharp(input).extract({left:0,top:0,width,height}).flatten({background:'white'}).removeAlpha().raw().toBuffer()
}
module.exports=async function reveals(page,scene,translations,height,encode){
 const file=page.dir+'/'+page.k
 const scale=scene.scale||1,width=800*scale
 const blank=file+'.png'
 const groups=cues(page,scene)
 for(const g of groups)g.rows=[[],[],[]]
 const empty=await pixels(blank,height,width)
 const [paper]=await encode(blank)
 for(const [lang,input] of [file+'-ru.png',...translations].entries()){
  const rows=bands(empty,await pixels(input,height,width),height,width)
  assign(groups,rows,lang,scale)
 }
 // A projected label can share all its scanlines with an adjacent label.
 // Never silently coalesce two different speakers.
 for(const i of scene.lines.keys()){
  const cue=groups.find(g=>g.voice===i)
  if(!cue || cue.rows.some(rows=>!rows.length))
   throw Error('Missing speech mask '+page.ch+'/'+page.k+' line '+(i+1))
 }
 scene.reveal={paper,groups:groups.filter(g=>g.rows.some(rows=>rows.length))}
}
