// A level pinhole camera. World units are centimetres, image units are pixels.
// Anchors in the sprite sheet are absolute, including the crop origin.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const { createCanvas, loadImage } = require('@napi-rs/canvas')

const profiles = fs.readFileSync(path.join(__dirname, '../CHARACTERS.md'), 'utf8')
const heights = new Map(Array.from(profiles.matchAll(/^\| ([^|]+?) \| (\d+) см.*\|$/gm),
 ([,name,cm]) => [name, Number(cm)]))

function project(camera, actor, width, height) {
 const { eye, horizon, focal } = camera
 const { name, x, z, sole, crown, pivot, crop, pose = 1 } = actor
 const cm = heights.get(name)
 if (!cm) throw Error('Unknown height for ' + name)
 const [left, top, w, h] = crop
 if (![eye, focal, z, pose, w, h].every(n => Number.isFinite(n) && n > 0) ||
     ![x, horizon, left, top, sole, crown, pivot].every(Number.isFinite) ||
     !(top <= crown && crown < sole && sole <= top + h && left <= pivot && pivot <= left + w))
  throw Error('Invalid camera, pose or sprite anchors for ' + name)
 const px = width * focal / z
 const feet = height * horizon + eye * px
 const center = width / 2 + x * px
 const size = cm * pose * px
 const scale = size / (sole - crown)
 return {actor, feet, center, size, px, scale,
  left: center - (pivot - left) * scale, top: feet - (sole - top) * scale}
}

async function render(scene, width, height, add) {
 const {background, camera, cast} = scene
 const [left,top,w,h] = background.crop
 const plate = await sharp(background.file).extract({left,top,width:w,height:h})
  .resize(width,height).png().toBuffer()
 await add('Фон', plate)
 const figures = cast.map(a => project(camera,a,width,height))
  .sort((a,b) => b.actor.z - a.actor.z)
 const canvas = createCanvas(width,height)
 const g = canvas.getContext('2d')
 const images = new Map()
 for (const {center,feet,px} of figures) {
  g.save()
  g.translate(center,feet)
  g.scale(px,px * .18)
  const shade = g.createRadialGradient(0,0,0,0,0,39)
  shade.addColorStop(0,'rgba(37,25,54,.46)')
  shade.addColorStop(1,'rgba(37,25,54,0)')
  g.fillStyle = shade
  g.fillRect(-39,-39,78,78)
  g.restore()
 }
 if (figures.some(p => p.feet < height + 8*p.px))
  await add('Тени',canvas.toBuffer('image/png'))
 for (const {actor,scale,left,top} of figures) {
  const file = actor.file || scene.sheet
  if (!images.has(file)) images.set(file,await loadImage(file))
  const sprite = images.get(file)
  const [x,y,w,h] = actor.crop
  if (x<0 || y<0 || x+w>sprite.width || y+h>sprite.height)
   throw Error('Crop outside sprite sheet for '+actor.name)
  g.clearRect(0,0,width,height)
  g.drawImage(sprite,x,y,w,h,left,top,w*scale,h*scale)
  await add(actor.name,canvas.toBuffer('image/png'))
 }
}

module.exports = {project,render}
