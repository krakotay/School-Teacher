const clips=require('./voices.json')
const roles={
 'Настоятель':'abbot','Главный Финансист':'finance','Дракончик':'dragon',
 T:'master',N:'master',S:'seller',V:'seller',G:'rebel',A:'mum',M:'master',
 'Учитель':'master','Мать Хулиганки':'mum','Хулиганка':'rebel','Слабачка':'shy',
 'Классрук':'mentor','Внучка Удана':'sword','Женский голос':'sword',
 'Девочка':'runner','Староста':'captain','Распорядитель':'judge','Ученик':'pupil','Ученики':'pupil',
 'Первая ученица':'first','Вторая ученица':'second','Ученица':'pupil',
 'Императрица':'empress','Главная Наложница':'consort','Старшая Близняшка':'senior','Младшая Близняшка':'junior',
 'Горожанин':'other','Зритель':'crowd','Другой зритель':'other','Воображаемый одноклассник':'rival'
}

// Contact points for the bursts of light, including panels without lettering.
const action={
 '01/016':['steel',303,230],
 '03/029':['aura',410,378],'03/038':['aura',400,410],
 '04/042':['aura',310,390],'04/046':['wind',400,310],
 '04/047':['aura',400,330],'04/048':['hit',395,380],
 '05/013':['hit',300,583],'05/014':['wind',420,290],
 '05/016':['wind',430,420],'05/017':['hit',373,580],
 '05/020':['hit',392,400],'05/023':['wind',440,390],
 '05/024':['hit',400,280],'05/026':['hit',400,215],
 '05/028':['wind',420,280],'05/030':['hit',436,195],
 '05/031':['hit',380,480],'05/034':['aura',270,650],
 '05/037':['hit',510,415],'05/043':['hit',390,410],
 '05/052':['aura',350,400],'05/055':['wind',337,455],
 '05/056':['hit',360,515],'05/057':['aura',205,300],'05/058':['hit',330,414],
 '06/004':['wind',470,337],'06/005':['steel',400,430],
 '06/011':['aura',425,280],'06/025':['wind',400,415],
 '06/026':['hit',400,430],'06/032':['wind',320,350],'06/048':['aura',257,224],
 '07/012':['aura',395,384],'07/021':['aura',400,530],
 '07/025':['steel',380,261],'07/028':['hit',365,301],
 '07/074':['aura',437,358],'07/076':['hit',595,420],
 '08/003':['aura',480,555],'08/014':['steel',400,410],
 '08/027':['click',330,666,4],'08/032':['aura',400,805],
 '08/034':['aura',405,560],'08/037':['aura',540,420],
 '08/039':['aura',400,1000],'08/043':['aura',400,720],
 '08/047':['steel',320,320],'08/048':['aura',490,343],
 '08/057':['wind',510,296],'08/058':['hit',400,270],
 '08/061':['steel',272,410],'08/062':['hit',394,536],
 '09/015':['click',511,502,1],'09/018':['hit',400,250],
 '09/027':['hit',382,503],'09/040':['wind',427,304],
 ...Object.fromEntries(require('./chapters.cjs').episodes.filter(c=>c>=10).flatMap(c=>
  Object.entries(require('../'+c+'/src/layout.json').actions||{}).map(([n,v])=>[c+'/'+n.padStart(3,'0'),v])))
}

function dialogue(layer,ch,k){
 const {name='',role,t,x,y,end,w,b,z}=layer
 const [speaker,kind]=name.split(' · ')
 if(!role&&!/^(речь|за кадром|мысль|шёпот)/.test(kind))return
 if(speaker==='Автор')return
 // These balloons have lettering and no recorded take. Leave the next
 // speaker's coordinates and timing independent of them.
 if(ch==='12'&&(speaker==='Обе'||k==='028'&&speaker==='Хулиганка'))return
 const quiet=role==='N'||role==='M'||/^(мысль|шёпот)/.test(kind)
 const cx=b?b[0]+b[2]/2:x,cy=b?b[1]+b[3]/2:(y+end)/2
 // Leave space for the balloon outline, its tail and translated text.
 const side=cx>400?-1:1
 const edge=Math.round(cx+side*(b?b[2]/2+75:w/2+32))
 return {
  cx:Math.round(cx),height:Math.ceil(b?b[3]:end-y+z),
  x:role==='N'?undefined:Math.max(44,Math.min(756,edge)),y:Math.round(cy),side,
  voice:ch==='02'&&k==='061'?'rebel':roles[role||speaker],
  tone:quiet?'soft':t.includes('?')?'ask':t.includes('!')?'loud':'say'
 }
}

module.exports=function scenes(pages){
 require('./check-dialogue.cjs')(clips)
 const chapters=[],used=new Set()
 for(const {ch,k,layers} of pages){
  const chapter=chapters[ch-1]??=[]
  const lines=layers.map(l=>dialogue(l,ch,k)).filter(Boolean).sort((a,b)=>a.y-b.y)
  if(ch==='01'&&k==='060')lines.unshift({voice:'master',tone:'loud',cx:400,y:105,height:186})
  for(const [i,line] of lines.entries()){
   // Each bubble has one performance, with a separate edit per translation.
   const id=[+ch,+k,i+1].join('.')
   const take=clips[id]
   if(take?.voice!==line.voice)
    throw Error('Missing or mismatched dialogue '+id+' for '+line.voice)
   if(+ch>=8){
    const layer=layers.find(l=>Math.round(l.y)===line.y)
    if(layer?.t.replace(/\s+/g,' ').trim()!==take.ru)throw Error('Stale dialogue '+id)
   }
   used.add(id)
   line.clips=['ru','en','zh'].map(lang=>take.clips[lang])
  }
  chapter.push({action:action[ch+'/'+k],lines})
 }
 if(used.size!==Object.keys(clips).length)throw Error('Unused dialogue in voices.json')
 return chapters
}
