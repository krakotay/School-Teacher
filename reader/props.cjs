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
 if(key==='01/038')cover(439,637,146,-10,20,29)
 if(key==='01/043')cover(232,619,111,-9,23,26)
 if(key==='02/013'){
  const art=await require('@napi-rs/canvas').loadImage(__dirname+'/cover.png')
  ctx.save()
  ctx.transform(1,-.14,.39,1,434,769)
  ctx.imageSmoothingQuality="high";ctx.drawImage(art,0,0,80,92)
  ctx.restore()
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
