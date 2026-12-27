const fs=require('fs')
const dir='../reader/work/'+process.cwd().split('/').pop()
fs.mkdirSync(dir,{recursive:true})
let items=[]
exports.reset=()=>{items=[]}
exports.label=(ctx,t,x,y,f,z,col,w,stroke,d,role)=>{
 const {a,b,c,d:sy,e,f:ty}=ctx.getTransform()
 items.push({t,x,y,f,z,col,w,stroke,d,role,m:[a,b,c,sy,e,ty]})
}
exports.save=async(name,c,h)=>{
 const p=dir+'/'+name.slice(0,3)
 await require('sharp')(c.toBuffer('image/png')).extract({left:0,top:0,width:800,height:h}).png().toFile(p+'.png')
 fs.writeFileSync(p+'.json',JSON.stringify(items))
 items=[]
}
