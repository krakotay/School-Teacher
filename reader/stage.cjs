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
 // Seated portraits may end at the knees. The virtual sole still rests on the floor.
 const inside = top <= crown && crown < top+h && crown < sole &&
  (sole <= top+h || actor.croppedFeet === true) && left <= pivot && pivot <= left+w
 if (![eye, focal, z, pose, w, h].every(n => Number.isFinite(n) && n > 0) ||
     ![x, horizon, left, top, sole, crown, pivot].every(Number.isFinite) ||
     !inside)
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
 const {background, camera, cast=[], foreground=[]} = scene
 const [left,top,w,h] = background.crop
 const plate = sharp(background.file).extract({left,top,width:w,height:h})
  .resize(width,height)
 if (background.blur) plate.blur(background.blur * width/800)
 await add('Фон', await plate.png().toBuffer())
 const figures = cast.map(a => project(camera,a,width,height))
  .sort((a,b) => b.actor.z - a.actor.z)
 const canvas = createCanvas(width,height)
 const g = canvas.getContext('2d')
 const images = new Map()
 function shadow(center,feet,rx,ry) {
  g.save()
  g.translate(center,feet)
  g.scale(rx/39,ry/39)
  const shade = g.createRadialGradient(0,0,0,0,0,39)
  shade.addColorStop(0,'rgba(37,25,54,.46)')
  shade.addColorStop(1,'rgba(37,25,54,0)')
  g.fillStyle = shade
  g.fillRect(-39,-39,78,78)
  g.restore()
 }
 for (const {center,feet,px} of figures) shadow(center,feet,39*px,39*.18*px)
 for (const prop of foreground) {
  if (!prop.shadow) continue
  const [x,y,rx,ry] = prop.shadow
  shadow(width*x,height*y,width*rx,height*ry)
 }
 if (foreground.some(p=>p.shadow) || figures.some(p => p.feet < height + 8*p.px))
  await add('Тени',canvas.toBuffer('image/png'))
 for (const {actor,scale,left,top} of figures) {
  const file = actor.file || scene.sheet
  if (!images.has(file)) images.set(file,await loadImage(file))
  const sprite = images.get(file)
  const [x,y,w,h] = actor.crop
  if (x<0 || y<0 || x+w>sprite.width || y+h>sprite.height)
   throw Error('Crop outside sprite sheet for '+actor.name)
  g.clearRect(0,0,width,height)
  g.save()
  if (actor.mirror) {
   g.translate(2*left+w*scale,0)
   g.scale(-1,1)
  }
  g.drawImage(sprite,x,y,w,h,left,top,w*scale,h*scale)
  g.restore()
  await add(actor.name,canvas.toBuffer('image/png'))
 }
 // Close-ups and props use top-centre anchors in frame fractions.
 // A local paint-over blends only at its seam, leaving the original faces intact.
 for (const prop of foreground) {
  const image = await loadImage(prop.file)
  const w = width * prop.width
  g.clearRect(0,0,width,height)
  const y = height * prop.y
  // Hide the lower robes behind the far edge of a table on the background.
  g.save()
  if (prop.clipBottom != null) {
   g.beginPath()
   g.rect(0,0,width,height*prop.clipBottom)
   g.clip()
  }
  g.drawImage(image,width * prop.x - w/2,y,w,prop.height ? height*prop.height : w*image.height/image.width)
  g.restore()
  if (prop.fade) {
   g.save()
   const mask = g.createLinearGradient(0,y,0,y+height*prop.fade)
   mask.addColorStop(0,'rgba(0,0,0,0)')
   mask.addColorStop(1,'black')
   g.globalCompositeOperation='destination-in'
   g.fillStyle=mask
   g.fillRect(0,0,width,height)
   g.restore()
  }
  await add(prop.name,canvas.toBuffer('image/png'))
 }
}

module.exports = {project,render}
