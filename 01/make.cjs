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
const lettering=require('../reader/lettering.cjs')
function block(pair,top,k,op,draw=false,cy=0,limit=800){
 let [role,ru]=pair,t=lettering.original(ru);let thought=role=='M',voice=role=='V',nar=role=='N',speech=!thought&&!nar&&!voice;
 let size=(t.length>80?35:t.length>45?37:40),face=speech?'s':thought?'i':'r'
 if([23,58,7].includes(k)||k==24&&top){size=48;face='h'}
 font(face,size)
 let lines=wrap(t,Math.min(limit-90, t.length>76?600:t.length>40?535:450)),lh=Math.ceil(size*1.17),h=lh*lines.length+(speech?64:48),w=Math.ceil(Math.max(...lines.map(l=>ctx.measureText(l).width)))+(speech?114:74);
 w=Math.min(w,limit-16);
 let left=role=='T'||nar&&top||thought&&top||voice&&top;
 let x=left?Math.max(w/2+26,276):Math.min(774-w/2,524)
 let y=cy+h/2;
 if(!draw)return h;
 if(speech){
  rect(x-w/2,y-h/2,w,h,'white',ink,Math.min(h/2,87),3.6)
  let a=(op||role=='S'&&590||206),dx=Math.max(x-w*.23,Math.min(x+w*.23,a)),dy=top?1:-1
  ctx.save();ctx.translate(dx,y+dy*(h/2-2));ctx.scale(1,dy)
  let tip=Math.max(-95,Math.min(95,a-dx))|| (left?48:-48)
  path('M-17 -5 Q-11 20 '+tip+' 51 Q10 15 18 -5','white',ink,3.6);rect(-20,-10,40,9,'white');ctx.restore()
 }else if(nar){rect(x-w/2+6,y-h/2+6,w,h,gold);rect(x-w/2,y-h/2,w,h,'#fffaf0',ink)}
 else if(voice){rect(x-w/2,y-h/2,w,h,'#fff1d9',null,7);rect(x-w/2,y-h/2,6,h,'#a94b26')}
 else{rect(x-w/2,y-h/2,w,h,'#e2f5f2',null,21);let s=top?1:-1;for(let i=0;i<2;i++){let r=i?5:9;rect(x+(top?1:-1)*(w*.26+i*13)-r,y+s*(h/2+14+i*18)-r,r*2,r*2,'#83bdbb',null,r)}}
 if(t!==ru&&!process.env.READER){
  const fit=lettering.fit(ctx,ru,face,size,w-62,lh*lines.length)
  lines=fit.lines;size=fit.z;lh=fit.lh
 }
 lines.forEach((v,i)=>label(v,x,y+(i-(lines.length-1)/2)*lh+1,face,size,thought?jade:ink,w-35,null,8,role))
 return h
}
const sizes=[0,800,762,608,638,768,648,540,772,720,706,760,658,718,700,765,800,660,718,514,760,800,650,590,800,615,758,588,656,800,758,610,748,650,785,760,766,612,735,648,624,524,610,740,760,660,774,780,764,614,568,750,756,590,800,790,760,706,788,762,800]
let from={3:366,4:465,5:590,8:615,11:201,26:200,27:468,28:488,30:552,31:531,32:420,34:650,36:584,37:375,38:568,40:388,41:437,42:375,43:210,44:218,49:327,50:537,52:208,53:510}
function source(n){if(n==1||n==60)return [101,n==1?0:1];if(n==39)n=6;let i=n-2;return [i<6?102:i-i%6+2,i%6]}
function art(n,x,y,w,h){let [s,i]=source(n),img=imgs[s];if(!img)return;
if(n>=56&&n<=59){
const [u,v,p,q]=[[517,6,501,462],[6,480,500,425],[518,480,501,425],[5,916,500,423]][n-56];
ctx.drawImage(img,u,v,p,q,x,y,w,h);return}
let a=img.width/2,b=img.height/(s==101?1:3)
 let [l,t,r,d]=crops[n]||[5,5,5,5]
 ctx.drawImage(img,i%2*a+l,Math.floor(i/2)*b+t,a-l-r,b-t-d,x,y,w,h)
}
let crops={56:[5,5,5,43],57:[5,-32,5,121],58:[5,-32,5,121],59:[5,-107,5,198],61:[95,110,93,20]}
function book(x,y,w){ctx.save();ctx.translate(x,y);ctx.scale(w/648,w/648)
 rect(107,19,480,127,'#153863','#ffe29c',3,3)
 label('ВЕЛИКИЙ ПУТЬ',347,47,'b',39,'#fff2b0',464)
 label('НЕБЕСНОГО МОГУЩЕСТВА',347,87,'b',38,'#fff2b0',459)
 label('Начальное руководство',347,124,'r',28,'white',460)
 ctx.restore()}
function books(x,y,w){
ctx.save();ctx.translate(x,y);ctx.scale(w/748,w/748);ctx.beginPath();ctx.rect(2,2,744,744);ctx.clip()
rect(0,0,748,748,'#c48f6b')
for(let i=0;i<6;i++)path('M0 '+(65+i*137)+' l748 -34',null,'#865644',4)
let titles=words[32].slice(0,4)
for(let i=0;i<4;i++){
ctx.save();ctx.translate([32,100,16,76][i],[63,206,346,485][i]);ctx.rotate([-.052,.04,-.029,.025][i])
let col=['#c89b34','#37598a','#61947e','#b4402c'][i]
rect(9,8,630,360,'#643f39aa',null,9)
rect(0,0,630,356,col,ink,6,5)
rect(547,2,80,330,'#1416231f')
path('M547 1 V332',null,ink,3)
for(let j of [24,92,155,220,284]){rect(533,j,100,11,'#ffecbf',ink,5);rect(529,j-3,13,16,'#ffedcd',ink,5)}
rect(18,19,506,105,'#fff2d6',ink,3)
rect(26,27,490,89,'#fff0cc','#b9985e',1,2)
label(titles[i][1].slice(0,-1),271,70,'b',i==3?51:45,ink,465)
if(i==3){ctx.translate(260,162);ctx.scale(.68,.68)
path('M-96 46 L-63 7 L-58 -19 L-28 -10 L0 -32 L24 -10 L63 -25 L65 3 L98 2 L81 34 L109 64 L54 59 L72 90 L24 77 L-16 87 L-25 66 L-83 82 L-62 47Z','#ffc34b')
path('M-29 90 L-29 57 Q-54 32 -41 8 Q-44 -9 -24 -2 Q-13 -21 0 -7 Q14 -25 28 -7 Q54 -11 48 16 L41 48 L28 63 L28 90Z','#fff2c6','#7c291c',6)
path('M-24 0 V23 M0 -5 V21 M26 -6 V19 M-43 22 Q-28 15 14 24 Q22 40 -10 39 L-16 49 M28 31 Q47 40 48 12',null,'#7c291c',6)}
ctx.restore()}
ctx.restore()}
function cameo(n,y){
 let xx=n==27?146:655,yy=y-7
 ctx.save();ctx.beginPath();ctx.arc(xx,yy,92,0,Math.PI*2);ctx.clip();art(n==27?37:4,xx-111,yy-107,222,222);ctx.restore()
 ctx.beginPath();ctx.arc(xx,yy,92,0,Math.PI*2);ctx.lineWidth=4;ctx.strokeStyle=ink;ctx.stroke()
}
function badge(x,y,w,rot){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(w/270,w/270)
 rect(0,0,270,67,'#17365b','#ffdd8f',1,2)
 label('ВЕЛИКИЙ ПУТЬ',135,17,'b',23,'#ffe994',251)
 label('НЕБЕСНОГО МОГУЩЕСТВА',135,42,'b',22,'#ffe994',253)
 label('Начальное руководство',135,58,'r',12,'#fff',249);ctx.restore()
}
async function render(n){
 init(1600)
 let w=sizes[n],x=(800-w)/2, h=n==1||n==60?1066:w
 let items=words[n].filter(([r])=>r!='B'&&r!='F')
 let below=[3,7,9,10,13,14,18,19,21,23,25,29,33,34,41,45,47,49,51,55,56,58,59]
 let num=below.includes(n)?0:1
 let before=items.slice(0,num),after=items.slice(num)
 let calc=a=>a.reduce((sum,z)=>sum+block(z,true,n)+46,0)
 let a=calc(before),b=calc(after),head= n==35?135:0
 let space=n==42?130:n==40?104:n==54?127:42
 let max=1276-space-a-b-head-34
 if(n!=60&&h>max){w=h=max;x=(800-w)/2}
 if(n>=56&&n<=59)h=Math.round(w*(n==56?0.93:0.85))
 let y=space+a+head, end=y+h+b+34;
 if(n==60){y=160;end=1278;w=735;h=980;x=33}
 if(n==1){y=0;end=1276}
 if(n==60){before=[];after=[]}
 if(n==35){rect(217,51,366,68,ink);label('На следующий день.',400,86,'r',34,'white')}
 art(n,x,y,w,h)
 if(![1,6,39,60].includes(n)){ctx.lineWidth=3.4;ctx.strokeStyle=ink;ctx.strokeRect(x+1.6,y+1.6,w-3.2,h-3.2)}
 await require("../reader/covers.cjs")(ctx,"01/"+String(n).padStart(3,"0"))
 if(n==6||n==39)book(x,y,w)
 if(n==32){books(x,y,w);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(x+1.5,y+1.5,w-3,h-3)}
 if([27,42].includes(n))cameo(n,y+h-22)
 ctx.save();ctx.translate(x,y);ctx.scale(w/500,w/500)
 if([50,52,53].includes(n)){
 let [u,v]=({50:[269,140],52:[452,86],53:[248,50]})[n];ctx.save();ctx.translate(u,v);
 path("M-17 0 Q-17 -20 0 -21 Q17 -20 17 0 Q0 -3 -17 0","#774837","#190f0c",2.5)
 ctx.restore()
 }
 if(n==44||n==49){
 ctx.save();ctx.translate(n==44?409:435,n==44?85:115);ctx.rotate(n==44?-.16:.18)
 path("M-18 1 Q-24 -20 0 -21 Q22 -20 18 2 Q1 -2 -18 1","#774837","#190f0c",2.5)
 ctx.restore()
 }
 
 if(n==56){
for(let j of [0,1]){
ctx.save();ctx.translate(j?370:132,266);ctx.scale(1,.99)
const glow=j?'#ffc135':'#4bff96',white=j?'#fffbd0':'#efffda';
ctx.shadowColor=glow;ctx.shadowBlur=14
ctx.beginPath();ctx.arc(0,0,68,0,2*Math.PI);ctx.fillStyle=j?'#85532b':'#14485a';ctx.fill()
ctx.lineWidth=2;ctx.strokeStyle=white;ctx.stroke()
ctx.shadowBlur=8
if(!j){for(let k=0;k<4;k++){ctx.rotate(Math.PI/2);path('M0 -51 A51 51 0 0 1 51 0',null,white,3);path('M44 -11 L51 1 L57 -12Z',white)}
path('M0 -40 C-38 -25 -38 25 0 40 C38 25 38 -25 0 -40Z',null,white,2)
}else{
for(let k=0;k<2;k++){ctx.rotate(Math.PI);path('M0 0 C-82 -55 82 -55 0 0',null,white,3);path('M8 -47 L-6 -41 L8 -35Z',white)}
for(let k=0;k<2;k++){ctx.rotate(Math.PI);path('M0 55 Q64 48 52 0 Q64 -48 0 -55',null,white,2);path('M47 6 L52 -5 L58 6Z',white)}
}
for(let [x0,y0,r] of [[0,0,9],[0,-55,3],[0,55,3]]){ctx.beginPath();ctx.arc(x0,y0,r,0,Math.PI*2);ctx.fillStyle=white;ctx.fill()}
ctx.restore()}}

 if(n==8)badge(221,115,98,-.14)
 if(n==25)badge(290,274,169,-.075)
 if(n==26)badge(180,277,107,-.18)
 ctx.restore()
 if(n==1){rect(0,1055,800,230,'#12383f');label('ШКОЛА УЧИТЕЛЯ',400,1134,'b',90,'#fff9e6');label('Г Л А В А    1     /     У Ч И Т Е Л Ь',400,1217,'s',30,'#f6c372')}
 if(n===16){
  fs.mkdirSync("../reader/work",{recursive:true})
  const file="../reader/work/duel.png"
  require("child_process").execFileSync("photocraft-cli",["convert","016.pcraft",file])
  ctx.drawImage(await loadImage(file),4,46,792,792,4,46,792,792)
  path("M315 240Q320 193 370 155M304 221Q309 188 343 166M227 283Q267 287 300 317M239 300Q268 305 284 320",null,"#44332e",1.9)
 }
 if(n>=15&&n<=21||n===45||n===55){
  if(n===15||n===18)await require("../reader/apply.cjs")(ctx,"01/"+String(n).padStart(3,"0"))
  require("../reader/memory.cjs")(ctx,Math.round(x)+3,y+3,w-6,h-6)
 }
 if(n===33)require("../reader/memory.cjs")(ctx,424,128,294,116,(r,g,b)=>Math.min(1,(255-Math.min(r,g,b))/28))
 if(n==16){ctx.save();ctx.translate(570,y+70);ctx.rotate(-.16);label('ДЗЫНЬ!',0,0,'h',83,ink,370,'white',12);ctx.restore()}
 if(n==60){ctx.save();ctx.translate(400,91);ctx.rotate(-.05);label('У МЕНЯ БУДУТ',0,-32,'h',85,'#f8bc43',740,ink,11);label('УЧЕНИКИ!!!',0,53,'h',106,'#fff6d8',748,ink,11);ctx.restore()
 rect(34,952,732,222,"white");path("M34 951 H765 M34 959 H765",null,ink,3);ctx.drawImage(imgs[56],6,1352,500,177,34,960,732,209)
 path("M33 160 V1169 H767 V160",null,ink,3);path("M33 160 H105 M696 160 H767",null,ink,3)
 rect(0,1172,800,106,'white')
 art(61,569,1050,201,218)
 block(['S','Странный человек...'],true,n,636,true,925)
 label('КОНЕЦ ПЕРВОЙ ГЛАВЫ',210,1222,'b',26,jade)}
 let off=space;for(let el of before)off+=block(el,true,n,from[n],true,off)+46
 off=y+h+46; if(n==27||n==42){off+=63;end+=63}for(let el of after){let target=el[0]=='T'?200:el[0]=='S'?590:395;if(n==27)target=150;if(n==42)target=665;if(below.includes(n))target=from[n]||target;off+=block(el,false,n,target,true,off)+46}
 let name=String(n).padStart(3,'0')
 require("./brush.cjs")(ctx,n)
 require("./arms.cjs")(ctx,n)
 await require("../reader/props.cjs")(ctx,label,rect,"01/"+name)
 if(n!==15&&n!==18)await require("../reader/apply.cjs")(ctx,"01/"+name)
 if(process.env.READER)return require("../reader/capture.cjs").save(name,c,end)
 if(process.env.LETTER_PLATES)fs.writeFileSync('../reader/work/01/'+name+'-ru.png',c.toBuffer('image/png'))
 let buf=await sharp(c.toBuffer('image/png')).extract({left:0,top:0,width:800,height:end}).jpeg({quality:92,mozjpeg:true,chromaSubsampling:'4:4:4'}).toBuffer()
 fs.writeFileSync('pages/'+name+'.jpg',buf)
 console.log(n,w,end,buf.length)
}
;(async()=>{for(let s of [101,102,8,14,20,26,32,38,44,50,56])if(fs.existsSync(s+'.png'))imgs[s]=await loadImage(s+'.png')
 for(let n=1;n<=60;n++)if(imgs[source(n)[0]]&&(!process.argv[2]||process.argv.slice(2).includes(String(n))))await render(n)
})()
