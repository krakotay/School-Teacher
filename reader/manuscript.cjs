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
   const match=/^(Учитель|Настоятель|Внучка Удана|Классрук|Ученик|Главный Финансист|Дракончик|Зритель|Горожанин|Слабачка|Хулиганка|Первая ученица|Вторая ученица|Ученица|Императрица|Главная Наложница|Младшая Близняшка|Старшая Близняшка|Обе(?: принцессы| одновременно)?|Закадровый текст)(, .*)?:$/.exec(line)
   if(match){
    role=match[1].startsWith('Обе')?'Обе':match[1]
    kind=role==='Закадровый текст'?'справка':line.includes('шёпотом')?'шёпот':line.includes('мысленно')?'мысль':line.includes('за кадром')?'за кадром':'речь'
   }else if(line.startsWith('Ниже —')){role=null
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
 }else if(ch===9){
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
 }else if(ch===10){
  note(7,'Внучка Удана. Возведение Основания — восьмая ступень.')
  note(20,'Дракончик. 19 лет. ВО7. Кулачные искусства клана Солнца.')
  note(24,'ВО7 — ПРОТИВ — ВО8.')
  note(28,'БУ-УМ!')
  note(34,'Солнечный кулак. Боевая техника клана Солнца.')
  note(54,'Духовный меч Удана. Продвинутая форма.')
  note(61,'БУ-У-УМ!')
  note(72,'ТУК!')
  note(73,'ЩЁЛК-ЩЁЛК-ЩЁЛК!')
  for(const n of [72,73])frames[n-1].reverse()
  note(75,'ДА ЕЩЁ КАКОЙ!')
 }else if(ch===11){
  note(1,'Дракончик.')
  note(22,'БАХ!')
 }
 return {title:part.split('\n')[0],frames}
}
