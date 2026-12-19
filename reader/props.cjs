// Affine placement on the plane of the printed object. All positions are in page pixels.
module.exports=async function(ctx,label,rect,key,schedule){
 function cover(x,y,w,slant,rise,h,iron=false){
  ctx.save()
  ctx.transform(w/300,rise/300,slant/90,h/90,x,y)
  rect(0,0,300,90,iron?'#fff1ce':'#153863','#ffe29c',4,3)
  if(iron)label('Железный кулак',150,45,'b',42,'#7a2017',278)
  else{
   label('ВЕЛИКИЙ ПУТЬ',150,19,'b',34,'#ffdf84',280)
   label('НЕБЕСНОГО МОГУЩЕСТВА',150,51,'b',27,'#fff0aa',286)
   label('Начальное руководство',150,77,'s',21,'#ffffff',280)
  }
  ctx.restore()
 }
 if(key==='01/005'){
  cover(245,800,126,-19,12,29)
  cover(425,820,134,-18,14,32)
  cover(618,855,141,-10,13,24)
 }
 if(key==='01/012')cover(454,308,230,33,-56,60)
 if(key==='01/033')cover(430,446,182,-9,-60,37,true)
 if(key==='01/034'){
  cover(139,400,55,6,-21,21)
  cover(157,447,54,3,-22,12,true)
  ctx.save()
  ctx.transform(.30,-.12,.06,.27,164,461)
  const {Path2D}=require('@napi-rs/canvas')
  ctx.fillStyle='#ffcd58'
  ctx.fill(new Path2D('M60 0L70 18L102 2L93 27L126 25L101 46L112 58L90 61L58 97L28 102L32 88L4 89L22 69L0 59L23 45L9 18L43 25Z'))
  ctx.strokeStyle='#7a2017';ctx.lineWidth=6;ctx.fillStyle='#fff1ce'
  const fist=new Path2D('M43 98V81Q20 72 28 52V34Q29 21 44 26Q55 13 65 23Q81 15 84 29Q103 22 98 49Q98 69 76 81V98')
  ctx.fill(fist);ctx.stroke(fist)
  ctx.stroke(new Path2D('M44 27V46M65 24V48M84 28V49M28 52Q35 44 59 48Q75 63 40 64M67 49Q82 56 96 47'))
  ctx.restore()
 }
 if(key==='01/038')cover(439,637,146,-10,20,29)
 if(key==='01/043')cover(232,619,111,-9,23,26)
 if(key==='02/013'){
  cover(428,733,68,13,-9,30)
 }
 if(key==='02/045'){
  ctx.save()
  ctx.transform(1,.034,-.196,1,211,543)
  rect(-6,-2,212,143,'#f8e2bf','#906039',3,1.7)
  schedule.forEach((line,i)=>{
   if(i)rect(1,2+17*i,196,1,'#d0a67b')
   label(line,99,11+i*17,'s',14,'#512719',193)
  })
  ctx.restore()
 }
}
