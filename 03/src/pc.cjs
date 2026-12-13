const {spawn}=require('node:child_process'), readline=require('node:readline')
module.exports=function(){
 const p=spawn('photocraft-cli',['serve','--no-gpu','--automation-read-root',process.cwd(),'--automation-write-root',process.cwd()],{stdio:['pipe','pipe','inherit']})
 let seq=0,waiting=new Map()
 readline.createInterface({input:p.stdout}).on('line',l=>{
   const {id,result,ok,error}=JSON.parse(l),[yes,no,method]=waiting.get(id)
   waiting.delete(id)
   if(!ok)return no(Error(method+' '+error))
   if(result?.warnings?.some(w=>w.includes('font')))console.warn(result.warnings)
   yes(result)
 })
 p.on('exit',()=>{for(const [,no] of waiting.values())no(Error('PhotoCraft closed'))})
 function call(method,params={}){return new Promise((yes,no)=>{
   let id=++seq;waiting.set(id,[yes,no,method]);p.stdin.write(JSON.stringify({id,method,params})+'\n')
 })}
 return {call,cmd:(command,params={})=>call('engine.execute',{command,params}),end:()=>p.stdin.end()}
}
