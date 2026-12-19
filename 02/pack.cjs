const fs=require('fs'),sharp=require('sharp'),d=require('./meta.json'),{PDFDocument}=require('pdf-lib'),crypto=require('crypto')
;(async()=>{
let pdf=await PDFDocument.create();pdf.setTitle('Школа Учителя • Глава 2. Первый ученик');pdf.setProducer('Школа Учителя')
let html='<!doctype html><html lang="ru"><meta charset=utf-8><title>Школа Учителя • Глава 2. Первый ученик</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#142b31}main{margin:auto;max-width:620px;background:white}img{display:block;width:100%;height:auto}@media print{main{max-width:100%}img{break-after:page}} </style><main>'
let total=0,max=0,txt=fs.readFileSync('two.txt','utf8').split(/^Кадр \d+\. */m),y=0
for(let {name,h:height,i,ids,extra,lines} of d){
let b=fs.readFileSync('pages/'+name)
let {width:w,height:h}=await sharp(b).metadata();if(w!=800||h>1280||h!=height)throw Error(name)
let pic=await pdf.embedJpg(b);pdf.addPage([w*.6,h*.6]).drawImage(pic,{x:0,y:0,width:w*.6,height:h*.6})
let alt='Кадр '+i+'. '+(ids.length&&i<60?txt[i].split('\n')[0]+' ':'')+extra+' '+lines.map(([r,t])=>({T:'Учитель',G:'Хулиганка',A:'Мать',M:i==57?'Хулиганка мысленно':'Учитель мысленно',N:'За кадром',B:'Вывеска'}[r]+': '+t)).join(' ')
html+='<img id="p'+name.slice(0,3)+'" width="800" height="'+h+'" alt="'+alt.replaceAll('"','&quot;')+'" src="data:image/jpeg;base64,'+b.toString('base64')+'">'
total+=b.length;max=Math.max(max,b.length);y+=h
}
fs.writeFileSync('release/School-02.html',html+'</main></html>');fs.writeFileSync('release/School-02.pdf',await pdf.save())
console.log({total,max,paragraphs:d.flatMap(x=>x.lines).length,frames:pdf.getPageCount(),height:y})
let prev=[],bottom=0
for(let j of [1,19,26,35,46,58]){let k=prev.length,v=await sharp('pages/'+d.find(m=>m.i==j).name).resize(333).png().toBuffer({resolveWithObject:true}),top=Math.floor(k/2)*550+12;prev.push({input:v.data,left:10+k%2*350,top:top+Math.floor((535-v.info.height)/2)});bottom=top+542}
await sharp({create:{width:703,height:bottom+12,channels:3,background:'#fff'}}).composite(prev).jpeg({quality:93}).toFile('release/Preview-02.jpg')
})()
