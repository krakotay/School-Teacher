const {loadImage}=require('@napi-rs/canvas')
const patches=require('./patches.json')
module.exports=async (ctx,page)=>{
 for(const {file,left,top} of patches[page]||[]){
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(await loadImage(__dirname+'/'+file),left,top)
  ctx.restore()
 }
}
