const fs=require('node:fs')
const script=fs.readFileSync(__dirname+'/../Shkola_Uchitelya.md','utf8')
module.exports=function manuscript(ch){
 const part=script.split('# Глава '+ch+'. ')[1].split('# Глава '+(+ch+1)+'.')[0]
 const frames=[]
 for(const [,number,body] of part.matchAll(/\*\*Кадр (\d+)\.\*\*([\s\S]*?)(?=\*\*Кадр |$)/g)){
  if(+number!==frames.length+1)throw Error('Frame '+number)
  const lines=[]
  let role,kind
  for(const line of body.split('\n')){
   const match=/^(Учитель|Настоятель|Внучка Удана|Классрук|Ученик|Главный Финансист|Дракончик)(, .*)?:$/.exec(line)
   if(match){
    role=match[1]
    kind=line.includes('мысленно')?'мысль':line.includes('за кадром')?'за кадром':'речь'
   }else if(line.startsWith('— ')||role&&line.startsWith('«')){
    if(!role)throw Error(line)
    lines.push({role,kind,text:line.startsWith('— ')?line.slice(2):line.replace(/[«»]/g,'')})
   }
  }
  frames.push(lines)
 }
 function note(n,...texts){
  for(const text of texts){
   if(!part.replace(/\s+/g,' ').includes(text))throw Error(text)
   frames[n-1].push({role:'Надпись',kind:'справка',text})
  }
 }
 if(ch===8){
  note(2,'Новый Метод культивации. Основы')
  note(4,'Настоятель. Глава секты Удан. Родной дедушка Внучки Удана.')
  note(27,'ЩЁЛК-ЩЁЛК-ЩЁЛК-ЩЁЛК!','40 × 12 × 10 = 4800 серебряных монет.')
  note(39,'ВО6 → ВО5 → ВО4 → ВО3 → ВО2 → ВО1.','Квази-ВО1.')
  note(43,'Внучка Удана. Возведение Основания — первая ступень. Новый Метод.')
  note(56,'Внутренний ученик Удана — ВО1.','Внучка Удана — ВО1.')
  note(58,'БУМ!')
 }else{
  note(2,'Финансовый отдел Удана')
  note(4,'Главный Финансист. Руководитель финансового отдела Удана.')
  note(7,'Индивидуальное обучение — 4800.')
  frames[6].reverse()
  note(8,'4800 СЕРЕБРЯНЫХ МОНЕТ!')
  note(11,'Материалы для культивации — 5000.')
  note(15,'ЩЁЛК!')
  note(20,'Прорыв к Золотому Ядру — 50 000.','Предварительно.')
  note(22,'Удан. Более 300 мастеров Золотого Ядра.')
  note(32,'Назначение Серебряные монеты','Обучение 4800','Материалы до ВО10 5000','Резерв на прорыв к ЗЯ 50 000','Всего 59 800')
  note(33,'Месяц спустя.')
  note(38,'Дракончик. 19 лет. Возведение Основания — седьмая ступень. Главный сын клана Солнца. Кулачный боец.')
  note(39,'ШКОЛА УЧИТЕЛЯ')
 }
 return {title:part.split('\n')[0],frames}
}
