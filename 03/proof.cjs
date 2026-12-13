const sharp=require('sharp'),fs=require('fs')
;(async()=>{for(let i=1;i<=56;i+=12){
let list=[]
for(let j=0;j<12;j++){let p='work/'+String(i+j).padStart(3,'0')+'.png';if(fs.existsSync(p))list.push({input:await sharp(p).resize(234).png().toBuffer(),left:j%4*240,top:Math.floor(j/4)*380})}
if(list.length)await sharp({create:{width:960,height:1140,channels:3,background:'#ccc'}}).composite(list).png().toFile('work/proof'+i+'.png')}})()
