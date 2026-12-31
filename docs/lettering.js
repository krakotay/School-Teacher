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
  // An evicted canvas must not restart text that was already on screen.
  if (!read) f.shown=view.items.map(g=>g.start!=null)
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
  if (clicks===4) {
   // Four hyphenated clacks, or four two-character Chinese words.
   const pitch=w/(lang===2?8.5:4)
   return [1,2,3].map(n=>{
    const x=n*pitch*(lang===2?2:1)
    return gaps.reduce((cut,g)=>Math.abs(g.cut-x)<Math.abs(cut-x)?g.cut:cut,w)
   }).concat(w)
  }
  if (clicks===1) return [w]
  cuts.push(w)
  return cuts
 }

 function prepare(f, printed, scene, lang) {
  if (!enabled || f.letters || f.read || !scene?.reveal) return
  const {paper,groups} = scene.reveal
  const canvas = document.createElement('canvas')
  canvas.className = 'lettering'
  canvas.width = printed.naturalWidth
  canvas.height = printed.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const items = groups.filter(g=>g.rows[lang].length).map((g,i)=>({
   ...g, rows:g.rows[lang], start:f.shown?.[i]?0:null, factor:f.shown?.[i]?0:1, done:false
  }))
  const view = {items,canvas,ctx,printed}
  canvas.setAttribute('aria-hidden','true')
  active.add(f)
  f.letters = view
  f.classList.add('revealing')
  f.append(canvas)
  view.timeout = setTimeout(()=>finish(f), 2500)
  view.ready = load(paper).then(blank=>{
   if (f.letters !== view) return
   if (!f.isConnected || blank.height!==canvas.height) return finish(f)
   clearTimeout(view.timeout)
   view.blank = blank
   ctx.drawImage(printed,0,0)
   ctx.globalCompositeOperation = 'difference'
   ctx.drawImage(blank,0,0)
   ctx.globalCompositeOperation = 'source-over'
   for (const item of items) {
    const clack=['8.27','10.73'].includes(f.key) && item===items[0]
    // Keep the dots of Ё attached to the four words below them.
    if (clack && item.rows.length===2 && item.rows[0][3]-item.rows[0][1]<12*(f.scene.scale||1)) {
     const [dots,row]=item.rows
     item.rows=[[row[0],dots[1],row[2],row[3]]]
    }
    if (clack || f.key==='8.39' && item===items[0]) item.kind='story'
    const clicks=clack?(f.key==='8.27'?4:3):['4.10','7.49'].includes(f.key)?3:f.key==='4.69'?1:0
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
  if (!v?.blank) return
  cancelAnimationFrame(v.frame)
  const {ctx,items,blank,printed}=v
  const now=performance.now()
  ctx.drawImage(blank,0,0)
  let moving=false
  for (const item of items) {
   if (item.start==null) continue
   // A smaller factor compresses both the wait and the typing. Keeping
   // the original time origin also catches up an animation already running.
   const elapsed=item.factor ? (now-item.start)/item.factor-item.delay : Infinity
   if (!item.done) moving=true
   if (elapsed<0) continue
   let progress=item.factor===0?1:Math.min(1,elapsed/item.duration)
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
  item.start=performance.now()
  item.delay=delay
  item.duration=duration
  paint(f)
 }

 function speech(panel,line,delay=0) {
  const f=panel.figure
  const group=f.letters?.items.find(g=>g.voice===panel.scene.lines.indexOf(line))
  if (!group || group.start!=null) return
  // A thought lingers. Battle calls are read as one burst before the strike.
  const key=f.key
  const call=['5.36','5.54','5.12','4.56'].includes(key)
  group.counting=['2.50','7.53'].includes(key) && group.voice===0
  const duration=group.counting?line.duration*920:call?220:Math.min(line.tone==='soft'?2350:1950,line.duration*760)
  start(f,group,delay,duration)
 }

 // Measure each inscription in the usable reading area, not the entire
 // panel. Only speed up: reversing the scroll cannot rewind printed letters.
 function position(panel,area,visible) {
  const f=panel.figure
  const view=f.letters
  if (!view || document.hidden) return
  const {box,top,bottom}=area(f)
  if (bottom<=top || !box.width) return
  let changed=false
  for (const g of view.items) {
   if (g.done || !g.factor) continue
   const first=g.rows[0][1], last=g.rows.at(-1)[3]
   const y=box.top+first*box.width/view.canvas.width
   const fraction=(y+(last-first)*box.width/(2*view.canvas.width)-top)/(bottom-top)
   // Full text in the top tenth; original tempo below 56%.
   const factor=y<=top?0:Math.max(0,(fraction-.10)/.46)
   g.factor=Math.min(factor,g.factor)
   if (!factor) {
    g.start=0
    changed=true
    continue
   }
   // A high reply may be read while the preceding voice is still playing.
   const early=g.factor<.5 || (g.factor<1 && !panel.ready && g.voice===0)
   if (early && g.start==null && g.voice>=0) {
    const line=panel.scene.lines[g.voice]
    if (visible(f,line)) speech(panel,line,panel.ready?120:250)
   }
  }
  if (changed) {
   if (view.items.every(g=>g.done || g.factor===0)) return finish(f)
   paint(f)
  }
  if (!panel.ready && !panel.scene.action) captions(panel,visible)
 }

 function captions(panel,visible) {
  const f=panel.figure
  const items=f.letters?.items
  if (!items) return
  const key=f.key
  f.letters.endCheck=()=>captions(panel,visible)
  let order=0
  for (const g of items) {
   if (g.start!=null) continue
   const first=g.rows[0],last=g.rows.at(-1)
   const scale=panel.scene.scale||1
   const pos={cx:(first[0]+first[2])/(2*scale),y:(first[1]+last[3])/(2*scale),height:(last[3]-first[1])/scale}
   if (!panel.ready && g.factor===1) continue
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
   if (key==='8.27') delay=order===1?25:630
   if (key==='8.39' && order>1) delay=1650
   if (key==='9.32') delay=90+(order-1)*245
   if (key==='9.15') delay=25
   if (g.kind==='end') {
    if (panel.speaking || items.some(other=>other!==g && other.y<g.y && !other.done && visible(f,{y:other.y,height:20}))) continue
    delay=420
   }
   let duration=g.kind==='story'?950:g.kind==='impact'?100:240
   if (key==='2.58') duration=1600
   if (key==='8.27' && g.kind==='story') duration=580
   if (key==='8.39' && g.kind==='story') duration=1550
   start(f,g,delay+(panel.ready?0:130),duration)
  }
 }

 document.querySelector('main').addEventListener('click',e=>{
  const f=e.target.closest('figure')
  if (f?.letters) finish(f)
 })
 window.lettering={prepare,finish,speech,captions,position,update,
  get enabled(){return enabled},
  clear(){for(const f of active)finish(f)}
 }
})()
