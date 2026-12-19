const {loadImage}=require('@napi-rs/canvas')
module.exports=async({n,x,y,w,h,height,box,layer,add,type})=>{
 const g=layer(),bottom=y+h,ink='#16343c',gold='#ffdb88'
 const backing=async()=>add('Плашки',g.canvas.toBuffer('image/png'))
 if(n===11){
  box(g,22,41,375,80,'#8a361b',null,8);box(g,403,41,375,80,'#293e69',null,8)
  await backing()
  await type('Слева','Хулиганка — 14 лет, КЦ4.',210,94,31,700,'#fff9eb')
  await type('Справа','Староста — 14 лет, КЦ4.',590,94,31,700,'#ffffff')
 }
 let sound={13:'БУМ!',17:'БАХ!',31:'ГРОХОТ!',55:'ВЖУХ!'}[n]
 if(sound)await type('Удар',sound,400,bottom+93,83,900,n===55?'#0a6277':'#9f3618')
 if(n===35||n===52){
  box(g,74,bottom+24,652,134,ink,null,10);await backing()
  await type('Техника',n===35?'Железный кулак':'Духовный меч Удана.',400,bottom+81,43,800,gold)
  await type('Сведения',n===35?'Стоимость — десять медяков.':'Начальная техника внешних учеников.',400,bottom+129,32,500,'#ffffff')
 }
 async function inset(file,j,cx,cy,size,circle=false){
  const pic=await loadImage(file),W=pic.width/2,H=pic.height/3
  g.save();g.beginPath()
  if(circle)g.arc(cx,cy,size/2,0,2*Math.PI);else g.roundRect(cx-size/2,cy-size/2,size,size,12)
  g.lineWidth=16;g.strokeStyle='white';g.stroke();g.clip()
  g.drawImage(pic,W*(j%2)+21,H*Math.floor(j/2)+21,W-42,H-42,cx-size/2,cy-size/2,size,size)
  g.strokeStyle=ink;g.lineWidth=7;g.stroke();g.restore()
 }
 if(n===3){
  await inset('../04/art/15x.png',2,x+w*.748,y+h*.323,w*.465,true)
  for(let [xx,yy,r] of [[.561,.54,11],[.522,.584,6]]){g.beginPath();g.arc(x+w*xx,y+h*yy,r,0,Math.PI*2);g.fillStyle=ink;g.fill()}
 }
 if(n===68){
  for(let [i,[f,j]] of [['../04/art/14x.png',3],['../04/art/15x.png',2],['art/10x.png',2]].entries())await inset(f,j,149+251*i,bottom+140,233)
 }
 if(n===69){
  await inset('art/6x.png',4,248,height-148,228,true)
  await inset('art/9x.png',3,552,height-148,228,true)
 }
 if([3,68,69].includes(n))await add('Воспоминание',g.canvas.toBuffer('image/png'))
}
