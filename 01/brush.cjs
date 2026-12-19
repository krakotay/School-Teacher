const {Path2D}=require('@napi-rs/canvas')
module.exports=(g,n)=>{
 if(n!==46 && n!==52)return
 g.save()
 g.lineJoin='round';g.lineCap='round'
 function pen(d,fill,w=2.4,col='#261b1a'){
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}
 }
 if(n===46){
  // The index fingers catch the reflected green light from the ball of qi.
  for(const right of [false,true]){
   g.save()
   g.translate(right?435:16,743)
   if(right)g.scale(-1,1)
   const light=g.createLinearGradient(76,49,76,107)
   light.addColorStop(0,'#ecffd0');light.addColorStop(.6,'#ffdfc4')
   pen('M69 95 L92 62 C99 52 111 58 108 68 L98 79 L81 92',light)
   pen('M68 96 Q103 70 115 70 L97 86 L70 103Z','#ffe0c4',0)
   pen('M68 106 Q94 81 114 71 Q122 68 126 76',null)
   pen('M96 66 Q96 59 103 60',null,1.3,'#946445')
   g.restore()
  }
 }else{
  g.translate(401,633)
  pen('M54 44 Q55 18 84 22 L94 58 L78 84Z','#fff',0)
  pen('M71 113 L57 44 C54 28 67 25 72 40 L85 107','#ffdbbd')
  pen('M88 104 L74 49 C71 34 82 32 87 46 L101 69 L110 106','#ffd5b6')
  pen('M88 107 L78 60 L91 56 L102 72 L110 105Z','#ffd5b6',0)
  pen('M71 113 L88 106 Q101 101 105 111',null,1.55)
 }
 g.restore()
}
