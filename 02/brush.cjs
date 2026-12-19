// Corrections use final page coordinates, before lettering is exported.
const {Path2D}=require('@napi-rs/canvas')
module.exports=(g,n)=>{
 const skin='#ffdbbb', shade='#efb18a', ink='#241718'
 function pen(d,fill=skin,w=2.5,col=ink){
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}
 }
 const line=(d,w=1.5,c='#a95e43')=>pen(d,null,w,c)
 g.save()
 g.lineJoin='round';g.lineCap='round'
 if(n===25){
  g.translate(580,349)
  const wall=g.createLinearGradient(0,19,0,148)
  wall.addColorStop(0,'#ffe7cd');wall.addColorStop(1,'#ebcaad')
  pen('M98 33 L169 19 V147 L107 147 L82 96 Z',wall,0)
  pen('M71 101 Q87 93 105 39 C111 23 123 28 117 46 L105 84 L143 46 C155 34 161 44 151 57 L120 96 L154 80 C169 74 173 86 160 93 L130 110 L157 118 C172 124 166 136 154 132 L128 133 L111 144','#ffdbc1',2.8)
  line('M93 99 Q113 110 119 130 M98 111 Q102 118 97 129',2)
 }
 if(n===27){
  // The two far fingertips peek out underneath the index and middle finger.
  g.translate(79,614)
  pen('M61 146 Q112 153 149 154 Q157 161 143 163 L95 155 Q75 154 61 146','#f7bd98',2)
  pen('M84 148 L164 155 Q169 163 155 163 L122 159 Q106 156 84 148','#ffcfaa',2)
  line('M54 102 Q77 108 80 129 M67 115 Q85 118 96 123',1.5,'#dc9977')
 }
 if(n===36){
  g.translate(374,684)
  // Restore the yellow fabric between the curled fingers.
  const cloth=g.createLinearGradient(0,32,63,90)
  cloth.addColorStop(0,'#cb8a32');cloth.addColorStop(1,'#e8ae56')
  g.save()
  g.filter='blur(3px)'
  pen('M18 82 L43 23 L68 21 L89 44 L90 89 L72 110 L42 112 L43 88Z',cloth,0)
  g.restore()
  pen('M20 72 L48 29 L72 32 L86 52 L76 104 L47 110 L48 84 L20 83Z',cloth,0)
  pen('M11 109 Q33 94 43 81 Q31 100 11 109','#bd792c',0)
  pen('M101 89 Q94 58 83 39 Q80 33 70 30 L54 24 Q48 23 41 29 L27 40 C20 47 27 54 34 50 L51 40 L61 45 L47 46 L34 58 C27 65 33 73 40 69 L54 60 L63 64 Q53 63 48 69 L38 82 C33 90 40 96 46 91 L56 81 L63 82 L54 96 C50 105 58 110 64 103 L72 94 Q73 105 82 109','#ffd5ac',2.35)
  pen('M98 87 Q93 76 81 65 L75 44 L56 31 L80 36Z','#f5b782',0)
  line('M82 109 L86 121',2.2,ink)
  line('M61 45 L78 53 M63 64 L76 70 M63 82 L74 86 M73 93 L78 90',1.7,'#883e25')
  line('M29 45 Q32 40 36 43 M36 64 L40 61 M41 86 L44 82',1.2,'#d18c62')
 }
 if(n===38){
  // Left arm, palm facing the reader. The thumb is on the left of the page.
  g.translate(16,370)
  const wall=g.createLinearGradient(14,25,66,95)
  wall.addColorStop(0,'#dccbc0');wall.addColorStop(1,'#f3e7db')
  g.save()
  g.filter='blur(2px)'
  pen('M5 33 Q23 24 40 22 L54 26 L75 47 L67 78 L53 95 L19 94 L6 79Z',wall,0)
  pen('M13 0 L17 0 L17 103 L13 108Z','#b59b87',0)
  line('M15 0 L15 99',1.1,'#876d60')
  g.restore()
  pen('M24 146 Q21 122 21 101 L22 91 Q13 85 11 74 L7 64 C4 57 9 54 14 59 Q19 64 22 70 L20 39 C19 31 27 29 29 38 L32 58 L32 31 C32 24 41 23 41 31 L42 57 L45 35 C46 28 54 30 53 37 L51 61 L56 48 C59 42 65 45 63 52 L59 72 Q57 85 49 91 L54 100','#ffd2b0',2.35)
  pen('M23 93 Q37 99 48 91 L52 100 L26 141 Q25 111 23 93Z','#f1ac84',0)
  pen('M25 97 Q35 98 43 96 L48 105 L26 139Z','#ffcca5',0)
  line('M22 69 Q32 72 34 84 M31 67 Q41 62 50 66 M46 83 Q51 81 53 76 M23 93 L29 94',1.25,'#b56a4e')
  line('M24 146 L54 101',2.1,ink)
 }
 if(n===41){
  g.translate(24,505)
  // Inner lining, then the near forearm and foreshortened open palm.
  pen('M6 55 Q38 26 76 77 L101 208 L91 255 L72 271 L23 267 L6 212Z','#f8e7d2',0)
  pen('M8 51 Q44 28 72 74',null,2.6)
  pen('M80 170 Q117 207 86 269 L72 268Z','#1d3437',0)
  pen('M16 91 Q42 65 67 105 Q111 167 82 280 L24 292 L17 208Z','#203c40',2.8)
  pen('M24 105 Q51 83 67 141 L51 256 L27 276Z','#142629',0)
  pen('M26 95 Q44 88 54 107 L63 127 Q75 141 76 165 L96 197 C101 206 93 211 87 205 L70 186 L83 219 C86 229 76 232 71 223 L56 193 L65 230 C67 240 55 242 52 232 L41 197 L44 224 C45 235 34 235 31 225 L23 185 Q14 167 16 144 L19 131 L9 97 C5 83 15 81 21 91 L34 115','#ffdbbd',2.5)
  pen('M21 151 Q20 165 30 184 L35 221 L31 202 L25 185 Q18 171 21 151 M44 176 Q53 184 69 181 L73 189 L58 184Z','#f4b68e',0)
  line('M34 115 Q50 125 48 148 M29 144 Q37 162 61 168 M37 168 L47 174 M62 142 L66 157',1.6)
 }
 g.restore()
}
