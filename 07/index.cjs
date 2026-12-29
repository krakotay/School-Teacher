const fs=require('fs'),sharp=require('sharp'),d=require('./work/cache.json')
;(async()=>{
let md='# Указатель кадров\n\n| Кадр сценария | Исходник | Текст |\n|---|---|---|\n'
for(let k of Object.keys(d).sort()){
 const link=require('./src/stages.json')[+k]?'['+k+' · Сцена](src/stages.json)':'['+k+'.pcraft](pages/'+k+'.pcraft)'
 let m=d[k];md+='| '+m.frame+' | '+link+' | '+(m.texts.map(t=>t.name+' — '+t.text).join('<br>')||'Без текста')+' |\n'
}
fs.writeFileSync('INDEX.md',md)
let a=[]
for(let [j,n] of [1,7,31,45,52,84].entries()){
 let {data,info}=await sharp('work/'+String(n).padStart(3,'0')+'.png').resize(338).png().toBuffer({resolveWithObject:true})
 a.push({input:data,left:8+j%2*350,top:Math.floor(j/2)*550+Math.floor((550-info.height)/2)})
}
await sharp({create:{width:704,height:1650,channels:3,background:'white'}}).composite(a).jpeg({quality:93}).toFile('release/Preview.jpg')
})()
