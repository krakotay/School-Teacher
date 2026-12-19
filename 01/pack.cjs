const fs=require('fs'),sharp=require('sharp'),d=require('./words.json'),{PDFDocument}=require('pdf-lib')
;(async()=>{
let pdf=await PDFDocument.create();pdf.setTitle('Школа Учителя • Глава 1. Учитель');pdf.setProducer('Школа Учителя')
let html='<!doctype html><html lang="ru"><meta charset=utf-8><title>Школа Учителя • Глава 1. Учитель</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#142b31}main{margin:auto;max-width:620px;background:white}img{display:block;width:100%;height:auto}@media print{main{max-width:100%}img{break-after:page}} </style><main>'
let total=0,max=0,txt=fs.readFileSync('one.txt','utf8').split(/^Кадр \d+\. */m)
for(let i=1;i<=60;i++){
let name=String(i).padStart(3,'0')+'.jpg',b=fs.readFileSync('pages/'+name)
let {width:w,height:h}=await sharp(b).metadata();if(w!=800||h>1280)throw Error(name)
let pic=await pdf.embedJpg(b);pdf.addPage([w*.6,h*.6]).drawImage(pic,{x:0,y:0,width:w*.6,height:h*.6})
let alt='Кадр '+i+'. '+txt[i].split('\n')[0]+' '+d[i].map(([r,t])=>({T:'Учитель',S:'Продавец',M:'Учитель мысленно',N:'Учитель',V:'Продавец',B:'Обложка',F:'Учитель'}[r]+': '+t)).join(' ')
html+='<img id="p'+i+'" width="800" height="'+h+'" alt="'+alt.replaceAll('"','&quot;')+'" src="data:image/jpeg;base64,'+b.toString('base64')+'">'
total+=b.length;max=Math.max(max,b.length)
}
fs.writeFileSync('release/School-01.html',html+'</main></html>');fs.writeFileSync('release/School-01.pdf',await pdf.save())
console.log({total,max,paragraphs:d.flat().length,frames:pdf.getPageCount()})
})()
