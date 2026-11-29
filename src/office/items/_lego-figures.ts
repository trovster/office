import * as THREE from 'three';
import {K,material,canvasTexture,type V} from './storage';

/** Photo/reference-built 21108, 21103, 41611 and 40919 figures. +Z is front;
 * each complete character is editable independently, with its base at Y=0.
 * Printed eyes/uniforms are small code-native print surfaces, never object photos. */
export type GhostbusterName='winston'|'ray'|'egon'|'peter';
export type BrickheadzCharacter='marty'|'doc'|'gizmo'|'stripe';
const abs=(c:string)=>material(c,.31);
const C={black:abs('#101316'),white:abs('#f2f2eb'),tan:abs('#e7cf98'),skin:abs('#f3cf9e'),brown:abs('#68341c'),green:abs('#00553b'),red:abs('#c82524'),blue:abs('#005ca8'),navy:abs('#123447'),gray:abs('#a2aaa9')};
function print(k:K,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,p:V,rotation:V=[0,0,0],pixels=512){
 const map=canvasTexture(pixels,pixels,draw);return k.add(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,transparent:true,alphaTest:.15,roughness:.39,metalness:0}),p,rotation);
}
function stud(k:K,m:THREE.Material,p:V,r:V=[0,0,0],radius=.0024,height=.0016){k.cy(m,radius,height,p,r,radius,20);}
function tile(k:K,m:THREE.Material,w:number,h:number,d:number,p:V){k.r(m,[w-.00012,h-.00012,d-.00006],p,.00016);}
function base(k:K,w:number,d:number){
 tile(k,C.black,w,.0032,d,[0,.0016,0]);
 for(let x=-w/2+.004;x<w/2-.001;x+=.008)for(let z=-d/2+.004;z<d/2-.001;z+=.008)stud(k,C.black,[x,.004,z]);
 tile(k,C.black,w-.016,.0032,d-.016,[0,.0048,0]);
}
function roundEye(k:K,x:number,y:number,z:number,red=false,r=.0041){
 k.cy(red?C.red:C.black,r,.0016,[x,y,z],[Math.PI/2,0,0],r,40);
 k.b(C.white,[r*.65,r*.65,.00012],[x-r*.19,y+r*.22,z+.00085]);
 k.b(C.white,[r*.22,r*.22,.00012],[x+r*.36,y-r*.36,z+.00086]);
}
function arch(k:K,m:THREE.Material,w:number,h:number,d:number,p:V){
 const pts:[number,number][]=[[-w/2,0],[w/2,0]];
 for(let i=0;i<=16;i++){const t=i*Math.PI/16;pts.push([Math.cos(t)*w/2,Math.sin(t)*h]);}
 k.shape(m,pts,d,[p[0],p[1],p[2]-d/2],[0,0,0],.00015);
}
function roofAlongDepth(k:K,m:THREE.Material,w:number,h:number,d:number,p:V){
 const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(d/2,0);
 for(let i=0;i<=20;i++){const a=i*Math.PI/20;shape.lineTo(Math.cos(a)*d/2,Math.sin(a)*h);}shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:true,bevelSize:.00012,bevelThickness:.00012,bevelSegments:1,curveSegments:12});g.rotateY(Math.PI/2);g.translate(-w/2,0,0);k.add(g,m,p);
}
function cHand(k:K,m:THREE.Material,p:V,r:V=[0,0,0],size=.004){
 const shape=new THREE.Shape();const gap=.55;
 for(let i=0;i<=28;i++){const a=gap+i/28*(Math.PI*2-gap*2);const x=Math.sin(a)*size,y=Math.cos(a)*size;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
 for(let i=28;i>=0;i--){const a=gap+i/28*(Math.PI*2-gap*2);shape.lineTo(Math.sin(a)*size*.54,Math.cos(a)*size*.54);}shape.closePath();
 k.add(new THREE.ExtrudeGeometry(shape,{depth:size*.65,bevelEnabled:true,bevelThickness:size*.09,bevelSize:size*.09,bevelSegments:2,curveSegments:12}),m,[p[0],p[1],p[2]-size*.33],r);
}
function finish(k:K,name:string,height:number){
 // Keep the established display footprint/contact while replacing silhouettes.
 let low=Infinity,high=-Infinity;for(const gs of k.parts.values())for(const g of gs){g.computeBoundingBox();low=Math.min(low,g.boundingBox!.min.y);high=Math.max(high,g.boundingBox!.max.y);}
 for(const gs of k.parts.values())for(const g of gs){g.translate(0,-low,0);g.scale(1,height/(high-low),1);}
 return k.done(name);
}
function shirt(k:K,marty:boolean){
 print(k,.016,.024,c=>{
  c.fillStyle=marty?'#f0efe5':'#f3f2e9';c.fillRect(0,0,512,512);c.lineWidth=8;c.strokeStyle='#17231f';
  if(marty){
   c.strokeStyle='#58646a';c.lineWidth=3;for(let i=0;i<512;i+=55){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.moveTo(0,i);c.lineTo(512,i);c.stroke();}
   c.fillStyle='#a72924';c.beginPath();c.moveTo(120,0);c.lineTo(258,127);c.lineTo(398,0);c.fill();c.strokeStyle='#17231f';c.lineWidth=9;c.beginPath();c.moveTo(115,0);c.lineTo(258,127);c.lineTo(398,0);c.moveTo(258,127);c.lineTo(244,512);c.stroke();
   for(const y of[162,270,378,486]){c.beginPath();c.arc(245,y,13,0,7);c.stroke();}
  }else{
   c.fillStyle='#14572b';c.beginPath();c.moveTo(85,0);c.lineTo(256,266);c.lineTo(427,0);c.fill();c.beginPath();c.moveTo(85,0);c.lineTo(256,266);c.lineTo(427,0);c.moveTo(130,0);c.lineTo(67,80);c.lineTo(217,275);c.moveTo(382,0);c.lineTo(445,80);c.lineTo(285,275);c.stroke();
   c.fillStyle='#f0eee4';c.fillRect(326,290,165,148);c.strokeRect(326,290,165,148);c.fillStyle='#3f4944';c.fillRect(350,259,103,67);c.fillStyle='#e78016';c.fillRect(340,298,20,35);c.fillRect(452,298,20,35);
  }
 },[0,.034,.0126]);
}
function humanBrickhead(marty:boolean){
 const k=new K(),hair=marty?C.brown:C.white;const height=marty?.09775:.09675;
 base(k,.051,.057);
 for(const s of[-1,1]){
  tile(k,marty?C.blue:C.white,.0118,.0096,.016,[s*.008,.013,0]);
  tile(k,marty?C.white:C.black,.012,.0032,.019,[s*.008,.0079,.0015]);
  if(marty)tile(k,C.gray,.012,.0016,.019,[s*.008,.0063,.0015]);
 }
 tile(k,marty?C.blue:C.white,.0318,.0032,.024,[0,.020,0]);
 tile(k,marty?C.navy:C.white,.0318,.024,.024,[0,.0336,0]);shirt(k,marty);
 // Two collar/shoulder plate courses bridge the head's underside to the
 // torso. Their small overlaps eliminate daylight without moving the head.
 tile(k,marty?C.navy:C.white,.0318,.0032,.024,[0,.047,0]);
 tile(k,marty?C.navy:C.white,.0318,.0016,.024,[0,.0492,0]);
 if(marty){for(const s of[-1,1])for(let i=0;i<3;i++)tile(k,C.red,.008,.0078,.005,[s*.012,.026+i*.008,.015]);}
 else{tile(k,C.black,.0318,.0032,.024,[0,.024,0]);tile(k,C.white,.0318,.0032,.025,[0,.026,0]);tile(k,abs('#9f4d18'),.010,.010,.006,[-.015,.025,.014]);tile(k,C.gray,.012,.007,.002,[.010,.029,.014]);}
 for(const s of[-1,1]){
  for(let row=0;row<2;row++)tile(k,marty?C.navy:C.white,.0078,.0094,.016,[s*.020,.038-row*.0096,0]);
  stud(k,C.tan,[s*.024,.027,.009],[Math.PI/2,0,0],.0025,.0016);cHand(k,C.tan,[s*.020,.021,.004],[0,0,0],.0031);
 }
 // Three broad front tile courses and side plates, not a featureless cuboid.
 tile(k,C.tan,.0318,.0318,.0318,[0,.0656,0]);
 tile(k,C.tan,.0318,.0209,.0015,[0,.0709,.0167]);tile(k,C.tan,.0318,.0104,.0015,[0,.055,.0167]);
 for(const s of[-1,1]){tile(k,C.tan,.004,.0208,.0078,[s*.018,.061,.011]);stud(k,hair,[s*.021,.066,0],[0,0,Math.PI/2]);}
 roundEye(k,-.012,.0605,.0181);roundEye(k,.012,.0605,.0181);
 // BrickHeadz have printed round eye tiles; no invented nose or mouth.
 if(marty){
  tile(k,hair,.040,.0064,.037,[0,.085,0]);
  for(const s of[-1,1]){
   for(let y=0;y<3;y++)tile(k,hair,.0078,.0078,.0318,[s*.020,.068+y*.008,-.003]);
   for(const z of[-.012,-.004,.004,.012])stud(k,hair,[s*.0245,.083,z],[0,0,Math.PI/2]);
  }
  tile(k,hair,.0398,.0158,.0078,[0,.076,-.019]);
  roofAlongDepth(k,hair,.0318,.006,.0318,[0,.086,-.001]);
  // The asymmetrical curved forehead fringe overlaps only the upper forehead.
  tile(k,hair,.0238,.0064,.005,[-.008,.082,.018]);arch(k,hair,.016,.0032,.005,[.012,.080,.018]);
  for(const x of[-.012,-.004,.004,.012])for(const z of[-.010,-.002,.006])stud(k,hair,[x,.094,z]);
  // Detachable camcorder: real lens opening, microphone, handle and rear body.
  tile(k,C.black,.012,.011,.014,[.026,.015,.015]);k.cy(C.black,.004,.006,[.026,.015,.025],[Math.PI/2,0,0],.004,28);k.cy(abs('#30403f'),.0028,.0005,[.026,.015,.0283],[Math.PI/2,0,0],.0028,28);
  k.b(C.black,[.009,.002,.003],[.026,.023,.013]);for(const x of[.022,.030])k.b(C.black,[.002,.004,.003],[x,.021,.013]);
 }else{
  // White curved crown, separate curved side locks, and long layered back.
  roofAlongDepth(k,hair,.0318,.009,.0318,[0,.084,-.001]);
  tile(k,hair,.032,.0238,.0078,[0,.071,-.019]);
  for(const s of[-1,1]){
   for(let row=0;row<3;row++){const y=.061+row*.008;tile(k,hair,.0078,.0078,.024,[s*.020,y,-.002]);arch(k,hair,.008,.006,.016,[s*.024,y-.003,-.002]);}
   for(const y of[.063,.075])stud(k,hair,[s*.026,.0+y,.001],[0,0,Math.PI/2]);
   tile(k,hair,.008,.0032,.016,[s*.021,.087,-.003]);stud(k,hair,[s*.021,.090,-.003]);
  }
  for(const x of[-.004,.004])stud(k,hair,[x,.094,-.004]);
  // Gray hand-held time-machine controller, tilted toward its operator.
  const remote=new K();tile(remote,C.gray,.019,.008,.009,[0,0,0]);tile(remote,abs('#777f7f'),.014,.001,.006,[0,.0046,0]);remote.rod(C.black,[.003,.005,0],[.008,.012,0],.0012);remote.sp(C.black,[.002,.002,.002],[.008,.012,0]);
  const tr=new THREE.Matrix4().makeRotationZ(-.28);tr.setPosition(-.018,.029,.021);for(const[m,gs]of remote.parts)for(const g of gs)k.add(g.clone().applyMatrix4(tr),m);
 }
 return finish(k,marty?'LEGO BrickHeadz Marty McFly':'LEGO BrickHeadz Doc Brown',height);
}
function ear(k:K,s:number,stripe:boolean){
 const body=stripe?C.green:abs('#f5c79e'),inner=stripe?C.tan:body;
 const y=stripe?.089:.075;
 const bez=(a:V,b:V,c:V,d:V,n=12):[number,number][]=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return [(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0])*s,u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]];});
 const pts:[number,number][]=[[s*.016,y-.001],[s*.025,y+.005],[s*.034,y+.006],[s*.041,y+.006],[s*.049,y+.002],[s*.054,y],[s*.048,y-.005],...bez([.048,y-.005,0],[.039,y-.007,0],[.044,y-.020,0],[.026,y-.020,0]),[s*.018,y-.014]];
 k.shape(body,pts,.005,[0,0,-.006],[0,0,0],.0002);
 const ins:[number,number][]=[[s*.020,y-.003],[s*.030,y+.001],[s*.042,y+.001],[s*.050,y-.002],[s*.047,y-.005],...bez([.047,y-.005,0],[.038,y-.008,0],[.042,y-.019,0],[.026,y-.019,0]),[s*.020,y-.014]];
 k.shape(inner,ins,.0012,[0,0,-.0006],[0,0,0],.00012);
 // Thin physical tile-course seams within each constructed ear.
 const seam=stripe?abs('#b69c63'):abs('#d6a884');
 for(const[xx,yy,w]of[[.034,y-.005,.025],[.032,y-.013,.017]])k.b(seam,[w,.00016,.00016],[xx*s,yy,.0008]);
 k.b(seam,[.00016,.011,.00016],[s*.035,y-.007,.0008]);k.b(seam,[.00016,.005,.00016],[s*.041,y+.003,.0008]);
}
function gremlinBrickhead(stripe:boolean){
 const k=new K(),brown=abs('#804320'),peach=abs('#f5c79e'),main=stripe?C.green:brown;
 base(k,stripe?.054:.049,stripe?.046:.041);
 for(const s of[-1,1]){
  for(let row=0;row<2;row++)tile(k,stripe?main:C.white,.0118,.0048,.0158,[s*.008,.009+row*.0048,0]);
  tile(k,stripe?main:peach,.012,.0032,.018,[s*.008,.0069,.001]);
 }
 tile(k,main,.0318,.024,.0238,[0,.030,0]);tile(k,stripe?C.tan:C.white,.0118,.024,.0018,[0,.030,.0127]);
 tile(k,stripe?main:C.white,.0318,.0032,.024,[0,.017,0]);
 for(const s of[-1,1]){
  for(let row=0;row<3;row++)tile(k,main,.0078,.0078,.0158,[s*.020,.022+row*.008,0]);
  if(stripe){
   print(k,.0068,.019,c=>{c.fillStyle='#e7cf98';for(const y of[50,205,360]){c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(256,y+45,512,y);c.lineTo(512,y+85);c.quadraticCurveTo(256,y+125,0,y+85);c.fill();}},[s*.020,.032,.0086]);
   for(const x of[-.024,-.016])stud(k,main,[s*Math.abs(x),.019,.009],[Math.PI/2,0,0]);cHand(k,main,[s*.020,.015,.003],[0,0,0],.003);
  }else{tile(k,peach,.0078,.0078,.016,[s*.020,.023,0]);for(const x of[-.023,-.017])stud(k,peach,[s*Math.abs(x),.025,.009],[Math.PI/2,0,0]);cHand(k,peach,[s*.020,.016,.003],[0,0,0],.003);}
 }
 const bottom=stripe?.045:.042,headH=stripe?.042:.034;
 tile(k,main,.0358,headH,.0318,[0,bottom+headH/2,0]);
 for(const s of[-1,1]){
  for(let row=0;row<(stripe?4:3);row++){tile(k,main,.0032,.0094,.0318,[s*.019,bottom+.0048+row*.0096,0]);if(stripe)for(const z of[-.008,0])stud(k,main,[s*.0216,bottom+.0048+row*.0096,z],[0,0,Math.PI/2]);}
  ear(k,s,stripe);
 }
 if(stripe){
  for(let row=0;row<4;row++)tile(k,main,.0358,.0103,.002,[0,.050+row*.0104,.0169]);
  roundEye(k,-.012,.066,.019, true,.0045);roundEye(k,.012,.066,.019,true,.0045);
  // The set's printed tan teeth curve ABOVE its red eyes, not below the jaw.
  print(k,.034,.009,c=>{c.fillStyle='#e7cf98';for(const s of[-1,1])for(let i=0;i<6;i++)for(let row=0;row<2;row++){const x=256+s*(35+i*34+row*8),y=365-i*48+row*74;c.beginPath();c.moveTo(x-13,y-25);c.lineTo(x+16,y-20);c.lineTo(x+8,y+15);c.fill();}},[0,.077,.0182]);
  k.r(main,[.009,.009,.002],[0,.067,.0187],.004);for(const x of[-.004,.004])stud(k,main,[x,.055,.019],[Math.PI/2,0,0]);
  for(const x of[-.009,0,.009])k.shape(main,[[-.004,.010],[.004,.010],[.001,-.005]],.004,[x,.045,.012],[0,0,0],.0002);
  tile(k,C.white,.012,.009,.005,[0,.086,.018]);
  // Two white stepped tooth/cheese-slope crest elements, including the recesses.
  for(const y of[.091,.098]){tile(k,C.white,.018,.0032,.016,[0,y,-.003]);k.shape(C.white,[[-.009,0],[.009,0],[.004,.004],[-.004,.004]],.016,[0,y+.0016,-.011],[0,0,0],.00015);tile(k,abs('#b9bcb4'),.007,.0015,.001,[0,y-.0007,.0055]);}
  const deck=abs('#b5834f');k.r(deck,[.012,.029,.003],[.028,.021,.007],.005,[0,0,-.05]);for(const y of[.011,.031]){k.rod(C.red,[.021,y,.009],[.035,y,.009],.001);for(const x of[.021,.035])k.cy(C.red,.0027,.002,[x,y,.009],[0,0,Math.PI/2],.0027,20);}
 }else{
  // Asymmetrical white L-shaped fur, with flesh tiles under the round eyes.
  tile(k,C.white,.016,.016,.002,[-.008,.067,.017]);tile(k,C.white,.008,.020,.002,[0,.059,.017]);
  for(const s of[-1,1])tile(k,peach,.008,.008,.002,[s*.012,.057,.017]);
  for(const x of[-.012,-.004,.004,.012]){tile(k,brown,.0078,.0032,.0318,[x,.077,0]);for(const z of[-.012,-.004,.004,.012])stud(k,brown,[x,.079,z]);}
  tile(k,C.white,.016,.0032,.016,[-.004,.078,-.008]);for(const x of[-.008,0])stud(k,C.white,[x,.080,-.008]);
  roundEye(k,-.012,.057,.019);roundEye(k,.012,.057,.019);
  k.r(peach,[.012,.008,.0028],[0,.0475,.0192],.0038);
  // Printed popcorn carton, with the actual three-lobed yellow popcorn piece.
  tile(k,C.white,.010,.012,.010,[-.026,.028,.009]);
  print(k,.0096,.0116,c=>{c.fillStyle='#faf7ed';c.fillRect(0,0,512,512);c.fillStyle='#d42621';for(let x=12;x<512;x+=90)c.fillRect(x,0,43,512);c.fillStyle='#fff9e8';c.strokeStyle='#a02b19';c.lineWidth=12;c.beginPath();c.ellipse(256,258,195,130,0,0,7);c.fill();c.stroke();c.fillStyle='#edb815';c.font='bold 130px Arial';c.textAlign='center';c.fillText('POP',256,302);},[-.026,.028,.0142]);
  k.cy(C.white,.004,.003,[-.026,.035,.009]);k.cy(abs('#f5d63b'),.002,.006,[-.026,.039,.009]);for(const[dx,dy]of[[-.002,.043],[.002,.043],[0,.047]])k.sp(abs('#f5d63b'),[.0025,.0025,.0025],[-.026+dx,dy,.009]);
 }
 return finish(k,stripe?'LEGO Stripe Gremlins Brickheadz':'LEGO Gizmo Gremlins Brickheadz',stripe?.100423075:.080410749);
}

/** Returns one character with the existing assembly name, never a combined pair. */
export function createBrickheadz(character:BrickheadzCharacter){return character==='marty'||character==='doc'?humanBrickhead(character==='marty'):gremlinBrickhead(character==='stripe');}

function moldedHair(k:K,color:THREE.Material,kind:string){
 // Open hair cap with a lowered rear/sides, so it does not cover the face print.
 const pts:number[]=[],ix:number[]=[],nu=56,nv=16;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const a=i/nu*Math.PI*2,front=Math.max(0,Math.cos(a)),edge=1.80-front*.25,t=j/nv*edge;
  const wave=(kind==='egon'?.0018:kind==='peter'?.0011:.0005)*Math.sin(t)*Math.sin(a*2+.5);
  pts.push(Math.sin(a)*Math.sin(t)*.0049,.0395+Math.cos(t)*(kind==='egon'||kind==='doc'?.0055:.0038)+wave,Math.cos(a)*Math.sin(t)*.0047-.0005);
  if(j<nv&&i<nu){const n=j*(nu+1)+i;ix.push(n,n+nu+1,n+1,n+1,n+nu+1,n+nu+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();k.add(g,color);
 for(let j=0;j<6;j++){
  const x=-.004+j*.0015,ytop=kind==='egon'||kind==='doc'?.0450:kind==='peter'?.0439:.0431;
  k.tube(color,[[x*.74,.0402,.0040],[x*.8-.0003,ytop-.0003,.0015],[x*.75+.0003,ytop,-.002],[x*.64+.0005,.0392,-.004]],kind==='egon'?.00075:.0005,20);
 }
}
function minifigBody(k:K,outfit:THREE.Material,hands:THREE.Material,pants=outfit){
 for(const s of[-1,1]){
  // Cylindrical hip hinge, discrete thigh, shin and projecting molded foot.
  k.cy(pants,.0036,.0062,[s*.0035,.014,0],[0,0,Math.PI/2],.0036,24);
  tile(k,pants,.0063,.0105,.0068,[s*.0035,.008,0]);tile(k,pants,.0063,.004,.0097,[s*.0035,.0025,.0014]);
 }
 k.cy(pants,.0032,.014,[0,.0165,0],[0,0,Math.PI/2],.0032,24);
 k.shape(outfit,[[-.0068,.018],[.0068,.018],[.0082,.030],[-.0082,.030]],.008,[0,0,-.004],[0,0,0],.00015);
 for(const s of[-1,1]){
  k.sp(outfit,[.0028,.0036,.0032],[s*.0085,.027,0],[0,0,s*.2]);
  k.rod(outfit,[s*.009,.027,0],[s*.011,.021,.0014],.0024);k.sp(outfit,[.0024,.0027,.0024],[s*.011,.021,.0014]);
  k.rod(outfit,[s*.011,.021,.0014],[s*.0107,.0185,.004],.0021);k.cy(hands,.0016,.003,[s*.0107,.0185,.004],[Math.PI/2,0,0]);cHand(k,hands,[s*.0107,.0185,.006],[0,0,-s*.2],.00225);
 }
}
function head(k:K,skin:THREE.Material,draw:(c:CanvasRenderingContext2D)=>void){
 k.cy(skin,.0024,.003,[0,.031,0]);
 k.lathe(skin,[[.0036,.032],[.0041,.0324],[.00425,.033],[.00425,.0394],[.004,.040],[.0036,.0403]]);
 k.cy(skin,.00235,.0015,[0,.0408,0]);
 const map=canvasTexture(512,512,draw);k.add(new THREE.CylinderGeometry(.00428,.00428,.0071,40,1,true,-1.1,2.2),new THREE.MeshStandardMaterial({map,transparent:true,alphaTest:.12,roughness:.38}),[0,.0363,0]);
}
function eyes(c:CanvasRenderingContext2D,kind:string){
 c.clearRect(0,0,512,512);c.fillStyle='#201b17';c.strokeStyle='#211a16';c.lineWidth=9;c.lineCap='round';
 for(const x of[160,351]){c.beginPath();c.ellipse(x,221,18,26,0,0,7);c.fill();c.fillStyle='#fff9e8';c.beginPath();c.arc(x-5,212,5,0,7);c.fill();c.fillStyle='#201b17';c.strokeStyle=kind==='doc'?'#a5a397':'#211a16';c.beginPath();c.moveTo(x-36,162);c.quadraticCurveTo(x,kind==='doc'?133:141,x+35,kind==='winston'?172:164);c.stroke();}
 c.strokeStyle='#211a16';
 if(kind==='egon'){c.lineWidth=8;for(const x of[160,351]){c.beginPath();c.ellipse(x,219,58,61,0,0,7);c.stroke();}c.beginPath();c.moveTo(218,211);c.lineTo(292,211);c.moveTo(99,211);c.lineTo(65,199);c.moveTo(410,211);c.lineTo(446,199);c.stroke();}
 if(kind==='ray'||kind==='marty'||kind==='doc'){c.beginPath();c.moveTo(185,333);c.quadraticCurveTo(260,415,329,331);c.lineTo(185,333);c.fill();c.fillStyle='#f8f5df';c.beginPath();c.moveTo(202,341);c.lineTo(316,340);c.lineTo(305,362);c.lineTo(216,364);c.fill();}
 else{c.beginPath();c.moveTo(196,346);c.quadraticCurveTo(259,kind==='winston'?327:377,322,340);c.stroke();}
 if(kind==='winston'){c.lineWidth=15;c.beginPath();c.moveTo(215,310);c.quadraticCurveTo(259,293,301,310);c.stroke();}
 if(kind==='peter'||kind==='doc'){c.strokeStyle=kind==='doc'?'#938273':'#aa8266';c.lineWidth=5;c.beginPath();c.moveTo(119,311);c.lineTo(140,329);c.moveTo(368,313);c.lineTo(347,331);c.stroke();}
}
export function createGhostbuster(name:GhostbusterName){
 const k=new K(),uniform=abs('#e3d5ad'),skin=abs(name==='winston'?'#b87d46':'#f2cfa4'),hair=abs(name==='winston'?'#141718':name==='peter'?'#975221':name==='egon'?'#4d2a1c':'#624226');
 minifigBody(k,uniform,C.black);k.cy(C.black,.0031,.0016,[0,.0307,0]);
 print(k,.0148,.012,c=>{
  c.clearRect(0,0,512,512);c.strokeStyle='#5f5540';c.lineWidth=7;c.lineJoin='round';
  c.fillStyle='#171b18';c.beginPath();c.moveTo(196,0);c.lineTo(260,92);c.lineTo(325,0);c.fill();
  c.beginPath();c.moveTo(159,0);c.lineTo(228,102);c.lineTo(258,492);c.moveTo(352,0);c.lineTo(292,104);c.moveTo(165,0);c.lineTo(105,121);c.lineTo(144,155);c.moveTo(355,0);c.lineTo(414,121);c.lineTo(375,155);c.stroke();
  c.lineWidth=5;for(const [x,y,dx,dy]of[[17,315,67,23],[87,350,49,-14],[339,321,75,-18],[407,376,45,25]]){c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();}for(let y=140;y<432;y+=21){c.beginPath();c.moveTo(260,y);c.lineTo(270,y+6);c.stroke();}c.lineWidth=7;for(const x of[42,345]){c.strokeRect(x,175,115,100);c.beginPath();c.moveTo(x,203);c.lineTo(x+115,203);c.stroke();}
  for(const x of[60,416]){c.strokeRect(x,24,37,135);c.strokeRect(x-4,82,45,29);}
  c.fillStyle='#171c18';c.fillRect(314,116,155,51);c.fillStyle='#ce3928';c.font='bold 36px Arial';c.fillText({winston:'W.Z.',ray:'R.S.',egon:'E.S.',peter:'P.V.'}[name],321,155);
  c.fillStyle='#7b7866';c.fillRect(0,445,512,67);c.strokeRect(0,445,512,67);for(let x=25;x<512;x+=82)c.strokeRect(x,456,49,37);c.fillStyle='#d2d0b7';c.fillRect(223,450,65,51);c.strokeRect(223,450,65,51);
 },[0,.0242,.0043]);
 head(k,skin,c=>eyes(c,name));moldedHair(k,hair,name);
 // Rectangular ribbed proton pack, circular cyclotron, red cable and hose loop.
 tile(k,C.black,.012,.017,.0045,[0,.027,-.0068]);for(let j=0;j<5;j++)tile(k,abs('#343a37'),.010,.0008,.0007,[0,.021+j*.003,-.0094]);
 k.cy(C.black,.0036,.0015,[.002,.021,-.010],[Math.PI/2,0,0],.0036,24);for(let j=0;j<4;j++){const a=j*Math.PI/2;k.cy(C.red,.00055,.0004,[.002+Math.sin(a)*.0026,.021+Math.cos(a)*.0026,-.011],[Math.PI/2,0,0],.00055,10);}
 tile(k,C.gray,.0024,.008,.0015,[-.004,.030,-.0098]);k.cy(C.red,.0024,.0018,[-.005,.030,-.011],[0,0,0],.0024,16);
 k.tube(C.black,[[-.004,.030,-.010],[-.005,.046,-.008],[.000,.047,-.006],[.006,.039,-.004]],.0009,22);
 k.tube(C.black,[[.004,.023,-.010],[.010,.016,-.007],[.013,.015,.004],[.011,.020,.009]],.00075,22);
 k.rod(C.black,[.0107,.0185,.007],[.011,.022,.018],.0016);k.cy(C.red,.0024,.002,[.011,.020,.012],[Math.PI/2-.25,0,0],.0024,20);k.add(new THREE.CylinderGeometry(.0019,.0019,.005,28,1,true),C.black,[.011,.022,.019],[Math.PI/2-.25,0,0]);k.add(new THREE.TorusGeometry(.00155,.00035,8,28),C.black,[.011,.0226,.0214],[-.25,0,0]);
 if(name==='winston'){tile(k,C.black,.010,.003,.010,[-.010,.017,.012]);for(const x of[-.013,-.007])tile(k,abs('#efc31b'),.0026,.003,.010,[x,.020,.012]);}
 // Match the photographed display's individual pose/accessory allocation.
 return finish(k,'Ghostbusters '+{winston:'Winston Zeddemore',ray:'Ray Stantz',egon:'Egon Spengler',peter:'Peter Venkman'}[name],.0475);
}
export function createBTTFMinifigure(character:'marty'|'doc'){
 const marty=character==='marty',k=new K(),outfit=marty?C.blue:C.white;
 minifigBody(k,outfit,C.skin,marty?abs('#78afd0'):C.white);
 print(k,.0147,.012,c=>{
  c.fillStyle=marty?'#b62b20':'#f4f1e8';c.fillRect(0,0,512,512);
  if(marty){c.fillStyle='#dee4d7';c.fillRect(182,0,148,512);c.strokeStyle='#687478';c.lineWidth=5;for(let i=0;i<512;i+=55){c.beginPath();c.moveTo(183,i);c.lineTo(330,i);c.moveTo(182+i/4,0);c.lineTo(182+i/4,512);c.stroke();}c.strokeStyle='#771c16';c.lineWidth=10;for(const y of[170,290,410]){c.beginPath();c.moveTo(15,y);c.lineTo(170,y);c.moveTo(343,y);c.lineTo(497,y);c.stroke();}c.fillStyle='#28779c';c.beginPath();c.moveTo(110,0);c.lineTo(250,167);c.lineTo(180,0);c.fill();c.beginPath();c.moveTo(400,0);c.lineTo(266,167);c.lineTo(333,0);c.fill();}
  else{
   // 21103 instruction page9: green patterned shirt/neck, two chest
   // instruments and a black waist belt on white radiation overalls.
   c.strokeStyle='#343c38';c.lineWidth=8;c.beginPath();c.moveTo(76,0);c.lineTo(169,139);c.lineTo(235,210);c.lineTo(271,210);c.lineTo(345,110);c.lineTo(435,0);c.stroke();
   c.fillStyle='#3d8629';c.beginPath();c.moveTo(112,0);c.lineTo(249,183);c.lineTo(391,0);c.lineTo(334,0);c.lineTo(251,106);c.lineTo(177,0);c.fill();
   for(let i=0;i<9;i++){const x=165+(i%3)*62,y=15+Math.floor(i/3)*43;c.fillStyle=i%2?'#132b24':'#91a45d';c.fillRect(x,y,22,18);}
   c.strokeStyle='#3c423f';c.lineWidth=6;c.beginPath();c.moveTo(244,194);c.lineTo(241,454);c.moveTo(172,140);c.lineTo(169,389);c.stroke();
   c.fillStyle='#2b302e';c.fillRect(312,203,121,151);c.fillStyle='#9daaa5';c.fillRect(327,218,90,117);c.fillStyle='#781b1b';c.fillRect(406,198,26,54);c.fillStyle='#31312d';c.fillRect(131,365,69,81);c.fillStyle='#a33b28';c.fillRect(142,376,47,28);
   c.fillStyle='#191c1a';c.fillRect(0,457,512,55);c.fillStyle='#a4aba6';c.fillRect(222,460,67,48);c.strokeRect(223,460,65,48);
  }
 },[0,.0242,.0043]);
 head(k,C.skin,c=>eyes(c,character));moldedHair(k,marty?abs('#35271f'):C.white,character);
 if(!marty)for(let j=0;j<7;j++){const a=j*Math.PI*2/7;k.shape(C.white,[[-.001,0],[.001,0],[0,.003]],.0015,[Math.sin(a)*.0048,.041,Math.cos(a)*.0035],[0,-a,0],.0001);}
 return finish(k,'Back to the Future '+(marty?'Marty McFly':'Doc Brown')+' minifigure',.039);
}
