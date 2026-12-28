// The manuscript is the source of truth. Labels split over multiple lines in
// the script form a single card. The last illustration deliberately stays silent.
const fs=require('node:fs')
const chapter=fs.readFileSync('../Shkola_Uchitelya.md','utf8').split('# Глава 7.')[1].split('# Глава 8.')[0]
const words={}
for(const [,num,body] of chapter.matchAll(/\*\*Кадр (\d+)\.\*\*([\s\S]*?)(?=\*\*Кадр |$)/g)){
 const rows=words[num]=[]
 let role,kind
 for(const line of body.split('\n')){
  const who=/^(Учитель|Хулиганка|Девочка|Классрук|Внучка Удана)(, .*)?:$/.exec(line)
  if(who){
   role=who[1]
   kind=line.includes('тихо')?'шёпот':line.includes('мысленно')?'мысль':line.includes('за кадром')?'за кадром':'речь'
  }
  if(line.startsWith('— ') || (line.startsWith('«') && role))
   rows.push({role,kind,text:line.startsWith('— ')?line.slice(2):line.slice(1,line.indexOf('»'))+line.split('»')[1]})
 }
}
function note(n,...lines){
 for(const text of lines){
  if(!chapter.replace(/\s+/g,' ').includes(text))throw Error(text)
  words[n].push({role:'Надпись',kind:'справка',text})
 }
}
note(6,'Удан Внучка Удана — ВО6. Классрук — КЦ9.','Школа Учителя Учитель. Хулиганка — КЦ4.')
note(36,'Слабачка. Администратор и бухгалтер Школы Учителя.')
note(37,'Щёлк. Щёлк. Щёлк.')
note(39,'Хулиганка. Первая ученица школы. Помощница наставника.')
note(42,'Групповые занятия проводят помощники и преподаватели школы.')
note(44,'Учитель. Разработка учебных программ. Индивидуальное обучение. Исправление ошибок культивации. Сопровождение прорывов.')
for(const [n,t] of [[45,'Первый день.'],[48,'Второй день.'],[51,'Третий день.'],[54,'Четвёртый день.']])note(n,t)
words[45].reverse()
note(48,'Новый Метод культивации. Основы')
if(process.argv.includes('--write'))fs.writeFileSync('src/text.json',JSON.stringify(words,null,2)+'\n')
else require('node:assert/strict').deepEqual(words,require('./text.json'))
