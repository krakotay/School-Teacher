const fs=require('fs'),sharp=require('sharp'),d=require('./work/cache.json')
;(async()=>{
let md='# Указатель кадров\n\n| Кадр сценария | Файл PhotoCraft | Текст |\n|---|---|---|\n'
for(let k of Object.keys(d).sort()){
 let m=d[k];md+='| '+m.frame+' | ['+k+'.pcraft](pages/'+k+'.pcraft) | '+(m.texts.map(t=>t.name+' — '+t.text).join('<br>')||'Без текста')+' |\n'
}
fs.writeFileSync('INDEX.md',md)
let a=[]
for(let [j,n] of [2,9,26,35,42,48].entries()){
 let {data,info}=await sharp('work/'+String(n).padStart(3,'0')+'.png').resize(338).png().toBuffer({resolveWithObject:true})
 a.push({input:data,left:8+j%2*350,top:Math.floor(j/2)*550+Math.floor((550-info.height)/2)})
}
await sharp({create:{width:704,height:1650,channels:3,background:'white'}}).composite(a).jpeg({quality:93}).toFile('release/Preview.jpg')
})()
