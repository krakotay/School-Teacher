const clips=require('./voices.json')
const roles={
 T:'master',S:'seller',V:'seller',G:'rebel',A:'mum',M:'master',
 'Учитель':'master','Мать Хулиганки':'mum','Хулиганка':'rebel','Слабачка':'shy',
 'Классрук':'mentor','Внучка Удана':'sword','Женский голос':'sword',
 'Староста':'captain','Распорядитель':'judge','Ученик':'pupil','Ученики':'pupil',
 'Зритель':'crowd','Другой зритель':'other','Воображаемый одноклассник':'rival'
}

// Indices into each actor's MP3. Rotate takes within each delivery style.
const takes={
 master:{ask:[0,8,10,1,18],say:[3,11,2,14,15,9,20],loud:[6,12,7,17],soft:[4,13,5,16,10,19]},
 seller:{ask:[7,4,11,14],say:[2,12,5,8,16,10,15],loud:[0,1,3,13,6,9]},
 mum:{ask:[1,3,8],say:[2,5,7,8],loud:[0,4,9,6]},
 rebel:{ask:[0,6,9,3],say:[2,8,10],loud:[1,7,11,4,3,9],soft:[5,10]},
 shy:{say:[1,2,5,7,0,4,6,3,1]},
 mentor:{ask:[2,6,11],say:[0,1,5,8,10],loud:[3,7,8,1,10],soft:[4,9]},
 sword:{ask:[4,9,6],say:[0,2,5,8,3,10,6],loud:[1,7],soft:[6]},
 captain:{ask:[0,5],say:[2,7],loud:[1,3,6,4],soft:[4]},
 judge:{ask:[0,1,2,3],say:[4,5],loud:[6,7]},
 pupil:{ask:[0,4],say:[3,6],loud:[5,1],soft:[2,7]},
 crowd:{ask:[0]},
 other:{say:[0]},
 rival:{ask:[0]}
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
 '06/026':['hit',400,430],'06/032':['wind',320,350],'06/048':['aura',257,224]
}

function dialogue(layer,ch,k){
 const {name='',role,t,x,y,end,w,b,z}=layer
 const [speaker,kind]=name.split(' · ')
 if(!role&&!/^(речь|за кадром|мысль|шёпот)/.test(kind))return
 if(role==='N'||speaker==='Автор')return
 const quiet=role==='M'||/^(мысль|шёпот)/.test(kind)
 const cx=b?b[0]+b[2]/2:x,cy=b?b[1]+b[3]/2:(y+end)/2
 // Leave space for the balloon outline, its tail and translated text.
 const side=cx>400?-1:1
 const edge=Math.round(cx+side*(b?b[2]/2+75:w/2+32))
 return {
  cx:Math.round(cx),height:Math.ceil(b?b[3]:end-y+z),
  x:Math.max(44,Math.min(756,edge)),y:Math.round(cy),side,
  voice:ch==='02'&&k==='061'?'rebel':roles[role||speaker],
  tone:quiet?'soft':t.includes('?')?'ask':t.includes('!')?'loud':'say'
 }
}

module.exports=function scenes(pages){
 const chapters=[],counters={}
 for(const {ch,k,layers} of pages){
  const chapter=chapters[ch-1]??=[]
  const lines=layers.map(l=>dialogue(l,ch,k)).filter(Boolean).sort((a,b)=>a.y-b.y)
  if(ch==='01'&&k==='060')lines.unshift({voice:'master',tone:'loud',cx:400,y:105,height:186})
  for(const line of lines){
   const {voice,tone}=line
   const options=takes[voice]?.[tone]
   if(!options)throw Error('Missing voice for '+ch+'/'+k+' '+voice+' '+tone)
   const key=voice+tone
   const index=counters[key]??0
   counters[key]=index+1
   const [offset,duration]=clips[voice][options[index%options.length]]
   Object.assign(line,{offset,duration})
  }
  chapter.push({action:action[ch+'/'+k],lines})
 }
 return chapters
}
