const {loadImage,Path2D}=require('@napi-rs/canvas')
module.exports=async({n,x,y,w,h,l,t,W,H,r,b,j,layer,add})=>{
 const origins={2:[1257,663],16:[1100,1430],19:[285,497],21:[364,1404],26:[1026,563],46:[1024,1024],68:[1350,320]}
 if(!origins[n])return
 const g=layer()
 g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
 g.scale(w/(W-l-r),h/(H-t-b));g.translate(origins[n][0]-l-j%2*W,origins[n][1]-t-Math.floor(j/2)*H)
 function finger(d,size=3){
  let path=new Path2D(d);g.fillStyle='#ffdfc4';g.fill(path);g.strokeStyle='#170e0f';g.lineWidth=size;g.stroke(path)
 }
 if(n===2)finger('M232 247 Q278 225 317 202 C325 199 322 211 312 217 Q250 261 201 261',4)
 if(n===16){
  g.fillStyle='white';g.fillRect(59,43,151,103)
  finger('M220 112 L182 80 L152 50 C142 38 128 47 136 60 L159 86 L106 49 C95 41 83 51 94 64 L139 101 L83 78 C68 73 63 87 76 94 L130 120 L87 116 C72 115 72 131 86 134 L140 140 L174 144',4.5)
  g.fillStyle='#ffdfc4';g.fillRect(180,112,41,34)
  g.beginPath();g.moveTo(215,108);g.lineTo(221,112);g.lineTo(228,108);g.stroke()
 }
 if(n===68){
  const im=await loadImage('art/12x.png')
  for(let a=76;a<184;a+=36)g.drawImage(im,1536,368,36,171,a,48,36,171)
 }
 if(n===19){
  finger('M61 86 Q75 49 99 37 C115 31 121 46 113 54 L98 64',3.7)
  finger('M60 152 Q88 144 108 158 L122 170 C133 174 138 165 129 155 L109 136 81 135',3.4)
 }
 if(n===21){
  finger('M67 88 L61 60 C61 50 69 48 72 58 L74 68')
  finger('M99 119 Q114 110 127 117 C133 123 128 130 119 128 L92 135')
 }
 if(n===26)finger('M96 107 L99 136 Q109 149 114 132 L115 103')
 if(n===46){
  const im=await loadImage('art/8x.png')
  g.scale(2,2);g.beginPath();g.moveTo(182,101);g.lineTo(224,101);g.lineTo(227,119);g.lineTo(236,130);g.lineTo(230,166);g.lineTo(181,166);g.closePath();g.clip()
  g.drawImage(im,1844,1290,152,126,176,99,76,68)
 }
 await add('Ретушь · '+(n===46||n===68?'дальняя трибуна':'кисть'),g.canvas.toBuffer('image/png'))
}
