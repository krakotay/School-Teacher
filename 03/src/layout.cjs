const fs=require('fs'),sharp=require('sharp'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas')
const L=require('./layout.json'),words=require('./text.json'),ink='#17232b',jade='#104e55'
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/fira/FiraSansCondensed-Medium.otf','Measure')
const measure=createCanvas(1,1).getContext('2d')
const frame=n=>n<=22?n:n<=38?n-1:n<=41?38:n<=43?n-3:n<=48?n-4:n<=52?n-5:48
function script(n){
 let i=frame(n)
 if([22,39,40,44,48,54,55].includes(n))return []
 if(n==53)return words[48].slice(0,1)
 if(n==56)return words[48].slice(1)
 return words[i]
}
function plan(v,n){
 let say=v.kind=='речь',thought=v.kind=='мысль',t=v.text,z=t.length>80?35:t.length>45?37:41
 let emph=[10,52].includes(n)||n===51&&v.role==='Хулиганка'
 if(emph)z=n===52?58:47
 measure.font=z+'px Measure'
 let width=s=>measure.measureText(s).width
 let target=n==52?508:t.length<32?470:576
 let lines=['']
 for(let word of t.split(' ')){
 let next=(lines.at(-1)+' '+word).trim()
 if(width(next)>target)lines.push(word);else lines[lines.length-1]=next
 }
 if(lines.length>1&&lines.at(-1).length<8){
 let a=lines.at(-2).split(' ')
 if(a.length>=3&&n!==43){lines[lines.length-1]=a.pop()+' '+lines.at(-1);lines[lines.length-2]=a.join(' ')}
 }
 const lh=Math.ceil(z*1.21),w=Math.min(738,Math.ceil(Math.max(...lines.map(width))*(emph?1.12:1.04))+(say?114:78))
 return {...v,say,thought,z,lines,w,h:lh*lines.length+(say?60:52),lh,emph}
}
async function create(pc,n,key){
 let tile=L.replace[n]||n,j=tile>56?tile-57:(tile-1)%6,num=tile>54&&tile<57?10:tile>56?11:Math.floor((tile-1)/6)+1
 if(L.edits[n]) [num,j]=L.edits[n]
 let src=sharp('art/'+num+'.png'),m=await src.metadata()
 let [l,t,r,b]=L.crop[n]||[19,19,19,19],W=m.width/(num===10?1:2),H=m.height/(num===10||L.edits[n]?2:3)
 src.extract({left:(num===10?0:j%2*W)+l,top:(num===10?(tile-55)*H:Math.floor(j/2)*H)+t,width:W-l-r,height:H-t-b})
 let lines=script(n).map(v=>plan(v,n)),down=L.below.includes(n)&&lines.length===1
 let above=down?null:lines[0],below=down?lines[0]:lines[1],gap=53
 let y=45+(above?above.h+gap:0),foot=(below?below.h+gap:0)+(n===1?260:n===54?141:n===15?142:53)
 let ratio=(H-t-b)/(W-l-r),w=Math.min(L.width[n],Math.floor((1280-y-foot)/ratio)),h=Math.round(w*ratio),x=Math.floor((800-w)/2),height=y+h+foot
 if(w<410)throw Error('Insufficient space '+n+' '+w)
 const {call,cmd}=pc
 await call('doc.new',{name:'Глава 3 · '+key,width:800,height,resolution:72,background:'white'})
 async function add(name,buffer){
 const path='work/'+key+'-layer.png'
 fs.writeFileSync(path,buffer)
 const placed=await call('doc.place',{path,fit:false,center:[400,height/2]})
 await cmd('layer.rasterize.smartObject',{layer:placed.layer})
 await cmd('layer.renameLayer',{name})
 fs.unlinkSync(path)
 }
 const art=await src.resize(w,h).png().toBuffer()
 await add('Рисунок',await sharp({create:{width:800,height,channels:4,background:'#00000000'}}).composite([{input:art,left:x,top:y}]).png().toBuffer())
 function layer(){let c=createCanvas(800,height),g=c.getContext('2d');g.lineJoin='round';g.lineCap='round';return g}
 function box(g,x,y,w,h,fill,stroke=null,r=0,d=3.5){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
 if(stroke){g.strokeStyle=stroke;g.lineWidth=d;g.stroke()}
 }
 let g=layer();box(g,x+1.6,y+1.6,w-3.2,h-3.2,'transparent',ink,0,3.2)
 if(n===15)box(g,183,height-118,434,82,'#12383f',null,10)
 if(n==1)box(g,0,height-212,800,212,'#12383f')
 if(n==54)box(g,240,height-107,320,3,jade)
 await add('Рамка',g.canvas.toBuffer('image/png'))
 async function type(name,text,x,y,size,weight,color,leading=Math.ceil(1.2*size)){
 let res=await cmd('type.create',{name,text,x,y,size,font:'Fira Sans Condensed',weight,leading,align:'center',color})
 let [a,b,c,d]=res.bounds
 if(a<0||b<0||c>800||d>height)throw Error('Text outside '+key+JSON.stringify(res))
 return res.bounds
 }
 if(n===15)await type('Представление','Слабачка, 18 лет',400,height-62,43,700,'#fff9e6')
 if(n===1){await type('Название','ШКОЛА УЧИТЕЛЯ',400,height-97,89,900,'#fff9e6');await type('Глава','Г Л А В А    3     /     В Т О Р А Я   У Ч Е Н И Ц А',400,height-32,29,500,'#f6c372')}
 if(n===54)await type('Финал','КОНЕЦ ТРЕТЬЕЙ ГЛАВЫ',400,height-47,35,800,jade)
 for(let [k,s] of lines.entries()){
 let top=s===above,dy=top?1:-1,Y=top?45:y+h+gap,tip=x+w*(L.speaker[n]?.[k]??.5)
 if(s.say&&!L.speaker[n])throw Error('Speaker '+n)
 let center=s.say?400+(tip-400)*.72:n===52||n===56?400:top?306:494
 if(n===33)center=466
 let cx=Math.round(Math.min(770-s.w/2,Math.max(30+s.w/2,center))),X=cx-s.w/2
 g=layer()
 if(s.say){
 box(g,X,Y,s.w,s.h,'white',ink,Math.min(83,s.h/2))
 let root=Math.max(cx-s.w*.225,Math.min(cx+s.w*.225,tip+(tip<400?55:-55)))
 let end=gap+Math.round(h*(L.reach[n]?.[k]??.018))
 g.save();g.translate(root,top?Y+s.h-2:Y+2);g.scale(1,dy)
 g.beginPath();g.moveTo(-17,-5);g.quadraticCurveTo(-15,end*.34,tip-root,end);g.quadraticCurveTo(14,end*.39,17,-5)
 g.fillStyle='white';g.fill();g.stroke();box(g,-20,-11,40,10,'white');g.restore()
 }else if(s.thought){
 box(g,X,Y,s.w,s.h,n===52?'#fff1c8':'#e2f5f2',null,20)
 if(n===33){let a=X-100,b=Y+s.h/2;g.save();g.beginPath();g.arc(a,b,62,0,Math.PI*2);g.strokeStyle=jade;g.lineWidth=6;g.stroke();g.clip();g.drawImage(await loadImage("art/6.png"),51,111,475,475,a-62,b-62,124,124);g.restore();for(let [pos,r] of [[X-12,7],[X-27,4]]){g.beginPath();g.arc(pos,b,r,0,Math.PI*2);g.fillStyle="#73aba9";g.fill()}}
 if([4,31].includes(n))for(let [z,r] of [[15,9],[34,5]]){g.beginPath();g.arc(x+w*(n===4?.22:.29)-z*.35,(top?Y+s.h:Y)+dy*z,r,0,Math.PI*2);g.fillStyle='#73aba9';g.fill()}
 }else{box(g,X+6,Y+6,s.w,s.h,'#ecaa43');box(g,X,Y,s.w,s.h,'#fffaef',ink)}
 await add('Облако '+(k+1)+' · '+s.role,g.canvas.toBuffer('image/png'))
 let base=Math.round(Y+s.h/2-(s.lines.length-1)*s.lh/2+s.z*.34)
 let [a,b,c,d]=await type(s.role+' · '+s.kind+' '+(k+1),s.lines.join('\n'),cx,base,s.z,s.emph?800:500,s.thought?jade:ink,s.lh)
 if(a<X+16||c>X+s.w-16||b<Y+9||d>Y+s.h-9)throw Error('Text too close '+key+' '+[a,b,c,d,X,Y,s.w,s.h])
 }
 await call('doc.save',{path:'pages/'+key+'.pcraft'})
}
module.exports={create,frame,script}
