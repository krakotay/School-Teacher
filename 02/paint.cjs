const fs=require('fs'), {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas'), sharp=require('sharp'), words=require('./words.json')
for(let [f,n] of Object.entries({s:'Condensed-Medium',b:'Condensed-Heavy',i:'-MediumItalic',h:'-HeavyItalic',r:'-Medium'}))GlobalFonts.registerFromPath((process.env.FIRA_DIR||'/usr/share/fonts/opentype/fira')+'/FiraSans'+n+'.otf','Type'+f)
const ink='#152027',jade='#104e55',gold='#ecaa43', W=800
let c,ctx,imgs={},used=new Set()
function init(h){c=createCanvas(W,h);ctx=c.getContext('2d');ctx.lineJoin='round';ctx.lineCap='round';ctx.imageSmoothingQuality='high';ctx.fillStyle='white';ctx.fillRect(0,0,W,h)}
function rect(x,y,w,h,fill,stroke=null,r=0,d=3){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=d;ctx.stroke()}}
function path(s,fill,stroke=null,d=3){const p=new Path2D(s);if(fill){ctx.fillStyle=fill;ctx.fill(p)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=d;ctx.stroke(p)}}
function font(f,z){ctx.font=z+'px Type'+f;ctx.textAlign='center';ctx.textBaseline='middle'}
function label(t,x,y,f,z,col,w=760,stroke=null,d=8,role){if(process.env.READER)return require("../reader/capture.cjs").label(ctx,t,x,y,f,z,col,w,stroke,d,role);font(f,z);ctx.fillStyle=col;if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=d;ctx.strokeText(t,x,y,w)}ctx.fillText(t,x,y,w)}
function wrap(t,max){let a=[],l='';for(let w of t.split(' ')){if(ctx.measureText(l+' '+w).width>max&&l){a.push(l);l=''}l+=(l?' ':'')+w}a.push(l);if(a.length>1&&a.at(-1).length<7){let b=a.at(-2).split(' ');if(b.length>=3){a[a.length-1]=b.pop()+' '+a.at(-1);a[a.length-2]=b.join(' ')}}return a}
const tw=fs.readFileSync('two.txt','utf8').trim().split(/^Кадр \d+\. */m), meta=[],printed=[]
let cuts={},faces={},angles={},sheet={},mods={}
function get(id){let num=Math.floor((id-1)/6)*6+1,source=imgs[num],j=(id-1)%6;let [left,top,right,bottom]=cuts[id]||[5,5,5,5]
let w=source.width/2,h=source.height/3
return [source,j%2*w+left,Math.floor(j/2)*h+top,w-left-right,h-top-bottom]}
function frame(id,x,y,w,h,box=true){
 let [p,l,t,a,b]=get(id)
 ctx.save();ctx.translate(x,y);ctx.scale(w/a,h/b);
 ctx.drawImage(p,l,t,a,b,0,0,a,b)
 ctx.translate(-(l%512),-(t%512));touchup(id);hands(id)
 ctx.restore()
 if(box){ctx.lineWidth=3.5;ctx.strokeStyle=ink;ctx.strokeRect(x+1.75,y+1.75,w-3.5,h-3.5)}
}
function circ(x,y,r,fill,edge,d=3){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=d;ctx.strokeStyle=edge;ctx.stroke()}}
function portrait(q,x,y,r){
 let [id,rx,ry,z]=faces[q], [p,l,t,a,b]=get(id)
 ctx.save();circ(x,y,r,'white');ctx.clip()
 ctx.drawImage(p,l+a*(rx-z/2),t+b*(ry-z/2),z*a,z*b,x-r,y-r,2*r,2*r)
 ctx.restore();circ(x,y,r,'transparent',ink,3.8)
}
const cols={T:'#e5f6f4',G:'#fff4d6',A:'#f6edff'}
const lettering=require('../reader/lettering.cjs')
function spec([r,ru],i,small=false){
 let t=lettering.original(ru)
 let kind='TG A'.replace(' ','').includes(r)?'say':r=='M'?'mind':'narr'
 if(i==56)kind="say";let z=t.length>73?36:t.length>35?38:41,f=kind=='mind'?'i':kind=='say'?'s':'r'
 if(i==10||i==23||t==='МАМА?!'||t==='ДА БЛИН!'||t==='Некоторые?!'||t==='Берите!'||t==='Молчи!'||i==18){z=i==23?77:49;f='h'}
 if(i==56){f="i";z=35}
 if(small)z=Math.min(39,z)
 font(f,z)
 let lines=wrap(t,Math.min(small?445:592,t.length>36?585:467)),lh=Math.ceil(z*1.17),h=lh*lines.length+(kind=='say'?52:43),w=Math.ceil(Math.max(...lines.map(v=>ctx.measureText(v).width)))+(kind=='say'?106:64)
 w=Math.min(w,small?562:730)
 if(t!==ru&&!process.env.READER){
  const fit=lettering.fit(ctx,ru,f,z,w-66,lh*lines.length)
  lines=fit.lines;z=fit.z;lh=fit.lh
 }
 return {r,t:ru,kind,lines,z,f,lh,h,w}
}
function bubble(s,pos,y,mode,tip,len=0){
 let {kind,lines,lh,h,w,t,r,f,z}=s,x=Math.min(Math.max(w/2+26,pos),774-w/2),u=y+h/2;
 if(kind=='say'){
  let bg='#fff';rect(x-w/2,y,w,h,bg,ink,Math.min(h*.5,84),3.7)
  ctx.save()
  const side=mode=='side'
  if(side){let sign=Math.sign(tip-x);ctx.translate(x+sign*(w/2-2),u);ctx.rotate(-sign*Math.PI/2);len=Math.abs(x-tip)-w/2+3}
  else {let anchor=Math.min(x+w*.24,Math.max(x-w*.24,tip+(tip<x?58:-58)))
   ctx.translate(anchor,u+(mode=='up'?-1:1)*(h/2-2));ctx.scale(1,mode=='up'?-1:1);tip-=anchor}
  let final=side?0:tip
  path('M-16 -5 Q-16 '+len*.34+' '+final+' '+len+' Q15 '+len*.39+' 16 -5',bg,ink,3.7)
  rect(-19,-11,38,10,bg);ctx.restore()
 }else if(kind=='mind'){
  rect(x-w/2,y,w,h,'#e2f5f2',null,20)
  let a=mode=='up'?-1:1;for(let i=0;i<2;i++)circ(x-a*(10+i*13),u+a*(h/2+14+i*18),i?5:9,'#73aba9')
 }else{rect(x-w/2+6,y+6,w,h,gold);rect(x-w/2,y,w,h,'#fffaef',ink)}
 lines.forEach((v,j)=>label(v,x,u+(j-(lines.length-1)/2)*lh+1,f,z,kind=='mind'?jade:ink,w-47,null,8,r))
 printed.push([r,t])
}
function aside(y,i,pair,which,draw){
 let s=spec(pair,i,true),isLeft=which[0]=='<',ht=Math.max(s.h+24,185)
 if(draw){let x=isLeft?115:685;portrait(which.slice(1),x,y+ht/2,80);bubble(s,isLeft?Math.min(484,268+s.w/2):Math.max(316,532-s.w/2),y+(ht-s.h)/2,'side',x+(isLeft?85:-85))}
 return ht
}
function bar(t,y){rect(196,y,408,68,ink);label(t,400,y+35,'r',35,'white')}
const week={48:'Первая неделя',53:'Вторая неделя',56:'Третья неделя',60:'Четвёртая неделя'}
const sizes=[0,800,695,753,730,643,690,714,796,606,766,760,704,762,648,540,633,716,666,775,722,650,800,792,706,716,754,738,656,718,706,760,758,735,615,797,740,770,652,770,746,710,743,625,564,712,800,714,770,737,779,730,755,732,578,734,746,619,776,751,734,722,730,720,724,770,794,800,751,656,658,788,800]
let speakers={},chars={},extras={}
const after=[2,4,8,10,12,14,16,18,23,25,33,39,44,52,54,56,57,69,70,71]
let seq=0,offset=0
async function save(i,end,ids,extra=''){
 let name=String(++seq).padStart(3,'0')+'.jpg'
 require("./brush.cjs")(ctx,seq)
 await require("../reader/covers.cjs")(ctx,"02/"+name.slice(0,3))
 await require("../reader/props.cjs")(ctx,label,rect,"02/"+name.slice(0,3),tw[42].split("\n").slice(1,9))
 await require("../reader/apply.cjs")(ctx,"02/"+name.slice(0,3))
 let h=Math.round(end)
 let lines=printed.slice(offset);offset=printed.length
 if(h>1280)throw Error([name,h,i])
 meta.push({name,h,i,ids,lines,extra})
 if(process.argv.length==2||process.argv.slice(2).includes(String(i))){
 if(process.env.READER)return require("../reader/capture.cjs").save(name,c,h)
 if(process.env.LETTER_PLATES)fs.writeFileSync('../reader/work/02/'+name.slice(0,3)+'-ru.png',c.toBuffer('image/png'))
 let data=await sharp(c.toBuffer('image/png')).extract({left:0,top:0,width:800,height:h}).jpeg({quality:92,mozjpeg:true,chromaSubsampling:'4:4:4'}).toBuffer()
 fs.writeFileSync('pages/'+name,data);console.log(name,i,ids,h,data.length)
 }else if(process.env.READER)require("../reader/capture.cjs").reset()
}
function schedule(){
 rect(86,97,628,808,'#e5c595',ink);rect(95,102,610,800,'#fff5db')
 for(let y of [62,875]){
 rect(25,y+13,750,44,'#7f412a',ink,13);rect(63,y,674,70,'#e7c591',ink,11)
 rect(71,y+11,658,16,'#fff0c7',null,7);rect(73,y+54,654,11,'#cc9a5d',null,4)
 }
 rect(121,155,558,695,'transparent','#b0834c',0,2)
 let arr=tw[42].split('\n').slice(1,9)
 arr.forEach((v,j)=>{let y=211+j*83
 if(j)path('M140 '+(y-42)+'H660',null,'#d7b783',1.8)
 label(v,400,y,'s',39,'#4a2019',516)})
 return arr.join(' ')
}
function sign(x,y,w,h){
 let [cx,cy,r,b]=[.681,.546,.424,.109]
 ctx.save();ctx.translate(x+w*cx,y+h*cy)
 let a=w*r,k=h*b
 rect(-a/2,-k/2,a,k,'#683a24',ink,5,3);rect(-a/2+6,-k/2+6,a-12,k-12,'#703e2b','#dfac6b',2,2)
 label('Школа культивации',0,1,'s',Math.min(39,k*.58),'#fff4ce',a-27)
 ctx.restore();printed.push(words[8][0])
}
async function panel(i,id=i,pairs=words[i]){
 init(1360)
 let y=41,extra=''
 if(week[i]){bar(week[i],y);extra=week[i];y+=110}
 if(i===1){label('Неделю спустя.',400,y+26,'r',40,ink);extra='Неделю спустя.';y+=90}
 if(i===61){extra='Конденсация Ци — первая ступень.';rect(52,54,696,93,jade,ink,3);rect(59,61,682,79,'transparent','#e9ba62',2,2);label(extra,400,102,'r',36,'#fffae5',648);y=181}
 let main=pairs.filter(p=>p[0]!='B').slice(0,2),ext=pairs.slice(2)
 let top=main.length==2||main.length===1&&!after.includes(id)?spec(main[0],i):null,bot=main.length==2||main.length===1&&!top?spec(main.at(-1),i):null
 let reactions=ext.map((p,j)=>[p,extras[id][j]])
 let ah=reactions.reduce((s,[p,k])=>s+aside(0,i,p,k,false)+18,0)
 let ratio=get(id)[4]/get(id)[3]
 let gap=51,base=y+(top?top.h+gap:0)+(bot?bot.h+gap:0)+46
 let separate=ah&&((1270-base-ah)/ratio<570)
 let w=Math.min(sizes[id],Math.floor((1270-base-(separate?0:ah))/ratio)),h=Math.round(w*ratio),x=(800-w)/2
 if(id===31){w=626;h=626;x=87}
 let py=y+(top?top.h+gap:0)
 frame(id,x,py,w,h)
 if(id>=3&&id<=8)require("../reader/memory.cjs")(ctx,Math.round(x)+3,py+3,w-6,h-6)
 if(id==8)sign(x,py,w,h)
 if(id==54){ctx.save();ctx.translate(540,py+h+55);ctx.rotate(-.11);label('Хр-р-р...',0,0,'h',66,jade,353,'white',9);ctx.restore();h+=115;extra='Хр-р-р...'}
 if(id==1){rect(0,py+h+42,800,220,'#12383f');label('ШКОЛА УЧИТЕЛЯ',400,py+h+119,'b',90,'#fff9e6');label('Г Л А В А    2     /     П Е Р В Ы Й   У Ч Е Н И К',400,py+h+197,'s',30,'#f6c372');h+=237}
 if(id===72){label('КОНЕЦ ВТОРОЙ ГЛАВЫ',400,py+h+98,'b',35,jade);h+=161;extra='Конец второй главы.'}
 function speak(s,isTop){
 let rx=s.kind=='say'?speakers[id]?.[s.r]:(isTop?.34:.66)
 if(rx===undefined)throw Error([id,s.r])
 let tx=x+rx*w,xc=400+(tx-400)*.76
 if(id===56){s.f="i"}
 if(i===18){bubble(s,359,py+h+gap,'side',812);return}
 if(i===23||i===10)xc=400; if(i===19&&isTop)xc=554
 if(id==46&&isTop){tx=x+w*.42;xc=258}
 if(id==41&&!isTop)tx=x+w*.076
 let len=gap+h*((isTop?{19:.188,20:.136,21:.027,24:.063,29:.131,31:.235,32:.16,34:.15,35:.135,37:.177,42:.129,43:.219,46:.045,47:.119,48:.15,59:.185,68:.196}:{20:.169,37:.153,41:.21,49:.167})[id]||.077)
 bubble(s,xc,isTop?y:py+h+gap,isTop?'down':'up',tx,len)
 }
 if(top)speak(top,true)
 if(id==19){ctx.save();circ(124,123,98,"white");ctx.clip();ctx.translate(124,123);ctx.scale(-1,1);ctx.drawImage(imgs[25],110,186,173,173,-98,-98,196,196);ctx.restore();circ(124,123,98,"transparent",ink,4)}
 if(bot)speak(bot,false)
 y=py+h+(bot?bot.h+gap:0)+38
 if(id==31){portrait("G1",593,y+79,82);for(let z=0;z<4;z++)path("M"+(487+z*13)+" "+(y+18-z*5)+" l0 "+(53-z*5),null,"#50566d",4);y+=168}
 if(separate){await save(i,y,[id],extra);init(1320);y=20;extra=''}
 for(let [p,k] of reactions){
 if(k[1]!=p[0])throw Error([id,p[0],k])
 y+=aside(y,i,p,k,true)+18
 }
 await save(i,y+8,separate?[]:[id],extra)
}
async function montage(){
 init(1310);bar(week[60],45);frame(60,25,160,360,360);frame(61,415,160,360,360)
 frame(62,76,595,648,648);await save(60,1278,[60,61,62],week[60])
 init(1310);frame(63,115,35,570,570);frame(64,95,642,610,610);await save(60,1280,[63,64])
 init(1300);frame(65,103,23,594,594);rest(38,690,724);await save(60,1250,[65]);for(let id of [66]){init(1100);frame(id,(800-sizes[id])/2,54,sizes[id],sizes[id]);await save(60,145+sizes[id],[id])}
}
async function main(){
 for(let n=1;n<73;n+=6){imgs[n]=await loadImage(n+'.png')}
 for(let i=1;i<=59;i++){
 if(i==42){init(1100);let t=schedule();await save(42,1000,[],t)}
 else if(i==43){await panel(43,42,words[43].slice(0,2));await panel(43,43,words[43].slice(2))}
 else await panel(i)
 }
 await montage()
 await panel(61,67);for(let [id,a,b] of [[68,0,3],[69,3,4],[70,4,5],[71,5,6],[72,6,6]])await panel(62,id,words[62].slice(a,b))
 for(let i=1;i<=62;i++)require('assert').deepStrictEqual(meta.filter(m=>m.i===i).flatMap(m=>m.lines),words[i])
 require('assert').deepStrictEqual(meta.flatMap(m=>m.ids),Array.from({length:72},(_,k)=>k+1))
 if(!process.env.READER)fs.writeFileSync('meta.json',JSON.stringify(meta,null,2))
}
function touchup(id){
 if(id===48){
 path('M156 267L192 260L176 298L142 303Z','#61473a')
 path('M153 286L158 270 M160 300L174 265 M147 277L148 272 M171 307L180 282',null,'#472e23',.95)
 path('M149 298L161 271',null,'#ffe9c3',3.3)
 }
 if(id===44){
 path('M310 140 Q321 126 337 134 Q330 142 322 145 Q316 145 310 140Z','#ab4c3a','#47251f',1.8)
 path('M315 140 Q324 134 330 139 Q321 147 315 140','#ff9982')
 }
 if(id===43){
 for(let j=0;j<5;j++)for(let k=0;k<4;k++){
 let x=[125,163,203,242][k]-4.7*j,y=[306,310,311,309][k]+19.8*j
 ctx.save();ctx.translate(x,y);ctx.rotate([.095,.043,0,-.061][k]);ctx.transform(1,0,-.2,1,0,0)
 for(let a=0;a<2;a++){
 let l=a*3.6-2.5
 path('M-12 '+l+' l5 0 1 -1 1 1 h4 m3 0 h'+(3+(j+k+a*2)%7),null,'#74462d',1.25)
 }
 ctx.restore()
 }
 }
}
function rest(x,y,w){
ctx.save();ctx.translate(x,y);ctx.scale(w/700,w/700)
ctx.beginPath();ctx.rect(0,0,700,501);ctx.clip()
rect(0,0,700,502,'#25375a')
path('M0 75 L700 0 V500 H0Z','#395478')
path('M-25 46 Q10 62 76 48 L417 3 Q488 4 501 -12 L589 500 H-5Z','#7896b3',ink,3)
path('M-20 66 Q70 45 172 64 L486 33 Q520 17 527 6 Q489 91 538 230 L566 431 L5 486Z','#a7bbd7')
path('M55 510 Q-49 225 70 87 Q132 7 272 54 Q427 -60 515 139 Q553 221 680 240 L718 507Z','#2e3556')
ctx.save();ctx.translate(310,252);ctx.rotate(-.97);ctx.translate(-260,-208)
ctx.save();ctx.beginPath()
ctx.clip(new Path2D('M49 415 L72 363 Q35 410 2 390 Q48 383 69 322 L46 303 Q14 328 34 365 Q15 310 47 263 Q31 221 52 176 Q-7 244 21 274 Q-17 211 64 145 Q85 89 144 79 Q88 72 64 120 Q83 56 152 63 Q168 -10 252 51 Q273 9 329 19 Q286 8 260 61 Q303 28 339 81 Q417 73 429 138 Q408 96 358 98 Q441 165 416 209 Q427 183 378 134 Q404 184 384 207 Q454 264 437 291 Q444 262 407 244 Q433 330 401 360 Q419 325 386 260 Q372 316 326 327 L326 358 L346 360 L472 425 L507 512 L100 512 Q31 547 37 465Z'))
ctx.drawImage(imgs[49],512,1024,512,512,0,0,512,512)
ctx.restore()
let sk=ctx.createLinearGradient(255,230,366,206);sk.addColorStop(0,'#ffcca5');sk.addColorStop(1,'#ffd7af')
path('M258 276 Q262 211 317 210 Q359 208 360 254 Q361 280 333 279 L298 295 Q255 321 258 276Z',sk)
path('M304 250 Q320 258 336 254',null,'#62282b',2.55)
path('M311 177 Q357 160 365 162 L376 180 L386 187 L371 211 Q333 208 310 190Z','#ffd4ae')
path('M366 166 Q381 163 369 142 L393 163 L391 222 L383 229 Q386 197 366 166Z','#412824')
path('M312 179 Q348 172 369 166',null,'#ffd4ae',6)
path('M313 182 L346 194',null,'#ffd4ae',8)
ctx.restore()
path('M-12 441 Q127 371 252 339 Q314 321 379 287 Q429 260 496 176 Q543 111 616 120 L720 98 V550 H-10Z','#9fb7cd',ink,3.8)
path('M55 474 Q290 396 405 342 Q497 294 550 203 Q589 163 716 167 V510 H32Z','#426e8e',ink,3)
path('M279 505 Q421 445 479 394 Q409 478 367 512 M515 317 Q622 201 722 247 Q587 254 515 317 M69 454 Q261 352 319 340 Q160 412 69 454','#6d93b1')
path('M-5 391 Q37 396 106 427 L259 505 H-10Z','#5a7d9d',ink,3.7)
rect(0,0,700,502,'#0e245c69')
path('M0 0 H276 L60 500 H0Z M300 0 H336 L115 500 H76Z','#b7edff1a')
ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.strokeRect(0,0,700,501)
ctx.restore()
}
