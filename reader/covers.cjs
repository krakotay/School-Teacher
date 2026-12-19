// The same illustration on each copy. Coordinates relative to the local crop:
// clockwise corners below the title, followed by a clip around fingers and trim.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const covers={
 '01/005':[100,770,
  [[119,57,254,69,186,189,52,172],'M40 0H280V200H67L47 118Z'],
  [[302,80,441,94,400,220,238,197]],
  [[498,108,654,120,615,253,450,230],'M440 98L511 98L519 91H670V260H440Z']],
 '01/008':[300,400,[[56,96,219,68,255,258,99,283],'M0 0H280V217Q240 231 235 267L100 295L94 252L94 206L76 186L73 165H0Z']],
 '01/012':[400,210,[[80,156,352,88,490,342,226,411],'M0 0H326V420H0Z']],
 '01/025':[350,350,[[88,78,322,63,266,315,33,331],'M0 0H350V215L282 220Q247 232 272 252Q240 254 254 282Q237 290 244 303H53L49 289L65 276L65 260L75 246L67 222L78 215L73 197L56 178Z']],
 '01/026':[240,520,[[46,224,229,191,287,370,105,403],'M0 0H310V420H0V335H91Q102 314 74 308L0 300Z']],
 '01/038':[340,585,[[82,78,249,103,201,266,17,244],'M0 0H270V126L222 151Q205 171 227 185L200 273L0 250V160L47 154L44 100H0Z']],
 '01/043':[150,560,[[66,78,186,101,147,231,23,207],'M0 0H210V240H111L116 223Q131 220 126 204Q121 199 80 200L99 184Q107 164 82 174L0 200Z']],
 '02/013':[346,675,[[81,87,165,77,218,174,105,191]]]
}
module.exports=async (ctx,key)=>{
 if(!covers[key])return
 const [x,y,...copies]=covers[key]
 const art=await loadImage(__dirname+'/cover.png')
 ctx.save();ctx.translate(x,y);ctx.fillStyle="#385787"
 for(const d of ({
  "01/008":["M67 50L205 29L213 68L73 94Z"],
  "01/012":["M72 142L326 72V160L127 238Z"],
  "01/025":["M102 25L316 11L309 55L96 82Z"],
  "01/026":["M51 178L201 151L211 187L58 222Z"]
 }[key]||[]))ctx.fill(new Path2D(d))
 ctx.restore()
 // Render narrow strips at high resolution, then downsample once.
 for(const [[ax,ay,bx,by,cx,cy,dx,dy],clip] of copies){
  const scale=4,w=Math.ceil(Math.max(bx,cx)),h=Math.ceil(Math.max(cy,dy))
  const c=createCanvas(w*scale,h*scale),g=c.getContext('2d')
  g.scale(scale,scale)
  if(clip)g.clip(new Path2D(clip))
  g.clip(new Path2D(`M${ax} ${ay}L${bx} ${by}L${cx} ${cy}L${dx} ${dy}Z`))
  for(let j=0;j<art.height;j++){
   const v=j/art.height,l=ax+(dx-ax)*v,t=ay+(dy-ay)*v
   g.save()
   g.transform((bx+(cx-bx)*v-l)/art.width,(by+(cy-by)*v-t)/art.width,
    (dx-ax+cx-bx)/(2*art.height),(dy-ay+cy-by)/(2*art.height),l,t)
   g.drawImage(art,0,j,art.width,1,0,0,art.width,3)
   g.restore()
  }
  const png=await require('sharp')(c.toBuffer('image/png')).resize(w,h).png().toBuffer()
  ctx.drawImage(await loadImage(png),x,y)
 }
}
