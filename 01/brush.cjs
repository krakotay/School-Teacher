// Координаты локальных фрагментов в готовой странице шириной 800.
const {Path2D}=require('@napi-rs/canvas')
module.exports=(g,n)=>{
 function at(x,y){g.restore();g.save();g.translate(x*2-110,y*2-87)}
 function pen(d,fill='#ffddc2',w=2.7,col='#1e1412'){
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}
 }
 g.save()
 if(n===11){
  at(139,360)
  pen('M114 130 Q143 114 167 98 Q179 89 184 79 Q151 110 114 130','#ffd3ad',2,'#342118')
 }
 if(n===37){
  at(313,406)
  pen('M46 118 Q77 107 104 92 L137 69 Q124 84 109 94 L65 113','#f4b994',0)
  pen('M48 118 Q84 107 104 94 L142 66',null,1.6,'#74412d')
 }
 if(n===46){
  at(69,426)
  pen('M59 63 L81 36 Q90 29 96 38 L104 57 L78 82','#ffdfc5')
  pen('M57 78 L92 50 C109 39 120 53 106 65 L78 87','#ffdec3')
  pen('M72 85 L97 54 L109 50 L103 64 L84 86','#ffdec3',0)
  pen('M48 90 L65 74 L83 78 L71 97 L57 97','#ffdfc5',0)
  pen('M65 89 Q79 74 97 58',null,1.7,'#bc7854')
  pen('M61 85 L88 65 L76 88 L71 96','#ffdfc5',0)
  at(166,425)
  pen('M151 70 L128 39 C116 24 105 37 115 49 L140 82','#ffe0c7')
  pen('M135 83 L109 55 C95 39 80 53 92 64 L115 86','#ffe0c7')
  pen('M124 86 L144 74 L151 89 L132 100','#ffdfc6',0)
  pen('M116 59 L130 71 L142 86 L127 87 L101 60 L100 52','#ffdfc6',0)
  pen('M108 60 L130 82',null,1.6,'#bd7857')
 }
 if(n===43){
  at(182,264)
  pen('M88 122 L109 126 L111 144 L90 148','#ffdec6',0)
  pen('M73 120 Q99 129 123 122 M100 134 L121 129 M96 144 L121 137',null,1.8,'#653c2a')
 }
 if(n===52){
  at(254,335)
  pen('M60 65 L86 70 L91 104 L79 108 L66 103','#fff',0)
  pen('M87 134 L75 91 C72 76 83 75 89 88 Q104 115 111 146','#ffdac1',2.6)
  pen('M77 126 L69 94 C65 79 55 87 61 101 L73 134','#ffdbc2',2.4)
  pen('M72 96 L74 97 L83 128 L81 130','#fff',0)
  pen('M75 92 L84 125',null,2,'#40251f')
  pen('M70 119 L79 128 L83 146 L76 147','#ffdbc2',0)
 }
 g.restore()
}
