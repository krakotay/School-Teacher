const fs=require('fs')
let a=fs.readFileSync('src/chapter.txt','utf8').trim().split(/^Кадр \d+\. */m),out={}
for(let i=1;i<=48;i++){
 let role,kind
 out[i]=[]
 for(let l of a[i].split('\n')){
 let m=l.match(/^(Учитель|Мать Хулиганки|Хулиганка|Слабачка)(, [^:]+)?:/)
 if(m){role=m[1];kind=l.includes('мысленно')?'мысль':l.includes('за кадром')?'за кадром':'речь';l=l.slice(m[0].length)}
 if(l.startsWith('— ')||l.startsWith('«'))out[i].push({role,kind,text:l.replace(/^— |^«|»/g,'')})
 }
}
console.log(JSON.stringify(out,null,2))
