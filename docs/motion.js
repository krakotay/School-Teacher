(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 const button = document.querySelector('#sound')
 const labels = [
  ['Включить звук', 'Выключить звук'],
  ['Enable sound', 'Mute sound'],
  ['开启声音', '静音']
 ]
 let muted = localStorage.schoolMuted === '1'
 let context, samples, air, background, loading, current, timer, locale = 0
 const playing = new Set()
 const audible = () => !muted && !document.hidden && context?.state === 'running'

 function updateButton() {
  button.dataset.state = muted ? 'muted' : audible() ? 'on' : 'waiting'
  button.title = labels[locale][Number(audible())]
  button.setAttribute('aria-label', button.title)
 }

 async function buffer(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error(url)
  return context.decodeAudioData(await response.arrayBuffer())
 }

 function startAir() {
  if (background || !air || !audible()) return
  background = context.createBufferSource()
  background.buffer = air
  background.loop = true
  const gain = context.createGain()
  gain.gain.value = 0
  gain.gain.linearRampToValueAtTime(.026, context.currentTime + 1.2)
  background.connect(gain).connect(context.destination)
  background.start()
 }

 function stopCues() {
  for (const node of playing) node.stop()
  playing.clear()
 }

 function pause() {
  stopCues()
  background?.stop()
  background = null
  context?.suspend().catch(() => {})
  updateButton()
 }

 function enable() {
  if (muted || document.hidden) return
  if (!context) {
   const Audio = window.AudioContext || window.webkitAudioContext
   if (!Audio) { button.hidden = true; return }
   try { context = new Audio() } catch { return }
   context.onstatechange = () => {
    updateButton()
    startAir()
    playScene()
   }
  }
  // Call resume synchronously inside the gesture on browsers that require it.
  if (!audible()) context.resume().catch(() => {})
  if (!loading && (!samples || !air)) {
   loading = Promise.allSettled([
    samples || buffer('cues.mp3').then(data => { samples = data; playScene() }),
    air || buffer('air.mp3').then(data => { air = data; startAir() })
   ]).then(() => { loading = null })
  }
  startAir()
  playScene()
  updateButton()
 }

 // Short clips share one file. Offsets and durations are in source seconds.
 function play(offset, length, rate, volume, delay = 0) {
  const source = context.createBufferSource(), gain = context.createGain()
  source.buffer = samples
  source.playbackRate.value = rate
  gain.gain.value = volume
  source.connect(gain).connect(context.destination)
  playing.add(source)
  source.onended = () => playing.delete(source)
  source.start(context.currentTime + delay, offset, length)
 }

 function playScene() {
  if (!audible() || !samples || !current?.ready || current.played) return
  current.played = true
  const {figure, scene} = current
  if (figure.n === 1) play(5, 3, 1, .32)
  if (scene.action) {
   const [type] = scene.action
   if (type === 'steel') play(3.5, 1.35, 1, .38)
   else if (type === 'hit') {
    play(8, .9, 1.55, .18)
    play(figure.n % 2 ? 2.5 : 3, .45, .78, .6, .08)
   } else play(8, .9, type === 'wind' ? 1.1 : .53, .38)
  }
  dialogue(scene.lines, (line, delay, step) => {
   const {pitch, beats, tone} = line
   for (let i = 0; i < beats; i++) {
    const index = (figure.n + i * 3 + Math.floor(i / 3)) % 8
    const end = i === beats - 1
    const lift = end ? (tone === 'ask' ? 1.32 : .86) : [1, 1.09, .96, 1.03][i % 4]
    play(index * .3, .29, pitch * lift, tone === 'soft' ? .13 : tone === 'loud' ? .36 : .25, delay + i * step)
   }
  })
 }

 function dialogue(lines, render) {
  let delay = .08
  for (const line of lines) {
   const step = .16 / line.pitch
   render(line, delay, step)
   delay += line.beats * step + .36
  }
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
  dialogue(scene.lines, (line, delay, step) => {
   if (!line.x) return
   const accent = mark('accent ' + line.tone, line.x, line.y)
   accent.style.translate = line.side < 0 ? '-100% -50%' : '0 -50%'
   accent.style.transform = 'scaleX(' + line.side + ')'
   accent.animate([{opacity:0,scale:.5},{opacity:1,scale:1},{opacity:0,scale:.8}],
    {duration:step * 2000, iterations:Math.ceil(line.beats / 2), delay:delay * 1000})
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
  muted = audible()
  localStorage.schoolMuted = muted ? '1' : '0'
  if (muted) pause()
  else {
   if (current) current.played = false
   enable()
  }
 }
 for (const event of ['pointerdown', 'touchend', 'keydown']) {
  document.addEventListener(event, e => {
   if (!button.contains(e.target) && !audible()) enable()
  }, {passive:true})
 }
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
  else {
   enable()
   if (current && !current.ready) {
    current.pending = false
    clearTimeout(timer)
    focus(current.figure, current.chapter, locale)
   }
  }
 })
 addEventListener('online', () => { if (!samples || !air) enable() })
 window.focusPanel = focus
 updateButton()
 enable()
})()
