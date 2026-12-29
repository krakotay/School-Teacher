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
