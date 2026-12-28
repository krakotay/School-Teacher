// The printed JPEG stays underneath. A temporary canvas reveals its original
// pixels over the unlettered artwork, so the final frame is identical to PDF.
(() => {
 const button = document.querySelector('#motion')
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 const labels = [['Включить анимации','Отключить анимации'],['Enable animations','Disable animations'],['开启动画','关闭动画']]
 let enabled = localStorage.schoolMotion == null ? !reduced.matches : localStorage.schoolMotion === '1'
 let language = 0
 const active = new Set()

 function update(locale) {
  language = locale
  button.setAttribute('aria-pressed', String(enabled))
  button.title = labels[locale][Number(enabled)]
  button.setAttribute('aria-label', button.title)
 }

 function toggle(value) {
  enabled = value
  update(language)
  if (enabled) {
   for (const f of document.querySelectorAll('main figure')) {
    if (f.near && f.done && !f.read && f.n>Number(document.querySelector('article input').value))
     prepare(f,f.querySelector('img'),f.scene,language)
   }
  } else {
   for (const f of active) finish(f,false)
   for (const animation of document.querySelector('main').getAnimations({subtree:true})) animation.cancel()
   document.querySelectorAll('.effects').forEach(el => el.remove())
  }
  window.dispatchEvent(new Event('motionchange'))
 }
 button.onclick = () => {
  localStorage.schoolMotion = enabled ? '0' : '1'
  toggle(!enabled)
 }
 reduced.onchange = () => {
  if (localStorage.schoolMotion == null) toggle(!reduced.matches)
 }
 update(0)

 function finish(f,read=true) {
  if (read) f.read=true
  const view = f.letters
  if (!view) return
  clearTimeout(view.timeout)
  cancelAnimationFrame(view.frame)
  view.canvas.remove()
  active.delete(f)
  f.letters = null
  f.classList.remove('revealing')
 }
 function load(id) {
  const img = new Image()
  img.src = 'p/' + id + '.jpg'
  return img.decode().then(() => img)
 }

 // Calculate steps at gaps between actual glyphs. Joined italic letters and
 // punctuation without an intervening gap stay together.
 function stops(ctx, [x,y,r,b], lang, clicks) {
  const w = r-x, h = b-y
  const pixels = ctx.getImageData(x,y,w,h).data
  const step = Math.max(4, Math.round(h * (lang===2 ? .96 : .54)))
  const cuts = [], gaps = []
  let previous = 0, space = 0
  for (let i=1; i<w; i++) {
   let ink = false
   for (let j=i*4; j<pixels.length; j+=4*w) {
    if (pixels[j]+pixels[j+1]+pixels[j+2]>100) { ink=true; break }
   }
   if (clicks && !ink) space++
   else if (space) {
    gaps.push({size:space,cut:i-Math.ceil(space/2)})
    space=0
   }
   if ((!ink && i-previous>step*.35) || i-previous>step*1.85) {
    cuts.push(i)
    previous=i
   }
  }
  // Each click of the abacus appears as one whole word. In this panel the
  // two widest inter-word spaces divide the three equal repetitions.
  if (clicks===3) {
   const split=gaps.filter(g=>g.cut>w*.2 && g.cut<w*.8).sort((a,b)=>b.size-a.size)
   const left=split.find(g=>g.cut<w/2),right=split.find(g=>g.cut>w/2)
   if (left && right) return [left.cut,right.cut,w]
  }
  if (clicks===1) return [w]
  cuts.push(w)
  return cuts
 }

 function prepare(f, printed, scene, lang) {
  if (!enabled || f.letters || f.read || !scene?.reveal) return
  const {art,paper,groups} = scene.reveal
  const canvas = document.createElement('canvas')
  canvas.className = 'lettering'
  canvas.width = 800
  canvas.height = printed.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const items = groups.filter(g=>g.rows[lang].length).map(g=>({
   ...g, rows:g.rows[lang], start:null, done:false
  }))
  const view = {items,canvas,ctx,printed}
  canvas.setAttribute('aria-hidden','true')
  active.add(f)
  f.letters = view
  f.classList.add('revealing')
  f.append(canvas)
  view.timeout = setTimeout(()=>finish(f), 2500)
  const base = load(art)
  view.ready = Promise.all([base, paper===art ? base : load(paper)]).then(([artwork,blank])=>{
   if (f.letters !== view) return
   if (!f.isConnected || artwork.height!==canvas.height || blank.height!==canvas.height) return finish(f)
   clearTimeout(view.timeout)
   view.artwork = artwork
   view.blank = blank
   ctx.drawImage(printed,0,0)
   ctx.globalCompositeOperation = 'difference'
   ctx.drawImage(blank,0,0)
   ctx.globalCompositeOperation = 'source-over'
   for (const item of items) {
    const clicks=f.key==='4.10'?3:f.key==='4.69'?1:0
    item.cuts = item.rows.map(row=>stops(ctx,row,lang,clicks))
    item.count = item.cuts.reduce((n,row)=>n+row.length,0)
   }
   f.style.backgroundImage='none'
   paint(f)
  }).catch(()=>finish(f))
 }

 function copy(ctx,img,[x,y,r,b],width=r-x){
  if (width>0) ctx.drawImage(img,x,y,width,b-y,x,y,width,b-y)
 }
 function paint(f) {
  const v=f.letters
  if (!v?.artwork) return
  cancelAnimationFrame(v.frame)
  const {ctx,items,blank,printed}=v
  const now=performance.now()
  ctx.drawImage(v.artwork,0,0)
  let moving=false
  for (const item of items) {
   if (item.start==null) continue
   const elapsed=now-item.start
   if (!item.done) moving=true
   if (elapsed<0) continue
   if (item.cloud) {
    ctx.globalAlpha=Math.min(1,elapsed/115)
    copy(ctx,blank,item.cloud)
    ctx.globalAlpha=1
   }
   let progress=Math.min(1,Math.max(0,(elapsed-(item.cloud?80:0))/item.duration))
   if (item.counting && progress<1) {
    // Three beats for the three repetitions, with a rest between numbers.
    const beat=progress*3
    progress=(Math.floor(beat)+Math.min(1,(beat%1)*1.6))/3
   }
   const pop=item.kind==='impact'
   const fade=pop || item.kind==='label' || item.kind==='end'
   let steps=Math.ceil(item.count*progress)
   for (const [i,row] of item.rows.entries()) {
    if (fade) {
     ctx.globalAlpha=pop?Math.min(1,progress*3):progress
     copy(ctx,printed,row)
     ctx.globalAlpha=1
    } else {
     const cuts=item.cuts[i]
     if (steps>0) copy(ctx,printed,row,cuts[Math.min(steps,cuts.length)-1])
     steps-=cuts.length
    }
   }
   item.done=progress===1
  }
  if (items.every(g=>g.done)) return finish(f)
  if (moving) v.frame=requestAnimationFrame(()=>paint(f))
  else if (items.some(g=>g.kind==='end' && g.start==null)) v.endCheck?.()
 }

 function start(f,item,delay,duration) {
  if (!item || item.start!=null) return
  item.start=performance.now()+delay
  item.duration=duration
  paint(f)
 }

 function speech(panel,line) {
  const f=panel.figure
  const group=f.letters?.items.find(g=>g.voice===panel.scene.lines.indexOf(line))
  if (!group) return
  // A thought lingers. Battle calls are read as one burst before the strike.
  const key=f.key
  const call=['5.36','5.54','5.12','4.56'].includes(key)
  group.counting=key==='2.50' && group.voice===0
  const duration=group.counting?line.duration*920:call?220:Math.min(line.tone==='soft'?2350:1950,line.duration*760)
  start(f,group,0,duration)
 }

 function captions(panel,visible) {
  const f=panel.figure
  const items=f.letters?.items
  if (!items) return
  const key=f.key
  f.letters.endCheck=()=>captions(panel,visible)
  const box=f.getBoundingClientRect()
  const top=document.querySelector('header').getBoundingClientRect().bottom
  let order=0
  for (const g of items) {
   if (g.start!=null) continue
   const first=g.rows[0],last=g.rows.at(-1)
   const pos={cx:(first[0]+first[2])/2,y:(first[1]+last[3])/2,height:last[3]-first[1]}
   // Jumping into the middle of a panel should not leave a hole above
   // the reader. Complete skipped text silently, without starting a turn.
   if (box.top+first[1]*box.width/800 < top
       && !visible(f,g.voice>=0?panel.scene.lines[g.voice]:pos)) {
    g.start=performance.now()-1000
    g.duration=1
    paint(f)
    continue
   }
   if (g.voice>=0) continue
   if (g.kind==='impact' ? panel.actionAt==null : !visible(f,pos)) continue
   // Impact lettering lands with the hit. Read the technique after the aura,
   // scan the training schedule top to bottom and let the last thought finish.
   let delay=110+order++*110
   if (g.kind==='impact') delay=panel.scene.action[0]==='aura'?260:90
   if (key==='5.35' || key==='5.52') delay+=order===1?260:470
   if (key==='5.72' && g.kind==='story' && g.y>500) delay+=750
   if (key==='2.43') delay+=order*55
   if (key==='2.58') delay+=320
   if (g.kind==='end') {
    if (panel.speaking || items.some(other=>other!==g && other.y<g.y && !other.done && visible(f,{y:other.y,height:20}))) continue
    delay=420
   }
   const duration=key==='2.58'?1600:g.kind==='story'?950:g.kind==='impact'?100:240
   start(f,g,delay,duration)
  }
 }

 document.querySelector('main').addEventListener('click',e=>{
  const f=e.target.closest('figure')
  if (f?.letters) finish(f)
 })
 window.lettering={prepare,finish,speech,captions,update,
  get enabled(){return enabled},
  passed(n){for(const f of active)if(f.n<n)finish(f)},
  clear(){for(const f of active)finish(f)}
 }
})()
