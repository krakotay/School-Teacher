// Local inks in sheet coordinates. The underlying raster stays untouched.
const {Path2D}=require('@napi-rs/canvas')
module.exports=async({n,x,y,w,h,l,t,W,H,r,b,j,layer,add})=>{
 const offsets={16:[1231,1500],20:[1579,568],23:[175,2680],57:[1720,743],61:[460,1450],62:[1510,1460]}
 if(!offsets[n])return
 let g=layer()
 g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
 g.scale(w/(W-l-r),h/(H-t-b));g.translate(offsets[n][0]-l-j%2*W,offsets[n][1]-t-Math.floor(j/2)*H)
 function path(d,fill,stroke,width=4){
  let p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
 }
 const skin='#ffdec1',ink='#160f0d'
 if(n===16){
  path('M147 165 Q200 156 273 117 C284 113 287 123 279 132 Q258 149 225 166 C200 184 175 193 155 196',skin,ink,4.5)
  path('M146 158 L197 149 173 187 145 190 Z',skin)
  path('M208 159 Q251 138 284 115 M218 182 Q241 168 263 146',null,ink,3)
 }
 if(n===20){
  path('M129 178 L208 155 212 223 150 253 Z',skin)
  for(let [x,y,angle] of [[165,85,.15],[193,73,.04],[220,87,.15],[137,112,.2],[249,176,.6]]){
   g.save();g.translate(x,y);g.rotate(angle);path('M-9 9 L-9 -2 Q-8 -14 0 -14 Q9 -14 9 -2 L9 9 Q0 13 -9 9','#ffe8d4','#d18965',1.9);g.restore()
  }
 }
 if(n===23){
  path('M168 159 Q196 179 223 185 C257 192 281 209 277 228 Q276 239 268 241 C256 249 214 245 177 235 Q141 216 107 191',skin,ink,4.6)
  path('M158 148 L202 192 159 200 131 200 128 198 Z',skin)
  path('M201 178 Q278 206 267 240 M177 195 Q213 218 241 226 Q254 231 248 244 M161 213 Q182 230 219 242',null,ink,3.5)
  path('M434 242 Q422 254 417 261 C416 278 435 279 457 259 Q479 231 502 215',skin,ink,5)
  path('M414 267 Q436 244 469 218',null,ink,3.5)
 }
 if(n===57){
  path('M199 103 L221 97 240 108 236 117 219 119 Z M238 149 L287 150 266 173 219 186 207 175 Z','#eec8a3')
  path('M210 191 Q273 172 324 149',null,'#fffefa',10)
  path('M211 188 L249 177 M267 167 L283 161',null,'#fffefa',4)
 }
 if(n===61){
  path('M137 109 Q115 108 103 103 Q91 98 102 92 L136 94 L104 88 Q96 84 103 81 L132 85',skin,ink,3.6)
 }
 if(n===62){
  path('M75 89 Q44 110 34 128 Q18 145 28 148 Q33 150 55 129 L69 116',skin,ink,3.5)
  path('M106 104 L101 133 C100 145 91 143 91 134 L93 123',skin,ink,3.4)
 }
 await add('Ретушь · '+(n===57?'граница круга':'кисти рук'),g.canvas.toBuffer('image/png'))
}
