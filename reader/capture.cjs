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
 const bare=process.env.READER==='bare'
 const p=dir+'/'+name.slice(0,3)+(bare?'-bare':'')
 await require('sharp')(c.toBuffer('image/png')).extract({left:0,top:0,width:800,height:h}).png().toFile(p+'.png')
 if(!bare)fs.writeFileSync(p+'.json',JSON.stringify(items))
 items=[]
}
