const sharp=require('sharp'),fs=require('fs')
;(async()=>{for(let n=1;n<=12;n++){if(!fs.existsSync('art/'+n+'.png'))continue
let {data,info:{width:w,height:h}}=await sharp('art/'+n+'.png').greyscale().raw().toBuffer({resolveWithObject:true})
function find(x,y){let a=[];for(let i=-125;i<=125;i++){
let s=0;for(let j=0;j<(x?h:w);j++)s+=data[x?j*w+x+i:(y+i)*w+j]<90
a.push([i,Math.round(s/(x?h:w)*100)])
}return a.sort((a,b)=>b[1]-a[1]).slice(0,4).map(([v,s])=>v+'@'+s).join(' ')}
console.log(n,w,h,find(Math.round(w/2),0),'/ ',find(0,Math.round(h/3)),'/ ',find(0,Math.round(h*2/3)))
}})()
