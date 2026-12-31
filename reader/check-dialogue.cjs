const fs = require('node:fs')
const path = require('node:path')
const words = require('./lexicon.json')

// Match inflected forms and dialogue callbacks. A whole phrase can take
// precedence over its components, e.g. "культиватор" and "культивация".
const recurring = {
 'Учитель': /(?<![а-яё])учитель(?![а-яё])/i,
 'Удан': /(?<![а-яё])удан[ау]?(?![а-яё])/i,
 'Староста': /старост/i,
 'наставник, наставница': /наставни[кц]/i,
 'ученик, ученица': /(?<![а-яё])учени[кц]/i,
 'мама': /(?<![а-яё])мама?(?![а-яё])/i,
 'девочка': /девоч|девчон/i,
 'мальчик': /мальчи/i,
 'культивация': /культиваци|культивир/i,
 'культиватор, культиваторша': /культиватор/i,
 'Конденсация Ци': /конденсаци. ци/i,
 'Золотое Ядро': /золот[а-яё]+ ядр/i,
 'Железный кулак': /железн[а-яё]+ кулак/i,
 'Духовный меч': /духовн[а-яё]+ меч/i,
 'четырнадцать': /четырнадцат/i,
 'четвёртый': /четв[её]рт/i,
 'ступень': /ступен/i,
 'десять': /десять/i,
 'медяк': /медяк/i,
 'турнир': /турнир/i,
 'техника': /техник/i,
 'школа': /школ/i,
 'клиент': /клиент/i,
 'драться': /дралась|драться|подерусь/i,
 'состязаться': /соревн|состяз/i,
 'на равных': /на равных/i,
 'доброе утро': /доброе утро/i,
 'понятно': /понятно/i,
 'попробовать': /попроб/i,
 'именно': /именно/i,
 'начали': /начали|начинай/i,
 'отлично': /отлично/i,
 'как-нибудь': /как-нибудь/i
}

module.exports = function checkDialogue(takes) {
 const ends = new Map()
 for (const [id, take] of Object.entries(takes)) {
  if (!take.ru || !take.script || !take.direction) throw Error('Incomplete script ' + id)
  const line = ' ' + take.script.toLowerCase().replace(/[^a-z]+/g, ' ') + ' '
  for (const [term, pattern] of Object.entries(recurring)) {
   if (pattern.test(take.ru) && !line.includes(' ' + words[term] + ' '))
    throw Error(`${id} — ${term} → ${words[term]} missing in ${take.script}`)
  }
  if(/^[89]\./.test(id)){
   for(const [term,pattern] of Object.entries({
    'внучка':/внуч/iu,'дедушка':/дедушк/iu,'согласиться':/соглас[ен]/iu,
    'двор':/двор/iu,'плечо':/плеч/iu,'Новый Метод':/новый метод/iu,
    'Возведение Основания':/возведени. основан/iu,'Зарождающаяся Душа':/зарождающ/iu,
    'прорыв':/прорыв/iu,'год':/ лет[. ]/iu,'тысяча':/тысяч/iu,'сорок':/сорок/iu,
    'серебряная монета':/серебряных монет/iu,'материалы':/материал/iu,'монстр':/монстр/iu
   }))if(pattern.test(take.ru)&&!line.includes(' '+words[term]+' '))throw Error('Missing '+term+' in '+id)
  }
  if(id.startsWith('12.')){
   for(const [term,pattern] of Object.entries({
    'Императрица':/императрицы/iu,'Главная Наложница':/главной наложницы/iu,
    'дочь':/дочь/iu,'документы':/документы/iu,'комната':/комнат/iu,'простите':/простите/iu,
    'Новый Метод':/новый метод/iu,'Базовый Метод':/базовому методу/iu,
    'добрый день':/добрый день/iu,'ты тоже':/ты тоже/iu,'удивительно':/удивительно/iu
   }))if(pattern.test(take.ru)&&!line.includes(' '+words[term]+' '))throw Error('Missing '+term+' in '+id)
  }
  if(id.startsWith('7.')){
   for(const [term,pattern] of Object.entries({
    'Базовый Метод':/базов/iu,'Новый Метод':/новый метод/iu,'двадцать':/двадцать/iu,
    'дедушка':/дедушк/iu,'тётенька':/тётеньк/iu,'обдумать':/подума/iu
   }))if(pattern.test(take.ru)&&!line.includes(' '+words[term]+' '))throw Error('Missing '+term+' in '+id)
  }
  const chapter = id.split('.')[0]
  for (const lang of ['ru','en','zh']) {
   const file = `${take.voice}-${chapter}-${lang}.mp3`
   const [start, duration] = take.clips[lang] || []
   if (!ends.has(file)) fs.accessSync(path.join(__dirname, '../docs/voices', file))
   if (!Number.isFinite(start + duration) || !(duration > 0) || start < (ends.get(file) ?? 0))
    throw Error(`Invalid or overlapping clip ${id} in ${file}`)
   ends.set(file, start + duration)
  }
 }
}

if (require.main === module) module.exports(require('./voices.json'))
