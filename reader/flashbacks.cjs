// PhotoCraft uses publication page numbers, which can differ from the script.
// Keep the original document and the cached raster untouched.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const memory=require('./memory.cjs')
const whole={3:[18,19,20],5:[40,41],6:[44,45,47,48],7:[25,28,35,36,37,56]}
const insets={
 '05/003':[[593,297,178]],
 '05/068':[[149,902,113],[400,902,113],[651,902,113]],
 '05/069':[[248,1015,110],[552,1015,110]]
}
module.exports=async function flashback(ch,key,file,bounds){
 const id=ch+'/'+key
 const full=whole[+ch]?.includes(+key)
 if(!full&&!insets[id]&&id!=='06/049')return file
 const pic=await loadImage(file)
 const g=createCanvas(pic.width,pic.height).getContext('2d')
 g.drawImage(pic,0,0)
 if(full){
  const [x,y,w,h]=bounds
  memory(g,x+3,y+3,w-6,h-6)
 }else if(id==='06/049'){
  // Use the painted vignette's own feathered alpha as the selection.
  const mask=await loadImage(__dirname+'/../06/art/edits/049-1.png')
  const m=createCanvas(mask.width,mask.height).getContext('2d')
  m.drawImage(pic,-bounds[0],-bounds[1])
  memory(m,0,0,mask.width,mask.height)
  m.globalCompositeOperation='destination-in'
  m.drawImage(mask,0,0)
  g.drawImage(m.canvas,bounds[0],bounds[1])
 }else{
  for(const [x,y,r] of insets[id]){
   g.save()
   g.beginPath()
   if(id==='05/068')g.roundRect(x-r,y-r,2*r,2*r,9)
   else g.arc(x,y,r,0,Math.PI*2)
   g.clip()
   const part=createCanvas(2*r,2*r).getContext('2d')
   part.drawImage(pic,r-x,r-y)
   memory(part,0,0,2*r,2*r)
   g.drawImage(part.canvas,x-r,y-r)
   g.restore()
  }
 }
 return g.canvas.toBuffer('image/png')
}
