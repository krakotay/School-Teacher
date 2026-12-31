const $=s=>document.querySelector(s),main=$('main'),lang=$('select'),slider=$('input'),pdf=$('#pdf'),panel=$('aside')
const labels=[
['Школа Учителя','Главы','Глава','Учитель','Первый ученик','Вторая ученица','Не по правилам','Сила и мастерство','Гениальная мечница','Школа Учителя','Настоящая сила','Расходы великой секты','Девушка моей мечты','Идеальная пара','Имперские близняшки','Далее','К началу','Повторить','Ожидание сети','Скачать главу в PDF'],
['The Teacher’s School','Chapters','Chapter','The Teacher','The First Student','The Second Student','Against the Rules','Power and Skill','The Sword Prodigy','The Teacher’s School','True Strength','The Cost of a Great Sect','The Girl of My Dreams','A Perfect Match','The Imperial Twins','Next','Back to start','Retry','Waiting for network','Download chapter as PDF'],
['师父的学堂','目录','第','师父','开山弟子','第二个徒弟','不合规矩','力量与技巧','天才女剑客','师父的学堂','真正的力量','大宗门的开销','梦中情人','天生一对','皇室双姝','下一话','回到开头','重试','等待网络连接','下载本话 PDF']]
const codes=['ru','en','zh'],params=new URLSearchParams(location.search)
let l=Math.max(0,codes.indexOf(params.get('lang')||localStorage.lang||navigator.language.slice(0,2))),ch=Number(params.get('ch')||localStorage.ch||1)-1
if(!book[ch])ch=0
let t,observer,active=0,queue=[],serial=0
const path=(id,retry=false)=>'p/'+id+'.jpg'+(retry?'?retry='+Date.now():'')
let checking
// A tab may outlive a deployment. Reconcile by chapter and page, never by old file name.
function refreshBook(){
 if(checking)return checking
 checking=(async()=>{
  const response=await fetch('book.js?retry='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!response.ok)return
  const match=/^const book=(\[.*\]);\s*$/.exec(await response.text())
  if(!match)return
  const next=JSON.parse(match[1])
  if(!Array.isArray(next)||next.length!==book.length||!next.every((chapter,c)=>
   Array.isArray(chapter)&&chapter.length===book[c].length&&chapter.every(row=>
   Array.isArray(row)&&row.length===4&&Number.isInteger(row[0])&&row[0]>0&&row.slice(1).every(id=>/^[a-f0-9]{18}$/.test(id)))))return
  const redraw=next[ch].some((row,i)=>row[l+1]!==book[ch][i][l+1])
  for(let c=0;c<book.length;c++)book[c].splice(0,book[c].length,...next[c])
  if(redraw){
   const i=pos(),f=main.children[i]
   openChapter(ch,i,(scrollY+main.offsetTop-f.offsetTop)/f.offsetHeight)
  }
 })().catch(()=>{}).finally(()=>{checking=null})
 return checking
}
function pump(){
 while(active<3&&queue.length){
  let f=queue.shift()
  if(!f.near||!f.isConnected||f.busy||f.done)continue
  f.busy=true;active++
  const img=new Image(),timer=setTimeout(()=>{img.src='';finish(false)},65000)
  function finish(ok){
   if(!f.busy)return
   clearTimeout(timer);img.onerror=img.onload=null;active--;f.busy=false
   if(ok){
    f.done=true
    f.replaceChildren(img)
    if(!f.scene?.reveal)f.style.backgroundImage='none'
    if(f.isConnected){
     if(f.near && f.n>=+slider.value)window.lettering?.prepare(f,img,f.scene,l)
     if(f.n===+slider.value)window.focusPanel?.(f,ch,l)
    }
   }
   else if(f.isConnected){
    if(f.tries===0||f.tries%4===0)refreshBook()
    if(f.tries>0)f.innerHTML='<button>↻ '+t.at(-3)+'</button>'
    f.onclick=()=>{if(!f.done){queue.unshift(f);pump()}}
    setTimeout(()=>{if(f.near&&!f.done){queue.push(f);pump()}},Math.min(30000,750*2**f.tries++))
   }
   pump()
  }
  img.alt=String(f.n);img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=path(f.id,f.tries>0)
 }
}
function pos(){
 // A short dialogue-only panel must still get a turn when aligned at the top.
 const figures=main.children
 const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-1
 const top=main.offsetTop
 const i=atEnd?figures.length-1:Math.max(0,Array.from(figures).findLastIndex((f,n)=>{
  const limit=n?Math.min(innerHeight*.4,top+figures[n-1].offsetHeight*.65):top
  return f.getBoundingClientRect().top<=limit
 }))
 // Remember even skipped figures whose images are still loading.
 for(let n=i-1;n>=0 && !figures[n].passed;n--){
  const f=figures[n]
  f.passed=true
  window.lettering?.finish(f)
 }
 slider.value=i+1;$('article span').textContent=(i+1)+' / '+slider.max
 window.focusPanel?.(main.children[i],ch,l)
 localStorage['p'+ch]=i
 return i
}
function jump(i,ratio=0){
 const el=main.children[i]||main.firstChild
 window.scrollTo(0,el.offsetTop+ratio*el.offsetHeight-main.offsetTop)
 pos()
}
function openChapter(index,page=0,ratio=0){
 ch=index;localStorage.ch=ch+1;lang.selectedIndex=l;localStorage.lang=codes[l];t=labels[l]
 document.documentElement.lang=l===2?'zh-Hans':codes[l]
 document.title=t[ch+3]+' · '+t[0];$('strong').textContent=t[0];$('h2').textContent=t[1]
 history.replaceState(null,'','?ch='+(ch+1)+'&lang='+codes[l])
 pdf.title=t.at(-1);panel.classList.remove('open')
 $('nav').replaceChildren(...book.map((_,i)=>{
  const b=document.createElement('button');b.className=i===ch?'on':''
  b.innerHTML='<img alt="" src="'+i+'.webp"><div><small>'+t[2]+' '+String(i+1).padStart(2,'0')+(l===2?' 话':'')+'</small>'+t[i+3]+'</div>'
  b.onclick=()=>openChapter(i);return b
 }))
 window.lettering?.clear()
 observer?.disconnect();queue=[]
 slider.max=book[ch].length
 main.replaceChildren(...book[ch].map((row,i)=>{
  const f=document.createElement('figure')
  f.id=row[l+1];f.n=i+1;f.key=(ch+1)+'.'+f.n
  f.scene=window.readerScenes?.[ch]?.[i];f.tries=0
  f.style.aspectRatio='800/'+row[0]
  return f
 }))
 $('footer').innerHTML='<button>'+(ch===book.length-1?t.at(-4)+' ↑':t.at(-5)+' · '+t[4+ch]+' →')+'</button>'
 $('footer button').onclick=()=>openChapter((ch+1)%book.length)
 jump(page,ratio)
 observer=new IntersectionObserver(entries=>{
  for(let {target:f,isIntersecting:v} of entries){
   f.near=v
   if(!v && f.letters)window.lettering?.finish(f,false)
   if(v && f.done && f.n>=+slider.value)window.lettering?.prepare(f,f.querySelector('img'),f.scene,l)
   if(v&&!f.done){
    const paper=!f.read && window.lettering?.enabled && f.scene?.reveal?.paper
    f.style.backgroundImage='url(p/'+(paper||f.id)+'.webp)'
    queue.push(f)
   }
  }
  queue.sort((a,b)=>Math.abs(a.n-slider.value)-Math.abs(b.n-slider.value));pump()
 },{rootMargin:'115% 0px'})
 for(let f of main.children)observer.observe(f)
}
history.scrollRestoration='manual'
openChapter(ch,Number(params.get('page'))-1>=0?Number(params.get('page'))-1:Number(localStorage['p'+ch]||0))
addEventListener('scroll',pos,{passive:true})
addEventListener('resize',pos)
slider.oninput=()=>jump(slider.value-1)
lang.onchange=()=>{let i=pos(),f=main.children[i];l=lang.selectedIndex;openChapter(ch,i,(scrollY+main.offsetTop-f.offsetTop)/f.offsetHeight)}
$('#menu').onclick=()=>panel.classList.toggle('open')
main.onclick=()=>panel.classList.remove('open')
addEventListener('pageshow',e=>{if(e.persisted)refreshBook()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBook()})
addEventListener('online',()=>{refreshBook();queue.push(...Array.from(main.children).filter(f=>f.near));pump()})
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')
// Embed the selected JPEGs directly. Stream lengths and xref offsets are byte counts.
function documentPDF(rows,bytes,scenes){
 const parts=[],offsets=[0];let size=0
 function put(s){parts.push(s);size+=s.length}
 function obj(id,data){offsets[id]=size;put(id+' 0 obj\n'+data+'\nendobj\n')}
 put('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,'<< /Type /Pages /Count '+rows.length+' /Kids ['+rows.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 rows.forEach(([h],i)=>{
 const scale=scenes?.[i]?.scale||1
 const n=3+3*i,cmd='q 800 0 0 '+h+' 0 0 cm /I Do Q'
 obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 800 '+h+'] /Resources << /XObject << /I '+(n+2)+' 0 R >> >> /Contents '+(n+1)+' 0 R >>')
 obj(n+1,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream')
 offsets[n+2]=size
 put((n+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+(800*scale)+' /Height '+(h*scale)+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes[i].length+' >>\nstream\n')
 put(bytes[i]);put('\nendstream\nendobj\n')
 })
 let x=size
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(let n of offsets.slice(1))put(String(n).padStart(10,'0')+' 00000 n \n')
 put('trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+x+'\n%%EOF')
 return new Blob(parts,{type:'application/pdf'})
}
refreshBook()
let busy=false
pdf.onclick=async()=>{
 if(busy){serial++;return}
 busy=true
 let retry=false
 const scenes=window.readerScenes?.[ch]
 const run=++serial,rows=book[ch],locale=l,name='School-'+String(ch+1).padStart(2,'0')+'-'+codes[l]+'.pdf',data=[]
 pdf.textContent='× PDF'
 try{
 for(let i=0;i<rows.length&&run===serial;){
  $('#status').textContent='PDF · '+(i+1)+' / '+rows.length
  try{
   const r=await fetch(path(rows[i][locale+1],retry),{signal:AbortSignal.timeout(65000)})
   if(!r.ok)throw Error()
   let a=new Uint8Array(await r.arrayBuffer())
   if(a[0]!==255||a[1]!==216||a.at(-1)!==217)throw Error()
   data.push(a);i++;retry=false
  }catch{retry=true;await refreshBook();$('#status').textContent=t.at(-2);await new Promise(r=>setTimeout(r,2500))}
 }
 if(run!==serial)return
 const a=document.createElement('a');a.href=URL.createObjectURL(documentPDF(rows,data,scenes));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }finally{busy=false;pdf.textContent='↓ PDF';$('#status').textContent=''}
}
