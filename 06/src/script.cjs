// Проверка реплик главы 6 по рукописи.
const fs=require('node:fs')
const chapter=fs.readFileSync('../Shkola_Uchitelya.md','utf8').split('# Глава 6.')[1].split('# Глава 7.')[0]
const frames=[...chapter.matchAll(/\*\*Кадр (\d+)\.\*\*([\s\S]*?)(?=\*\*Кадр |$)/g)]
const words={}
for(const [,num,body] of frames){
 const rows=words[num]=[]
 let role
 for(const line of body.split('\n')){
   if(/^(Ученик|Ученики|Классрук|Внучка Удана|Женский голос).*:$/.test(line))role=line.split(/[,:]/)[0]
   if(line.startsWith('— '))rows.push({role,kind:'речь',text:line.slice(2)})
   if(line.startsWith('«'))rows.push({role,kind:'мысль',text:line.slice(1,-1)})
 }
}
const note=(n,...lines)=>{for(const text of lines){
 if(!chapter.includes(text))throw Error(text)
 words[n].push({role:'Надпись',kind:'справка',text})
}}
note(1,'Удан.')
note(3,'Внутренние ученики Удана.','15 лет. Возведение Основания — первая ступень.')
note(8,'Внучка Удана.','25 лет.','Возведение Основания — шестая ступень.','Гениальная мечница Удана.')
note(29,'Внучка Удана — ВО6.','Ученик — ВО1.')
require('node:assert/strict').deepEqual(words,require('./text.json'))
console.log('Текст совпадает с рукописью, кадров:',frames.length)
