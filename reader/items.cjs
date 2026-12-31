const fs=require('fs')
const layout=require('./ru-layout.json')
const items=[],pages=[]
const {number,episodes}=require('./chapters.cjs')
for(let c=1;c<=episodes.at(-1);c++){
 const ch=number(c),dir=__dirname+'/work/'+ch
 for(let file of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort()){
  const layers=[]
  for(let l of JSON.parse(fs.readFileSync(dir+'/'+file))){
   const p=layers.at(-1)
   if(l.col!=='#512719'&&l.m&&p&&l.z===p.z&&l.x===p.x&&l.w===p.w&&l.y>p.end&&l.y-p.end<1.3*l.z&&String(l.m)===String(p.m)){
    p.t+='\n'+l.t;p.end=l.y
   }else layers.push({...l,end:l.y})
  }
  for(const l of layers){
    let key=l.t.replace(/\s+/g,' ').trim()
    // Reuse the translation and its original typesetting until it is revised.
    if(c<=6 && l.b && layout[key]){
      const {key:old,t,b,z}=layout[key]
      Object.assign(l,{t,b,z})
      key=old
    }
    if(!items.includes(key))items.push(key)
    l.id=items.indexOf(key)
    if(c>=6){l.chapter=c;l.card=file==='008.json'}
    if(require.main===module&&!items.slice(0,-1).includes(key))console.log(l.id,key)
  }
  pages.push({ch,dir,k:file.slice(0,3),layers})
 }
}
module.exports={items,pages}
