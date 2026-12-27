(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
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
    buffers.delete(name)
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
   context.onstatechange = sync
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
 }

 async function playScene() {
  if (muted || !running() || !current?.ready || current.played) return
  const panel = current
  const {figure, scene} = panel
  panel.played = true
  const voices = scene.lines.filter(line => line.voice)
  const [effects, ...clips] = await Promise.all([
   scene.action && buffer('effects'),
   ...voices.map(line => buffer('voices/' + line.voice))
  ])
  // A slow download must never start dialogue from a panel we've scrolled past.
  if (current !== panel || muted || !running()) return
  if (scene.action) {
   const [type] = scene.action
   if (type === 'steel') play(effects, 1.05, 1.35, .38)
   else if (type === 'hit') {
    play(effects, 2.5, .9, .18, 0, 1.55)
    play(effects, figure.n % 2 ? .05 : .55, .45, .6, .08, .78)
   } else play(effects, 2.5, .9, .38, 0, type === 'wind' ? 1.1 : .53)
  }
  voices.forEach(({offset, duration, tone, delay}, i) => {
   play(clips[i], offset, duration, tone === 'soft' ? .38 : .65, delay)
  })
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
 function animate({figure, scene, chapter}) {
  const img = figure.querySelector('img')
  const height = img.naturalHeight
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
   else img.animate([{transform:'scale(1.035)'}, {transform:'scale(1)'}], {duration:4500, easing:'ease-out'})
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
   const strike = type === 'hit' || type === 'steel'
   if (strike) img.animate([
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
   img.animate([{opacity:.82}, {opacity:1}], 310)
  }
  scene.lines.forEach(line => {
   if (!line.x || !line.duration) return
   const pulses = Math.ceil(line.duration * 3)
   const accent = mark('accent ' + line.tone, line.x, line.y)
   accent.style.translate = line.side < 0 ? '-100% -50%' : '0 -50%'
   accent.style.transform = 'scaleX(' + line.side + ')'
   accent.animate([{opacity:0,scale:.5},{opacity:1,scale:1},{opacity:0,scale:.8}],
    {duration:line.duration * 1000 / pulses, iterations:pulses, delay:line.delay * 1000})
  })
 }

 function focus(figure, chapter, language) {
  if (locale !== language) { locale = language; updateButton() }
  if (current?.figure !== figure) {
   clearTimeout(timer)
   stopCues()
   current?.figure.querySelector('.effects')?.remove()
   current = {figure, chapter, scene:window.readerScenes?.[chapter]?.[figure.n - 1] || {lines:[]}}
  }
  if (!figure.done || current.pending || document.hidden) return
  current.pending = true
  timer = setTimeout(() => {
   if (document.hidden || !figure.isConnected) return
   current.ready = true
   if (!reduced.matches) animate(current)
   playScene()
  }, 130)
 }

 button.onclick = () => {
  muted = !muted && running()
  localStorage.schoolMuted = muted ? '1' : '0'
  if (muted) stopCues()
  else if (current) current = {...current, played:false}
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
  if (document.hidden) stopCues()
  enable()
  if (!document.hidden && current && !current.ready) {
   current.pending = false
   clearTimeout(timer)
   focus(current.figure, current.chapter, locale)
  }
 })
 addEventListener('online', enable)
 window.focusPanel = focus
 enable()
})()
