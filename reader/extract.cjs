const fs=require('fs'),pc=require('../03/src/pc.cjs')()
;(async()=>{
for(const ch of process.argv.length>2?process.argv.slice(2):['03','04','05','06','07']){
 const dest='reader/work/'+ch
 fs.mkdirSync(dest,{recursive:true})
 const files=fs.readdirSync(ch+'/pages').filter(x=>x.endsWith('.pcraft')).map(f=>ch+'/pages/'+f)
 const stages=ch+'/src/stages.json'
 if(fs.existsSync(stages)){
  const ids=Object.keys(JSON.parse(fs.readFileSync(stages)))
  require('node:child_process').execFileSync(process.execPath,['build.cjs',...ids],{cwd:ch,stdio:'inherit'})
  for(const id of ids)files.push(ch+'/work/'+id.padStart(3,'0')+'.pcraft')
 }
 for(const path of files){
 const f=require('node:path').basename(path)
 const k=dest+'/'+f.slice(0,3)
 await pc.call('doc.open',{path})
 const {layers,height}=await pc.call('doc.inspect')
 const items=layers.reverse().filter(l=>l.kind==='Type'&&l.visible)
 await pc.call('doc.save',{path:k+'-ru.png'})
 for(const l of items)await pc.cmd('layer.delete',{layer:l.id})
 await pc.call('doc.save',{path:k+'.png'})
 await pc.call('doc.close')
 const bounds=layers.find(l=>l.name==='Рамка')?.bounds
 for(const file of [k+'-ru.png',k+'.png']){
  const result=await require('./flashbacks.cjs')(ch,f.slice(0,3),file,bounds)
  if(result!==file)fs.writeFileSync(file,result)
 }
 fs.writeFileSync(k+'.json',JSON.stringify(items.map(l=>({name:l.name,t:l.text.text,z:l.text.sizePt,b:l.bounds}))))
 }
 console.log(ch)
}
})().finally(()=>pc.end())
