const fs=require('node:fs')
const number=n=>String(n).padStart(2,'0')
const episodes=[]
for(let n=8;fs.existsSync(__dirname+'/../'+number(n)+'/src/layout.json');n++)episodes.push(n)
module.exports={number,episodes}
