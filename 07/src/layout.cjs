const fs=require('fs'),sharp=require('sharp'),{createCanvas,GlobalFonts}=require('@napi-rs/canvas')
const L=require('./layout.json'),words=require('./text.json'),ink='#17232b',jade='#104e55'
GlobalFonts.registerFromPath((process.env.FIRA_DIR||'/usr/share/fonts/opentype/fira')+'/FiraSansCondensed-Medium.otf','Measure')
const measure=createCanvas(1,1).getContext('2d')
const frame=n=>L.frames[n-1]
function script(n){
 let a=words[frame(n)]
 let [start,end]=L.slice[n]||[0,a.length]
 return a.slice(start,end)
}
function plan(v,n){
 let say=['речь','шёпот','за кадром'].includes(v.kind),thought=v.kind=='мысль',t=v.text,z=t.length>80?35:t.length>45?37:41
 let emph=[5,7,26,27,32,42,45,52,54,55].includes(n)&&t.length<20
 if(emph)z=49
 if(n===32)z=64
 if(n===8)z=36
 measure.font=z+'px Measure'
 let width=s=>measure.measureText(s).width
 let target=t.length<32?470:576
 let lines=['']
 for(let word of t.split(' ')){
 let next=(lines.at(-1)+' '+word).trim()
 if(width(next)>target)lines.push(word);else lines[lines.length-1]=next
 }
 if(n===8)lines=t.split(/ (?=Внучка|Классрук|Учитель\.|Хулиганка)/)
 if(n!==8&&lines.length>1&&lines.at(-1).length<8){
 let a=lines.at(-2).split(' ')
 if(a.length>=3){lines[lines.length-1]=a.pop()+' '+lines.at(-1);lines[lines.length-2]=a.join(' ')}
 }
 const lh=Math.ceil(z*1.21),w=Math.min(738,Math.ceil(Math.max(...lines.map(width))*(emph?1.12:1.04))+(say?114:78))
 return {...v,say,thought,z,lines,w,h:lh*lines.length+(say?60:52),lh,emph}
}
async function create(pc,n,key){
 const stage=require('./stages.json')[n]
 let ratio,src,solo
 if(stage){
  ratio=stage.ratio||1
 }else{
  const [num,j]=L.art[n]
  solo=num===0
  const tall=num===14
  src=sharp(solo?'art/echo'+j+'.png':'art/'+num+'.png')
  const {width:W,height:H}=await src.metadata()
  const cols=solo?[0,W]:tall?[0,508,1008,W]:[0,510,W]
  const rows=solo||tall?[0,H]:[0,511,num===1?1053:1023,H]
  const col=solo?0:j%(cols.length-1), row=solo?0:Math.floor(j/(cols.length-1))
  const [l,t,r,b]=L.crop[n]||[9,9,9,9]
  const left=cols[col]+l,topEdge=rows[row]+t
  const width=cols[col+1]-r-left,artHeight=rows[row+1]-b-topEdge
  src.extract({left,top:topEdge,width,height:artHeight})
  ratio=artHeight/width
 }
 let lines=script(n).map(v=>plan(v,n)),down=L.below.includes(n)&&lines.length===1
 let above=down?null:lines[0],below=down?lines[0]:lines[1],gap=53
 let y=45+(above?above.h+gap:0),foot=(below?below.h+gap:0)+(n===1?260:n===84?106:53)
 let w=Math.min(L.width[n]||730,Math.floor((1280-y-foot)/ratio)),h=Math.round(w*ratio),x=Math.floor((800-w)/2),height=y+h+foot
 if(w<360)throw Error('Insufficient space '+n+' '+w)
 const {call,cmd}=pc
 await call('doc.new',{name:'Глава 7 · '+key,width:800,height,resolution:72,background:'white'})
 async function add(name,buffer){
 const path='work/'+key+'-layer.png'
 fs.writeFileSync(path,buffer)
 const placed=await call('doc.place',{path,fit:false,center:[400,height/2]})
 await cmd('layer.rasterize.smartObject',{layer:placed.layer})
 await cmd('layer.renameLayer',{name})
 fs.unlinkSync(path)
 }
 async function artwork(name,input,dx=0,dy=0){
  await add(name,await sharp({create:{width:800,height,channels:4,background:'#00000000'}})
    .composite([{input,left:x+dx,top:y+dy}]).png().toBuffer())
 }
 if(stage)await require('../../reader/stage.cjs').render(stage,w,h,artwork)
 else await artwork(solo?'Воспоминание':'Рисунок',await src.resize(w,h).png().toBuffer())
 function layer(){let c=createCanvas(800,height),g=c.getContext('2d');g.lineJoin='round';g.lineCap='round';return g}
 function box(g,x,y,w,h,fill,stroke=null,r=0,d=3.5){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
 if(stroke){g.strokeStyle=stroke;g.lineWidth=d;g.stroke()}
 }
 let g=layer();box(g,x+1.6,y+1.6,w-3.2,h-3.2,'transparent',ink,0,3.2)
 if(n==1)box(g,0,height-212,800,212,'#12383f')
 await add('Рамка',g.canvas.toBuffer('image/png'))
 async function type(name,text,x,y,size,weight,color,leading=Math.ceil(1.2*size)){
 let res=await cmd('type.create',{name,text,x,y,size,font:'Fira Sans Condensed',weight,leading,align:'center',color})
 let [a,b,c,d]=res.bounds
 if(a<0||b<0||c>800||d>height)throw Error('Text outside '+key+JSON.stringify(res))
 return res.bounds
 }
 if(n===1){await type('Название','ШКОЛА УЧИТЕЛЯ',400,height-97,89,900,'#fff9e6');await type('Глава','ГЛАВА 7   /   ШКОЛА УЧИТЕЛЯ',400,height-32,29,500,'#f6c372')}
 if(n===5){
  await type('Вывеска школы','ШКОЛА УЧИТЕЛЯ',x+w*.52,y+h*.181,34,800,'#ffda87')
 }
 for(let [k,s] of lines.entries()){
 let top=s===above,dy=top?1:-1,Y=top?45:y+h+gap,tip=x+w*(L.speaker[n]?.[k]??.5)
 let center=s.say?400+(tip-400)*.72:top?306:494
 let cx=Math.round(Math.min(770-s.w/2,Math.max(30+s.w/2,center))),X=cx-s.w/2
 g=layer()
 if(s.say){

 box(g,X,Y,s.w,s.h,'white',ink,Math.min(83,s.h/2))
 g.setLineDash([])
 if(s.kind!=='за кадром' && ![68,70].includes(n)){
 let root=Math.max(cx-s.w*.225,Math.min(cx+s.w*.225,tip+(tip<400?55:-55)))
 let end=gap+Math.round(h*(.015))
 g.save();g.translate(root,top?Y+s.h-2:Y+2);g.scale(1,dy)
 g.beginPath();g.moveTo(-17,-5);g.quadraticCurveTo(-15,end*.34,tip-root,end);g.quadraticCurveTo(14,end*.39,17,-5)
 g.fillStyle='white';g.fill();g.stroke();box(g,-20,-11,40,10,'white');g.restore()}
 }else if(s.thought){
 box(g,X,Y,s.w,s.h,'#e2f5f2',null,20)
 for(let [z,r] of [[15,9],[34,5]]){g.beginPath();g.arc(x+w*.48-z*.35,(top?Y+s.h:Y)+dy*z,r,0,Math.PI*2);g.fillStyle='#73aba9';g.fill()}
 }else{box(g,X+6,Y+6,s.w,s.h,'#ecaa43');box(g,X,Y,s.w,s.h,'#fffaef',ink)}
 await add('Облако '+(k+1)+' · '+s.role,g.canvas.toBuffer('image/png'))
 let base=Math.round(Y+s.h/2-(s.lines.length-1)*s.lh/2+s.z*.34)
 let [a,b,c,d]=await type(s.role+' · '+s.kind+' '+(k+1),s.lines.join('\n'),cx,base,s.z,s.emph?800:500,s.thought?jade:ink,s.lh)
 if(a<X+16||c>X+s.w-16||b<Y+9||d>Y+s.h-9)throw Error('Text too close '+key+' '+[a,b,c,d,X,Y,s.w,s.h])
 }
 await call('doc.save',{path:(stage?'work/':'pages/')+key+'.pcraft'})
}
module.exports={create,frame,script}
