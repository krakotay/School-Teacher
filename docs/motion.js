(() => {
 const motion = window.lettering
 const button = document.querySelector('#sound')
 const musicButton = document.querySelector('#music')
 const labels = [
  ['Включить голоса и эффекты', 'Выключить голоса и эффекты', 'Включить музыку', 'Выключить музыку'],
  ['Enable voices and effects', 'Mute voices and effects', 'Play music', 'Mute music'],
  ['开启人声和音效', '关闭人声和音效', '播放音乐', '关闭音乐']
 ]
 let muted = localStorage.schoolMuted === '1'
 let music = localStorage.schoolMusic === '1'
 let context, soundtrack, current, timer, locale = 0
 const playing = new Set()
 const buffers = new Map()
 const running = () => !document.hidden && context?.state === 'running'

 function updateButton() {
  for (const [control, enabled, index] of [[button, !muted, 0], [musicButton, music, 2]]) {
   control.dataset.state = !enabled ? 'muted' : running() ? 'on' : 'waiting'
   control.title = labels[locale][index + Number(enabled && running())]
   control.setAttribute('aria-label', control.title)
  }
 }

 // Only load the voices in the current panel. A failed request can be retried.
 function buffer(name) {
  if (!buffers.has(name)) {
   const request = fetch(name + '.mp3').then(response => {
    if (!response.ok) throw Error(name)
    return response.arrayBuffer()
   }).then(data => context.decodeAudioData(data)).catch(() => {
    if (buffers.get(name) === request) buffers.delete(name)
    return null
   })
   buffers.set(name, request)
  }
  return buffers.get(name)
 }

 async function playMusic() {
  if (!music || !running() || soundtrack) return
  const data = await buffer('music')
  if (!data || !music || !running() || soundtrack) return
  soundtrack = context.createBufferSource()
  soundtrack.buffer = data
  soundtrack.loop = true
  const gain = context.createGain()
  gain.gain.value = 0
  gain.gain.linearRampToValueAtTime(.15, context.currentTime + .6)
  soundtrack.connect(gain).connect(context.destination)
  soundtrack.start()
 }

 function stopCues() {
  for (const node of playing) node.stop()
  playing.clear()
 }

 // Silent accents may have run while the browser was waiting for a gesture.
 function resumeDialogue() {
  if (!current || muted) return
  if (turn && !turn.source) cancelTurn()
  current.done = new Set(current.spoken)
 }

 function sync() {
  updateButton()
  if (running()) {
   playMusic()
   playScene()
  }
 }

 function enable() {
  if (document.hidden || (muted && !music)) {
   context?.suspend().catch(() => {})
   updateButton()
   return
  }
  if (!context) {
   const Audio = window.AudioContext || window.webkitAudioContext
   if (!Audio) { button.hidden = musicButton.hidden = true; return }
   try { context = new Audio() } catch { return }
   context.onstatechange = () => {
    if (running()) resumeDialogue()
    sync()
   }
  }
  if (!running()) context.resume().catch(() => {})
  sync()
 }

 function play(data, offset, length, volume, delay = 0, rate = 1) {
  if (!data) return
  const source = context.createBufferSource(), gain = context.createGain()
  source.buffer = data
  source.playbackRate.value = rate
  gain.gain.value = volume
  source.connect(gain).connect(context.destination)
  playing.add(source)
  source.onended = () => playing.delete(source)
  source.start(context.currentTime + delay, offset, length)
  return source
 }

 // Text is baked into the artwork. Map its bounds into the unobscured viewport.
 const header = document.querySelector('header')
 const progress = document.querySelector('article')
 const chapters = document.querySelector('aside')
 function readingArea(figure, cx=400) {
  const box = figure.getBoundingClientRect()
  const view = window.visualViewport
  const left = view?.offsetLeft || 0, offset = view?.offsetTop || 0
  const right = left + (view?.width || innerWidth)
  const x = box.left + cx * box.width / 800
  const bar = progress.getBoundingClientRect()
  const top = Math.max(offset, header.getBoundingClientRect().bottom)
  const edge = offset + (view?.height || innerHeight)
  const bottom = x >= bar.left && x <= bar.right ? Math.min(edge, bar.top) : edge
  return {box,top,bottom,inWidth:x>=left && x<=right}
 }
 function visible(figure, line) {
  if (document.hidden || !figure.isConnected || (chapters.matches('.open') && chapters.offsetWidth)) return false
  const {box,top:start,bottom:end,inWidth} = readingArea(figure,line.cx)
  const scale = box.width / 800
  if (!scale || !inWidth) return false
  const y = box.top + line.y * scale
  // For exceptionally large text at high zoom, require the centre to be in view.
  const half = Math.min((line.height || 40) * scale / 2, (end - start) * .45)
  return end > start && y - half >= start && y + half <= end
 }

 function accent(panel, line) {
  if (!motion?.enabled || !line.x || !panel.mark) return
  const el = panel.mark('accent ' + line.tone, line.x, line.y)
  el.style.translate = line.side < 0 ? '-100% -50%' : '0 -50%'
  el.style.transform = 'scaleX(' + line.side + ')'
  const pulses = Math.ceil(line.duration * 3)
  el.animate([{opacity:0,scale:.5},{opacity:1,scale:1},{opacity:0,scale:.8}],
   {duration:line.duration * 1000 / pulses, iterations:pulses})
  return el
 }

 let turn
 function cancelTurn() {
  clearTimeout(turn?.timer)
  turn?.cancel?.()
  turn?.source?.stop()
  turn?.accent?.remove()
  turn = null
 }

 // Only one bubble can be waiting for audio or speaking. Recheck visibility
 // after the dwell time, after decoding and before advancing to another line.
 function dialogue() {
  if (!current?.ready) return
  const panel = current
  if (turn && !visible(panel.figure, turn.line)) cancelTurn()
  panel.speaking = !!turn
  motion?.captions(panel,visible)
  if (turn) return
  const line = panel.scene.lines.find(l => !panel.done.has(l) && visible(panel.figure, l))
  if (!line) return
  const key = panel.figure.key
  const correction = (key === '2.50' || key === '2.51' || key === '7.54') && panel.scene.lines[1] === line
  const audio = !muted && running() ? buffer(`voices/${line.voice}-${panel.chapter + 1}-${panel.lang}`) : null
  const next = {line}
  turn = next
  panel.speaking = true
  // Lettering may shorten the pause as the reader scrolls. Keep the
  // original timing and visibility checks for the actual performance.
  const pause = correction ? 360 : 120
  motion?.speech(panel,line,pause)
  next.timer = setTimeout(async () => {
   if (turn !== next) return
   if (!visible(panel.figure, line)) return dialogue()
   // Text starts on schedule even on slow mobile networks. Scrolling away
   // cancels the wait, but leaves the shared chapter download available.
   const data = audio && await Promise.race([audio, new Promise(resolve => {
    next.timeout = setTimeout(resolve, 12000)
    next.cancel = resolve
   })])
   clearTimeout(next.timeout)
   if (turn !== next) return
   if (!visible(panel.figure, line)) return dialogue()
   panel.done.add(line)
   if (data && !muted && running()) {
    next.source = play(data, line.offset, line.duration, line.tone === 'soft' ? .38 : .65)
    panel.spoken.add(line)
   }
   next.accent = accent(panel, line)
   next.timer = setTimeout(() => {
    if (turn !== next) return
    turn = null
    if (panel.scene.action?.[0] === 'page') playScene()
    else dialogue()
   }, line.duration * 1000)
  }, pause)
 }

 // Each bead has a short wooden attack and a softer, lower resonance.
 function abacus(count) {
  for (let i=0;i<count;i++) {
   const at=context.currentTime+.025+i*.145
   for (const pitch of [930,2210]) {
    const node=context.createOscillator(), gain=context.createGain()
    const hz=pitch*[1,1.12,.96,1.07][i]
    node.frequency.setValueAtTime(hz,at)
    node.frequency.exponentialRampToValueAtTime(hz*.74,at+.028)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(pitch < 1000 ? .15 : .075,at+.001)
    gain.gain.exponentialRampToValueAtTime(.0001,at+.039)
    node.connect(gain).connect(context.destination)
    playing.add(node)
    node.onended=()=>playing.delete(node)
    node.start(at)
    node.stop(at+.04)
   }
  }
 }

 async function playScene() {
  if (!current?.ready || document.hidden) return
  const panel = current
  const {figure, scene} = panel
  // The flash, sound and impact word share one cue at the point of contact.
  // Never replay a hit that was skipped while scrolling past it.
  // In the dining hall the dialogue comes first, well before the page turn.
  const paper = scene.action?.[0] === 'page'
  if (paper && panel.actionAt == null) {
   dialogue()
   if (turn) return
  }
  if (scene.action && panel.actionAt == null) {
   const [,cx,y] = scene.action
   if (!visible(figure,{cx,y,height:12})) {
    const box = figure.getBoundingClientRect()
    if (box.top + y * box.width / 800 < header.getBoundingClientRect().bottom) {
     panel.played = true
     panel.actionAt = performance.now()
     dialogue()
    }
    return
   }
   panel.actionAt = performance.now()
   if (motion?.enabled) animate(panel)
  }
  dialogue()
  if (!scene.action || muted || !running() || panel.played) return
  panel.played = true
  const [type,cx,y,count] = scene.action
  if (type === 'click') return abacus(count)
  const effects = await buffer(paper ? 'paper' : 'effects')
  if (current !== panel || muted || !running() || !effects) return
  if (!visible(figure,{cx,y,height:12})) return
  if (paper) play(effects, 0, effects.duration, .45)
  else if (type === 'steel') play(effects, 1.05, 1.35, .38)
  else if (type === 'hit') {
   play(effects, 2.5, .9, .18, 0, 1.55)
   play(effects, figure.n % 2 ? .05 : .55, .45, .6, .08, .78)
  } else play(effects, 2.5, .9, .38, 0, type === 'wind' ? 1.1 : .53)
 }

 // The first cover has clear sky around the rider. Separate the dark silhouette
 // and white trail by their red channel so the original lettering stays intact.
 function glide(img, overlay) {
  const layer = document.createElement('canvas')
  layer.width = 800
  layer.height = 370
  layer.style.width = '100%'
  const ctx = layer.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const rider = document.createElement('canvas')
  rider.width = 310
  rider.height = 100
  const pixels = ctx.getImageData(200, 210, rider.width, rider.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
   const red = pixels.data[i]
   pixels.data[i + 3] = Math.max(145 - red, red - 181) * 4
  }
  rider.getContext('2d').putImageData(pixels, 0, 0)
  // Fill the old position with the adjacent strip of blue sky.
  ctx.drawImage(img, 514, 210, 8, 100, 200, 210, 310, 100)
  Object.assign(rider.style, {
   position:'absolute', width:'38.75%', left:'25%', top:210 / img.naturalHeight * 100 + '%'
  })
  overlay.append(layer, rider)
  rider.animate([
   {transform:'translate(0,0)'},
   {transform:'translate(24%,-7%)', offset:.45},
   {transform:'translate(75%,-56%) scale(.88)'}
  ], {duration:3600, easing:'ease-in-out', fill:'forwards'})
 }

 // The overlay uses page coordinates. It never participates in scroll layout.
 function animate(panel) {
  const {figure, scene, chapter} = panel
  const img = figure.querySelector('img')
  const surface = figure.letters?.canvas || img
  const height = img.naturalHeight / (scene.scale || 1)
  const overlay = document.createElement('div')
  overlay.className = 'effects'
  overlay.setAttribute('aria-hidden', 'true')
  figure.append(overlay)
  function mark(name, x, y) {
   const el = document.createElement('i')
   el.className = name
   el.style.left = x / 8 + '%'
   el.style.top = y / height * 100 + '%'
   overlay.append(el)
   return el
  }
  if (figure.n === 1) {
   if (chapter === 0) glide(img, overlay)
   else surface.animate([{transform:'scale(1.035)'}, {transform:'scale(1)'}], {duration:4500, easing:'ease-out'})
   for (let i = 0; i < 15; i++) {
    const leaf = mark('leaf', (i * 347) % 790, 65 + (i * 193) % (height * .55))
    leaf.animate([
     {opacity:0, transform:'rotate(-35deg)'}, {opacity:.9, offset:.18},
     {transform:'translate(200%, 220%) rotateY(150deg) rotate(65deg)', offset:.48},
     {opacity:.85, offset:.72}, {opacity:0, transform:'translate(530%, 530%) rotateY(290deg) rotate(160deg)'}
    ], {duration:3100 + i % 4 * 480, delay:i * 145})
   }
  } else if (scene.action) {
   const [type, x, y] = scene.action
   if (type === 'click') {
    surface.animate([{transform:'translateX(0)'},{transform:'translateX(1px)'},{transform:'translateX(0)'}],
     {duration:145,iterations:scene.action[3]})
    return
   }
   if (type === 'page') return
   const strike = type === 'hit' || type === 'steel'
   if (strike) surface.animate([
    {transform:'translate(0)'}, {transform:'translate(-4px,2px)'},
    {transform:'translate(3px,-2px)'}, {transform:'translate(-2px,1px)'}, {transform:'translate(0)'}
   ], {duration:230, delay:130})
   const glow = mark('glow ' + type, x, y)
   glow.animate([{opacity:0,scale:.1},{opacity:.94,scale:1},{opacity:0,scale:1.7}],
    {duration:strike ? 410 : 900, delay:60, easing:'ease-out'})
   for (let i = 0; i < 19; i++) {
    const spark = mark('spark ' + type, x, y)
    const angle = type === 'wind' ? i * 2 - 18 : i * 137
    spark.animate([
     {opacity:0, transform:'rotate('+angle+'deg) scaleX(.1)'},
     {opacity:1, offset:.18},
     {opacity:0, transform:'rotate('+angle+'deg) translateX('+(140+i%5*45)+'%) scaleX(.6)'}
    ], {duration:360 + i % 4 * 90, delay:100 + i % 3 * 30, easing:'ease-out'})
   }
  } else {
   surface.animate([{opacity:.82}, {opacity:1}], 310)
  }
  panel.mark = mark
 }

 function focus(figure, chapter, language) {
  if (locale !== language) { locale = language; motion?.update(language); updateButton() }
  if (current?.figure !== figure || current?.locale !== language) {
   clearTimeout(timer)
   cancelTurn()
   stopCues()
   current?.figure.querySelector('.effects')?.remove()
   const lang = ['ru', 'en', 'zh'][language]
   const scene = window.readerScenes?.[chapter]?.[figure.n - 1] || {lines:[]}
   const lines = scene.lines.map(line => {
    const [offset, duration] = line.clips[language]
    return {...line, offset, duration}
   })
   // Keep decoded audio for just one chapter and language on mobile.
   if (current?.chapter !== chapter || current?.locale !== language) {
    for (const key of buffers.keys()) if (key.startsWith('voices/')) buffers.delete(key)
   }
   current = {figure, chapter, locale:language, lang, done:new Set(), spoken:new Set(), scene:{...scene, lines}}
  }
  motion?.position(current,readingArea,visible)
  if (current.ready) return playScene()
  if (!figure.done || current.pending || document.hidden) return
  current.pending = true
  const panel = current
  timer = setTimeout(async () => {
   if (panel.scene.action && panel.scene.action[0] !== 'click' && !muted && running()) buffer(panel.scene.action[0] === 'page' ? 'paper' : 'effects')
   if (figure.letters && !figure.letters.blank) {
    await Promise.race([figure.letters.ready,new Promise(resolve=>setTimeout(resolve,550))])
    if (figure.letters && !figure.letters.blank) motion.finish(figure)
   }
   if (current !== panel || document.hidden || !figure.isConnected) return
   current.ready = true
   if (motion?.enabled && !current.scene.action) animate(current)
   playScene()
  }, 130)
 }

 button.onclick = () => {
  muted = !muted && running()
  localStorage.schoolMuted = muted ? '1' : '0'
  if (muted) {
   turn?.cancel?.()
   stopCues()
  }
  else if (current) {
   cancelTurn()
   current.played = false
   current.spoken.clear()
   resumeDialogue()
  }
  enable()
 }
 musicButton.onclick = () => {
  music = !(music && running())
  localStorage.schoolMusic = music ? '1' : '0'
  if (!music) {
   soundtrack?.stop()
   soundtrack = null
  }
  enable()
 }
 for (const event of ['pointerdown', 'touchend', 'keydown']) {
  document.addEventListener(event, e => {
   if (!button.contains(e.target) && !musicButton.contains(e.target) && !running()) enable()
  }, {passive:true})
 }
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelTurn(); stopCues() }
  enable()
  if (!document.hidden && current?.ready) playScene()
  if (!document.hidden && current && !current.ready) {
   current.pending = false
   clearTimeout(timer)
   focus(current.figure, current.chapter, locale)
  }
 })
 function viewportChanged() {
  if (current) motion?.position(current,readingArea,visible)
  playScene()
 }
 window.visualViewport?.addEventListener('resize', viewportChanged)
 window.visualViewport?.addEventListener('scroll', viewportChanged)
 new MutationObserver(playScene).observe(chapters, {attributes:true, attributeFilter:['class']})
 addEventListener('online', enable)
 window.addEventListener('motionchange', () => {
  if (motion.enabled && current?.ready && !current.scene.action && !current.figure.querySelector('.effects')) animate(current)
 })
 window.focusPanel = focus
 enable()
})()
