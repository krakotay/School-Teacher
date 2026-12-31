// Split-tone print, from deep brown ink to warm ivory. Apply before lettering,
// in device pixels, only to the rectangle occupied by the recollection.
const tones = [[32,19,15], [106,68,41], [173,127,80], [224,190,140], [255,244,217]]
const palette = Array.from({length:256}, (_,i)=>{
 const p=i/255*(tones.length-1), k=Math.min(tones.length-2,Math.floor(p))
 return tones[k].map((v,c)=>Math.round(v+(tones[k+1][c]-v)*(p-k)))
})

module.exports = function memory(g,x,y,width,height,opacity){
 g.save()
 g.resetTransform()
 const image=g.getImageData(x,y,width,height)
 const pixels=image.data
 for(let i=0;i<pixels.length;i+=4){
  const luma=(54*pixels[i]+183*pixels[i+1]+19*pixels[i+2]+128)>>8
  const tone=palette[luma]
  const alpha=opacity?opacity(pixels[i],pixels[i+1],pixels[i+2]):1
  for(let c=0;c<3;c++)pixels[i+c]+=(tone[c]-pixels[i+c])*alpha
 }
 g.putImageData(image,x,y)
 g.restore()
}
