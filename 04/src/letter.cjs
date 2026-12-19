const ink='#162f36', gold='#ffdc8a', blue='#2d426b'
module.exports=async({n,x,y,w,h,height,box,layer,add,type})=>{
 const g=layer(),bottom=y+h
 const backing=async()=>add('Плашки',g.canvas.toBuffer('image/png'))
 if(n===1||n===70){
  box(g,245,39,310,67,ink)
  await backing()
  await type('Время',n===1?'Полгода спустя.':'На следующий день.',400,84,32,600,'#ffffff')
 }
 if(n===3||n===31){
  box(g,95,bottom+24,610,132,ink,null,8)
  await backing()
  await type('Персонаж',n===3?'Хулиганка, 14 лет.':'Классрук.',400,bottom+79,42,800,gold)
  await type('Ступень','Конденсация Ци — '+(n===3?'четвёртая':'девятая')+' ступень.',400,bottom+130,32,500,'#ffffff')
 }
 if(n===8){
  for(let [i,t] of ['ДЕТСКИЙ ТУРНИР','Возрастные категории','Младшая  /  Старшая','Условия участия','Заявка и взнос при регистрации'].entries())
   await type('Объявление '+i,t,400,y+h*[.525,.614,.674,.765,.823][i],i===0?42:i%2?31:27,i===0?900:i%2?700:500,i===0?'#9a3f28':'#47281a')
 }
 if(n===9)await type('Вывеска','ШКОЛА УЧИТЕЛЯ',400,y+h*.169,46,900,'#412216')
 if(n===10||n===69)await type('Счёты',n===10?'Щёлк.   Щёлк.   Щёлк.':'Щёлк.',400,bottom+90,48,800,ink)
 if(n===28)await type('Знамя','У\nД\nА\nН',x+w*.163,y+h*.229,56,800,gold,65)
 if(n===29){
  let a=[.128,.386,.634,.885]
  for(let p of a)box(g,x+p*w-63,y+h*.19,126,72,'#dcfff2',null,14)
  await backing()
  for(let [i,p] of a.entries())await type('Восприятие '+i,'КЦ'+(3+i%2),x+p*w,y+h*.19+50,40,800,'#174c47')
 }
 if(n===47)await type('Усиление','ВУМ!',400,bottom+102,85,900,'#a63a12')
 if(n===55){
  box(g,39,42,353,82,'#853414',null,9);box(g,408,42,353,82,blue,null,9)
  await backing()
  await type('Слева','Хулиганка — КЦ4',215,96,35,800,'#fff7e8')
  await type('Справа','Классрук — КЦ9',584,96,35,800,'#ffffff')
 }
 if(n===71){
  box(g,14,bottom+27,384,189,'#853414',null,6);box(g,402,bottom+27,384,189,blue,null,6)
  box(g,313,bottom+5,174,52,ink,null,6)
  await backing()
  await type('Поединок','ПРОТИВ',400,bottom+42,35,900,gold)
  for(let i=0;i<2;i++){
   let cx=206+i*388
   await type('Имя '+i,i?'Староста':'Хулиганка',cx,bottom+93,42,900,'#ffffff')
   await type('Участник '+i,i?'Внешний ученик Удана':'14 лет',cx,bottom+130,29,500,gold)
   await type('Ступень '+i,'Конденсация Ци —\nчетвёртая ступень.',cx,bottom+166,28,600,'#ffffff',33)
  }
 }
}
