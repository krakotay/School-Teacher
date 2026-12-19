const {Path2D}=require('@napi-rs/canvas')
module.exports=(g,n)=>{
 g.save()
 function p(d,fill,weight=2.5,stroke='#211719'){
 const shape=new Path2D(d)
 if(fill){g.fillStyle=fill;g.fill(shape)}
 if(weight){g.lineWidth=weight;g.strokeStyle=stroke;g.stroke(shape)}
 }
 const skin='#ffdbbd',shade='#e3ae90'
 if(n===49){
 // One open palm, with the heel of the hand continuing into the wrist.
 p('M165 568 Q158 516 169 481 Q173 454 194 447 L224 477 L264 482 Q291 474 306 484 Q318 489 310 500 L276 512 Q249 528 209 518 L197 528Z',skin)
 p('M198 515 Q246 519 265 510 L304 500 L270 517 Q251 530 210 519 L168 558Z',shade,0)
 p('M202 467 Q237 483 264 478 L289 476 Q304 475 305 484 L268 497',skin)
 p('M246 490 Q272 490 295 484 Q314 483 314 494 Q313 498 297 502 L250 512',skin)
 p('M244 502 Q272 500 288 495 Q308 493 306 505 L263 519 L232 518',skin)
 p('M237 511 Q252 509 268 506 Q292 502 288 513 L262 524 Q226 524 202 516',skin)
 p('M173 494 Q165 468 175 449 L171 421 Q168 402 182 407 Q194 412 195 432 L198 447 Q222 459 224 482',skin)
 p('M184 466 Q202 477 198 498 M216 489 Q219 496 215 502',null,2,'#bb7f60')
 }
 g.restore()
}
