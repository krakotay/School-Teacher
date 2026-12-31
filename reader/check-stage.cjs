const assert = require('node:assert/strict')
const {project} = require('./stage.cjs')
const {camera,cast} = require('../07/src/stages.json')[8]
const point = a => project(camera,a,800,800)
const [mentor,sword,teacher,rebel] = cast.map(a => point({...a,z:400}))
assert.equal(teacher.size,mentor.size)
assert.equal(teacher.feet,rebel.feet)
assert.ok(Math.abs(sword.size / teacher.size - 190/180)<1e-10)
assert.ok(Math.abs(rebel.size / teacher.size - 160/180)<1e-10)
const far = point({...cast[2],z:800})
assert.equal(far.size,teacher.size/2)
assert.equal(far.center-400,(teacher.center-400)/2)
assert.equal(far.feet-800*camera.horizon,(teacher.feet-800*camera.horizon)/2)
assert.throws(()=>point({...cast[0],z:0}))
assert.throws(()=>point({...cast[0],name:'?'}))
console.log('Cast heights and projection passed')

const reception = require('../08/src/reception.json')
const {width,height} = require('../08/src/layout.json').frames[4]
const seated = reception.cast.filter(a=>a.croppedFeet)
assert.equal(seated.length,2)
for(const a of seated){
 const p = project(reception.camera,a,width,height)
 assert.ok(p.top+p.scale*a.crop[3]>=height,'Visible cut at the knees of '+a.name)
 assert.throws(()=>project(reception.camera,{...a,croppedFeet:false},width,height))
}

// A memory is one painting, not the whole strip. Test the same transform
// used for HD chapters, including the first and last device pixels.
const {createCanvas}=require('@napi-rs/canvas')
const memory=require('./memory.cjs')
const g=createCanvas(32,24).getContext('2d')
g.scale(2,2)
g.fillStyle='#0066ff'
g.fillRect(0,0,16,12)
memory(g,4,2,14,8)
g.fillStyle='red'
g.fillRect(14,10,2,2)
const pixels=g.getImageData(0,0,32,24).data
for(let y=0;y<24;y++)for(let x=0;x<32;x++){
 const i=(y*32+x)*4
 const [r,g,b]=pixels.slice(i,i+3)
 if(x>=4&&x<18&&y>=2&&y<10)assert.ok(r>g&&g>b)
 else if(x>=28&&y>=20)assert.deepEqual([r,g,b],[255,0,0])
 else assert.deepEqual([r,g,b],[0,102,255])
}
console.log('Flashback bounds and restored scale passed')

// Every painting must be backed by its own source file or editable scene.
async function checkPaintings(ch){
 const sharp=require('sharp')
 const path=require('node:path')
 const dir=path.join(__dirname,'..',String(ch).padStart(2,'0'))
 const {frames}=require(dir+'/src/layout.json')
 const paths=new Set()
 for(const frame of frames.flat()){
  for(const p of frame.pair||[frame]){
   if(p.image)paths.add(dir+'/art/frames/'+p.image+'.webp')
   else{
    const scene=require(dir+'/src/'+(p.stage||p)+'.json')
    for(const layer of [scene.background,...scene.cast||[],...scene.foreground||[]])
     paths.add(path.join(__dirname,'..',layer.file||scene.sheet))
   }
  }
 }
 for(const file of paths){
  const {width,height}=await sharp(file).metadata()
  assert.ok(Math.max(width,height)>=1024,'Small source '+file)
 }
 console.log(ch,frames.length,'panels,',paths.size,'high-resolution sources')
}
Promise.all(require('./chapters.cjs').episodes.filter(c=>c!==9).map(checkPaintings)).catch(e=>{console.error(e);process.exitCode=1})
