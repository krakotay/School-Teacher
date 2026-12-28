const fs=require('fs'),pc=require('../03/src/pc.cjs')()
;(async()=>{
for(const ch of process.argv.length>2?process.argv.slice(2):['03','04','05','06']){
 const dest='reader/work/'+ch
 fs.mkdirSync(dest,{recursive:true})
 for(const f of fs.readdirSync(ch+'/pages').filter(x=>x.endsWith('.pcraft')).sort()){
 const k=dest+'/'+f.slice(0,3)
 await pc.call('doc.open',{path:ch+'/pages/'+f})
 const {layers,height}=await pc.call('doc.inspect')
 const items=layers.reverse().filter(l=>l.kind==='Type'&&l.visible)
 await pc.call('doc.save',{path:k+'-ru.png'})
 for(const l of items)await pc.cmd('layer.delete',{layer:l.id})
 await pc.call('doc.save',{path:k+'.png'})
 const clouds=layers.filter(l=>l.visible && /^Облако /.test(l.name))
 if(clouds.length){
  for(const l of clouds)await pc.cmd('layer.delete',{layer:l.id})
  await pc.call('doc.save',{path:k+'-bare.png'})
 }
 await pc.call('doc.close')
 fs.writeFileSync(k+'.json',JSON.stringify(items.map(l=>({name:l.name,t:l.text.text,z:l.text.sizePt,b:l.bounds}))))
 }
 console.log(ch)
}
})().finally(()=>pc.end())
