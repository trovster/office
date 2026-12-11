import * as THREE from 'three';
import { item, type BuildContext } from '../context';
import { createIPodMini } from './_ipod-mini';
import { createLuxoJr } from './_luxo-jr';
import { createLegoGameBoy } from './_lego-gameboy';
import { createBrickheadz, createBTTFMinifigure } from './_lego-figures';
import { K, material, west, textMap, canvasTexture, decal, loadMap, CABINET_TOP, type V, rng } from './storage';

/** LEGO 21303, photo-built from the clear 70/71/75 front and three-quarter views.
 * Hoods, individual linked tracks, tiled door and articulated claws are geometry. */
function wallE(){
 const k=new K(),yellow=material('#e4a315',.44),tile=material('#efac18',.44),ochre=material('#a57a29',.62),gray=material('#adb5ab',.48),pale=material('#c3c7ba',.46),dark=material('#4b4f4d',.63),black=material('#222625',.7),track=material('#444644',.75),pin=material('#7a807c',.58),brown=material('#85654c',.65);
 const addParts=(sub:K,pos:V,rot:V)=>{const tr=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot));tr.setPosition(...pos);for(const[m,gs]of sub.parts)for(const g of gs)k.add(g.clone().applyMatrix4(tr),m);};
 // Box-built body: separate lower yellow compactor door and open grey shoulder rail.
 k.b(black,[.139,.019,.103],[0,.042,0]);k.b(yellow,[.140,.108,.110],[0,.106,-.002]);
 for(const sign of[-1,1]){k.b(gray,[.007,.110,.115],[sign*.074,.108,-.002]);k.b(tile,[.006,.096,.098],[sign*.078,.104,-.003]);k.b(ochre,[.001,.057,.070],[sign*.0815,.102,-.002]);for(const z of[-.045,.040])k.b(gray,[.005,.113,.006],[sign*.079,.108,z]);}
 k.b(dark,[.151,.040,.106],[0,.183,-.004]);k.b(gray,[.154,.008,.120],[0,.206,-.005]);k.b(gray,[.152,.007,.019],[0,.163,.058]);
 for(const x of[-.066,.066]){k.b(pale,[.017,.034,.017],[x,.184,.059]);k.b(gray,[.005,.024,.009],[x,.183,.073]);}
 for(const x of[-.043,.043]){k.b(material('#747f73',.65),[.028,.025,.004],[x,.183,.052]);k.b(pale,[.005,.023,.012],[x-.013,.183,.058]);k.b(pale,[.005,.023,.012],[x+.013,.183,.058]);}
 // LEGO tile courses and tiny real gaps give the door its photographed construction.
 const tiles:[[number,number,number,number]]|[number,number,number,number][]=[[-.041,.145,.048,.020],[.006,.145,.044,.020],[.048,.145,.036,.020],[-.049,.122,.032,.023],[-.008,.122,.048,.023],[.043,.122,.050,.023],[-.041,.098,.048,.022],[.013,.098,.056,.022],[.057,.098,.028,.022],[0,.071,.132,.029]];
 for(const[x,y,w,h]of tiles)k.b(tile,[w-.0007,h-.0007,.004],[x,y,.057]);
 for(const x of[-.069,.069])k.b(yellow,[.004,.101,.007],[x,.108,.059]);
 // Exact recognizable printed control graphic, on a small physical control tile.
 const controls=canvasTexture(512,512,c=>{c.fillStyle='#aaaE9e';c.fillRect(0,0,512,512);c.fillStyle='#303b35';c.fillRect(257,24,238,472);c.fillStyle='#dec044';for(let y=175;y<475;y+=27)c.fillRect(292,y,165,15);c.fillStyle='#bcbfae';for(let y=190;y<490;y+=52)c.fillRect(12,y,220,24);c.fillStyle='#a82e2c';c.beginPath();c.arc(119,88,61,0,Math.PI*2);c.fill();c.strokeStyle='#e2d7b7';c.lineWidth=12;c.beginPath();c.arc(119,88,30,Math.PI*.2,Math.PI*1.8);c.stroke();c.beginPath();c.moveTo(119,45);c.lineTo(119,86);c.stroke();c.fillStyle='#bfc1b4';c.font='25px monospace';c.fillText('SOLAR',278,77);});
 k.b(gray,[.044,.042,.005],[0,.185,.064]);decal(k,.041,.039,controls,[0,.185,.067]);
 const logo=canvasTexture(1024,180,c=>{c.fillStyle='#efac18';c.fillRect(0,0,1024,180);c.fillStyle='#30392e';c.font='bold 119px monospace';c.textBaseline='middle';c.fillText('WALL',35,96);c.beginPath();c.arc(606,90,13,0,Math.PI*2);c.fill();c.fillStyle='#b54b3b';c.beginPath();c.arc(780,90,80,0,Math.PI*2);c.fill();c.fillStyle='#e8e1c8';c.font='bold 120px Arial';c.fillText('E',739,95);});decal(k,.102,.018,logo,[.007,.070,.060]);
 // Flat top plates, rear grilles and a tiny cap around the neck hinge.
 k.b(tile,[.112,.003,.079],[0,.212,-.009]);for(const x of[-.065,.065])k.b(pale,[.014,.004,.104],[x,.213,-.005]);for(let j=0;j<7;j++)k.b(black,[.010,.002,.018],[-.045+j*.015,.215,-.045]);k.cy(gray,.005,.006,[-.026,.217,.022]);
 // Linked Technic tread belts around three visible road wheels, with real holes.
 for(const sign of[-1,1]){
  const xc=sign*.096;k.r(black,[.031,.055,.121],[xc,.046,0],.020);
  for(const z of[-.035,0,.035]){const r=z===0?.020:.031;k.cy(dark,r,.039,[xc,.046,z],[0,0,Math.PI/2],r,32);k.cy(pin,r*.56,.002,[xc+sign*.021,.046,z],[0,0,Math.PI/2],r*.56,24);k.cy(black,.004,.003,[xc+sign*.023,.046,z],[0,0,Math.PI/2],.004,12);for(let j=0;j<6;j++){const a=j*Math.PI/3;k.rod(dark,[xc+sign*.022,.046+Math.sin(a)*r*.23,z+Math.cos(a)*r*.23],[xc+sign*.022,.046+Math.sin(a)*r*.85,z+Math.cos(a)*r*.85],.0015);}}
  const shape=new THREE.Shape();shape.moveTo(-.022,-.0044);shape.lineTo(.022,-.0044);shape.lineTo(.022,.0044);shape.lineTo(-.022,.0044);shape.closePath();for(const x of[-.0105,.0105]){const h=new THREE.Path();h.absellipse(x,0,.0024,.0028,0,Math.PI*2,true);shape.holes.push(h);}const link=new THREE.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false,curveSegments:8});link.rotateX(Math.PI/2);link.translate(0,.002,0);
  const straight=.07,r=.040,total=straight*2+Math.PI*r*2;
  const at=(d:number):[number,number,number]=>{if(d<straight)return[.086,-.035+d,0];d-=straight;if(d<Math.PI*r){const a=Math.PI/2-d/r;return[.046+Math.sin(a)*r,.035+Math.cos(a)*r,Math.atan2(Math.cos(a),Math.sin(a))];}d-=Math.PI*r;if(d<straight)return[.006,.035-d,Math.PI];d-=straight;const a=-Math.PI/2-d/r;return[.046+Math.sin(a)*r,-.035+Math.cos(a)*r,Math.atan2(Math.cos(a),Math.sin(a))];};
  for(let j=0;j<42;j++){const[y,z,rot]=at((j+.5)*total/42);k.add(link.clone(),track,[xc,y,z],[rot,0,0]);for(const dx of[-.019,.019])k.cy(pin,.0017,.004,[xc+dx,y,z],[0,0,Math.PI/2],.0017,8);}
  link.dispose();
 }
 // Stepped U-bracket and toothed neck hinges, not a smooth cylindrical stalk.
 for(const sign of[-1,1]){k.b(gray,[.010,.027,.024],[sign*.012,.228,.003],[.20,0,0]);k.b(pale,[.009,.027,.021],[sign*.012,.247,.009],[-.15,0,0]);k.cy(gray,.014,.008,[sign*.017,.234,.006],[0,0,Math.PI/2],.014,24);k.cy(dark,.005,.0085,[sign*.018,.234,.006],[0,0,Math.PI/2],.005,12);}
 for(let j=0;j<6;j++)k.b(pale,[.004,.009,.007],[-.011+j*.0044,.218,.023]);k.b(gray,[.045,.009,.027],[0,.257,.012]);
 // Independent D-shaped eye hoods with a layered lens, top tiles and rear cover.
 const optics=canvasTexture(512,512,c=>{const g=c.createRadialGradient(245,248,16,256,256,253);g.addColorStop(0,'#2b3235');g.addColorStop(.38,'#3e4a50');g.addColorStop(.65,'#899397');g.addColorStop(.81,'#58676c');g.addColorStop(1,'#293439');c.fillStyle=g;c.fillRect(0,0,512,512);for(const r of[110,144,191,215]){c.strokeStyle='rgba(167,178,184,.22)';c.lineWidth=3;c.beginPath();c.arc(256,256,r,0,Math.PI*2);c.stroke();}const a=c.createRadialGradient(170,128,3,180,145,130);a.addColorStop(0,'rgba(216,222,225,.58)');a.addColorStop(1,'rgba(141,155,165,0)');c.fillStyle=a;c.fillRect(0,0,512,512);});
 const lens=new THREE.MeshPhysicalMaterial({color:'#d1d7d9',map:optics,roughness:.16,metalness:.03,transparent:true,opacity:.67,depthWrite:false,clearcoat:.8,clearcoatRoughness:.09,envMapIntensity:1.25});
 for(const sign of[-1,1]){
  const e=new K(),outline:[number,number][]=[[-.030,.023],[-.008,.029],[.022,.025],[.032,.012],[.032,-.002],...Array.from({length:14},(_,i)=>{const a=-(i+1)/14*Math.PI;return [Math.cos(a)*.032,-.002+Math.sin(a)*.029];})].map(([x,y])=>[sign*x,y]);e.shape(gray,outline,.041,[0,0,-.020],[0,0,0],.001);
  const face=new THREE.Shape();face.moveTo(...outline[0]);for(const q of outline.slice(1))face.lineTo(...q);face.closePath();const hole=new THREE.Path();hole.absellipse(0,-.002,.0213,.0213,0,Math.PI*2,true);face.holes.push(hole);e.add(new THREE.ExtrudeGeometry(face,{depth:.003,bevelEnabled:false,curveSegments:18}),pale,[0,0,.023]);
  // Glass is recessed behind the front rim, revealing stepped internal optics.
  e.add(new THREE.CylinderGeometry(.0215,.0215,.012,48,1,true),dark,[0,-.002,.027],[Math.PI/2,0,0]);
  e.add(new THREE.TorusGeometry(.0216,.0014,10,48),gray,[0,-.002,.036]);
  e.add(new THREE.RingGeometry(.0197,.0223,64),pale,[0,-.002,.0358]);
  e.add(new THREE.TorusGeometry(.0188,.0008,8,48),pin,[0,-.002,.032]);
  e.cy(black,.0179,.001,[0,-.002,.0275],[Math.PI/2,0,0],.0179,48);
  e.add(new THREE.TorusGeometry(.0134,.0010,8,48),dark,[0,-.002,.0288]);
  e.add(new THREE.TorusGeometry(.0101,.00055,8,48),pin,[0,-.002,.029]);
  e.cy(black,.0085,.0006,[0,-.002,.029],[Math.PI/2,0,0],.0085,40);
  const pos:number[]=[],uv:number[]=[],ind:number[]=[],R=.0178,N=64;
  for(let ring=0;ring<=12;ring++)for(let j=0;j<=N;j++){const r=R*ring/12,a=j/N*Math.PI*2,x=Math.cos(a)*r,y=Math.sin(a)*r;pos.push(x,y-.002,.029+.0023*(1-(r/R)**2));uv.push(.5+x/R*.5,.5+y/R*.5);if(ring<12&&j<N){const i=ring*(N+1)+j;ind.push(i,i+N+1,i+1,i+1,i+N+1,i+N+2);}}
  const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));cap.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));cap.setIndex(ind);cap.computeVertexNormals();e.add(cap,lens);

  e.b(pale,[.047,.003,.035],[0,.028,-.002],[0,0,-sign*.05]);e.b(brown,[.045,.003,.011],[0,.029,-.019]);for(const side of[-1,1])e.b(gray,[.004,.020,.023],[side*.030,.004,-.007],[0,0,side*.12]);
  addParts(e,[sign*.035,.282,.013],[0,sign*.02,sign*.12]);
 }
 // Layered yellow shoulder links, grey rotary cuffs, broad plate-built claws.
 for(const sign of[-1,1]){
  const a=new THREE.Vector3(sign*.079,.185,-.003),b=new THREE.Vector3(sign*.114,.143,.027),d=b.clone().sub(a),g=new THREE.BoxGeometry(.023,d.length(),.014);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray() as V);k.add(g,yellow);k.b(tile,[.017,.039,.003],[sign*.100,.162,.036],[0,0,sign*.65]);k.cy(gray,.008,.021,[sign*.080,.185,-.003],[Math.PI/2,0,0],.008,20);
  k.rod(gray,[sign*.115,.143,.027],[sign*.139,.122,.060],.006);for(let j=0;j<3;j++)k.cy(dark,.0075,.004,[sign*(.120+j*.006),.139-j*.005,.035+j*.008],[Math.PI/2,0,sign*.45],.0075,16);
  const hand=new K();hand.b(pale,[.029,.010,.022],[0,0,0]);hand.cy(gray,.008,.026,[0,.005,-.003],[0,0,Math.PI/2],.008,20);for(const x of[-.012,.012]){hand.b(gray,[.006,.025,.008],[x,-.008,.009]);hand.b(pale,[.014,.026,.003],[x,-.007,.017]);hand.cy(dark,.002,.003,[x,.003,.019],[Math.PI/2,0,0],.002,10);}addParts(hand,[sign*.139,.123,.060],[0,0,-sign*.22]);
 }
 // The held object is the small brown boot with a three-leaf LEGO sprout.
 k.r(brown,[.018,.019,.015],[-.139,.140,.068],.002);k.r(brown,[.023,.008,.023],[-.139,.132,.074],.003);k.cy(dark,.005,.002,[-.139,.151,.068]);const green=material('#47bd70',.44);k.rod(green,[-.139,.151,.068],[-.139,.186,.068],.0017);for(const [dx,dy,dz,rx,rz]of[[-.012,.189,-.002,-.7,.3],[.013,.180,.003,.6,-.2],[0,.167,.014,.25,.3]]){k.rod(green,[-.139,.162,.068],[-.139+dx,dy,.068+dz],.0012);k.sp(green,[.011,.002,.0075],[-.139+dx,dy,.068+dz],[rx,0,rz]);}
 // Preserve the established 209 mm overall height and shelf contact after detail changes.
 let lo=Infinity,hi=-Infinity;for(const gs of k.parts.values())for(const g of gs){const p=g.getAttribute('position');for(let i=0;i<p.count;i++){lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i));}}const sy=.312240889/(hi-lo);for(const gs of k.parts.values())for(const g of gs){const p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,(p.getY(i)-lo)*sy+.003);p.needsUpdate=true;g.computeVertexNormals();}
 return k;
}


/** The photographed blank vinyl figure (70/74/75) has an oval face, low side
 * ears and C-shaped hands. Its unpainted face has no invented eyes or mouth. */
function munny(){
 const k=new K(),vinyl=new THREE.MeshPhysicalMaterial({color:'#ece9df',roughness:.47,metalness:0,specularIntensity:.38,clearcoat:.08,clearcoatRoughness:.42});
 const loft=(profile:[number,number][],zScale:number,center:V,head=false)=>{
  profile=new THREE.CatmullRomCurve3(profile.map(([y,r])=>new THREE.Vector3(r,y,0)),false,'centripetal').getPoints(64).map(v=>[v.y,Math.max(0,v.x)] as [number,number]);
  const p:number[]=[],uv:number[]=[],ix:number[]=[],seg=96;for(let j=0;j<profile.length;j++){const[y,r]=profile[j];for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,co=Math.cos(a),si=Math.sin(a),x=r*(head?.92:1)*Math.sign(co)*Math.pow(Math.abs(co),head?.95:1),z=r*zScale*Math.sign(si)*Math.pow(Math.abs(si),head?.88:1);p.push(x,y*(head?1.03:1),z+(head?Math.max(0,-y)*.07:.003));uv.push(i/seg,j/(profile.length-1));if(j<profile.length-1&&i<seg){const n=j*(seg+1)+i;ix.push(n,n+seg+1,n+1,n+1,n+seg+1,n+seg+2);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return k.add(g,vinyl,center,head?[.08,0,0]:[0,0,0]);
 };
 loft([[-.061,0],[-.060,.016],[-.055,.029],[-.045,.042],[-.028,.052],[-.008,.056],[.014,.055],[.033,.048],[.049,.036],[.059,.017],[.062,0]],.81,[0,.143,.006],true);
 loft([[.031,0],[.031,.021],[.036,.029],[.049,.037],[.067,.038],[.080,.031],[.091,.019],[.093,0]],.83,[0,0,0]);k.cy(vinyl,.0205,.009,[0,.091,0]);
 for(const sign of[-1,1]){
  k.sp(vinyl,[.018,.022,.011],[sign*.047,.124,-.010],[0,0,sign*.28]);
  const foot=new THREE.SphereGeometry(1,40,24);foot.scale(.015,.024,.019);const p=foot.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,Math.max(-.020,p.getY(i)));foot.computeVertexNormals();k.add(foot,vinyl,[sign*.018,.020,.010]);
  k.sp(vinyl,[.0115,.024,.0135],[sign*.038,.068,.001],[0,0,sign*.24]);k.sp(vinyl,[.012,.016,.014],[sign*.044,.048,.004],[0,0,sign*.12]);
  // A real open thumb gap, with rounded extruded edges, replaces the mitten ellipsoid.
  const shape=new THREE.Shape(),gap=.52;for(let i=0;i<=40;i++){const a=Math.PI+gap+i/40*(Math.PI*2-gap*2),x=Math.cos(a)*.013*sign,y=Math.sin(a)*.016;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}for(let i=40;i>=0;i--){const a=Math.PI+gap+i/40*(Math.PI*2-gap*2);shape.lineTo(Math.cos(a)*.0056*sign,Math.sin(a)*.007);}shape.closePath();k.add(new THREE.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:true,bevelThickness:.0016,bevelSize:.0016,bevelSegments:3,curveSegments:12}),vinyl,[sign*.046,.031,.000],[0,0,-sign*.16]);
 }
 return k;
}
/** Photo-traced LEGO time machines. The large 10300 is displayed in hover mode:
 * folded wheels, tiled bonnet, tapered glazed cabin and exposed reactor deck.
 * All construction below is real geometry; there is no whole-car image billboard. */
function delorean(size=1,hover=false){
 const k=new K();
 const silver=new THREE.MeshStandardMaterial({color:hover?'#aeb8b8':'#91b4b9',roughness:.42,metalness:.16,side:THREE.DoubleSide});
 const light=new THREE.MeshStandardMaterial({color:hover?'#c1c8c5':'#aac9c8',roughness:.40,metalness:.10,side:THREE.DoubleSide});
 const middle=material(hover?'#8f9a9b':'#6e929a',.48,.14),dark=material('#20272a',.61),black=material('#101719',.66),rubber=material('#202525',.87),tread=material('#303838',.86),white=material('#e1e1d4',.42),red=material('#a83930',.44),yellow=material('#cab44a',.46),cyan=material('#6c9fa6',.29,.22),steel=material('#9faeaf',.32,.48);
 const glass=new THREE.MeshPhysicalMaterial({color:'#586463',roughness:.13,metalness:0,transparent:true,opacity:.59,depthWrite:false,side:THREE.DoubleSide,clearcoat:.6,clearcoatRoughness:.15,envMapIntensity:.55});
 const p=(v:V)=>v.map(a=>a*size) as V;
 const b=(m:THREE.Material,s:V,c:V,r:V=[0,0,0])=>k.b(m,p(s),p(c),r);
 const cy=(m:THREE.Material,r:number,h:number,c:V,rot:V=[0,0,0],rb=r,seg=32)=>k.cy(m,r*size,h*size,p(c),rot,rb*size,seg);
 const rod=(m:THREE.Material,a:V,c:V,r:number)=>k.rod(m,p(a),p(c),r*size);
 const tube=(m:THREE.Material,ps:V[],r:number,n=30)=>k.tube(m,ps.map(p),r*size,n);
 const add=(g:THREE.BufferGeometry,m:THREE.Material,c:V=[0,0,0],r:V=[0,0,0])=>{g.scale(size,size,size);return k.add(g,m,p(c),r);};
 const quad=(m:THREE.Material,ps:V[])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps.flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return add(g,m);};
 // Narrow black chassis and plate-built lower shell: wheel arches are actual cutouts.
 b(black,[.155,.018,.322],[0,.029,0]);b(middle,[.166,.006,.321],[0,.042,0]);
 for(const s of [-1,1]){
  const shape=new THREE.Shape();shape.moveTo(-.176,.032);
  for(const center of [-.111,.110]){
   shape.lineTo(center-.036,.032);
   for(let j=0;j<=12;j++){const a=Math.PI-j/12*Math.PI;shape.lineTo(center+Math.cos(a)*.036,.032+Math.sin(a)*.036);}
  }
  shape.lineTo(.176,.032);shape.lineTo(.176,.063);shape.lineTo(.148,.072);shape.lineTo(.052,.083);shape.lineTo(-.154,.082);shape.lineTo(-.177,.071);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.010,bevelEnabled:true,bevelThickness:.0005,bevelSize:.0005,bevelSegments:1,curveSegments:6});
  const a=g.getAttribute('position');for(let i=0;i<a.count;i++)a.setXYZ(i,s*(.082+a.getZ(i)),a.getY(i),a.getX(i));g.computeVertexNormals();add(g,silver);
  // Raised fender lips follow the arch; no silver box covers the tire opening.
  for(const zz of [-.111,.110]){
   const arc:V[]=[];for(let i=0;i<=9;i++){const t=i/9*Math.PI;arc.push([s*.093,.032+Math.sin(t)*.037,zz+Math.cos(t)*.037]);}tube(light,arc,.0024,18);
  }
  // Closed gullwing lower doors, thin belt line, recessed handles and panel joints.
  b(light,[.003,.026,.139],[s*.094,.060,-.001]);
  for(const [z0,z1]of [[-.176,-.148],[-.074,.073],[.147,.177]])b(dark,[.003,.004,z1-z0],[s*.096,.052,(z0+z1)/2]);
  b(middle,[.003,.0015,.138],[s*.096,.039,-.001]);
  for(const z of [-.071,-.026,.019,.068])b(middle,[.0007,.028,.0007],[s*.096,.061,z]);
  b(dark,[.003,.003,.017],[s*.096,.076,-.038]);
  // Door window is a tapered trapezoid; the A and B pillars lean inward at the roof.
  const win:V[]=[[s*.088,.084,.046],[s*.088,.084,-.072],[s*.073,.123,-.058],[s*.073,.123,-.005]];quad(glass,s>0?win:win.slice().reverse());
  rod(light,[s*.087,.082,.049],[s*.072,.127,-.006],.003);rod(light,[s*.072,.127,-.006],[s*.072,.127,-.063],.003);rod(light,[s*.072,.127,-.063],[s*.088,.082,-.078],.0036);
  rod(black,[s*.086,.087,.035],[s*.075,.120,-.010],.0011);rod(black,[s*.086,.087,-.045],[s*.075,.120,-.045],.0010);
  b(dark,[.012,.007,.015],[s*.098,.087,.036]);b(silver,[.012,.003,.014],[s*.099,.091,.035]);
  // Physical black hoses loop over the front arch, along the sill and into the time circuits.
  tube(black,[[s*.094,.073,.157],[s*.096,.079,.139],[s*.096,.081,.086],[s*.096,.075,.060],[s*.097,.041,.039],[s*.097,.041,-.057],[s*.096,.078,-.075],[s*.088,.126,-.065],[s*.084,.132,-.080],[s*.084,.104,-.158]],.0015,48);
  tube(cyan,[[s*.089,.078,.146],[s*.092,.082,.080],[s*.092,.075,.050]],.0011,18);
 }
 // Flat smooth LEGO bonnet tiles on a shallow wedge, with seams following its slope.
 const hoodY=(z:number)=>.084-(z-.049)*.129;
 const cols=[-.086,-.059,0,.059,.086],rows=[.051,.080,.130,.174];
 for(let xi=0;xi<4;xi++)for(let zi=0;zi<3;zi++){
  const x0=cols[xi]+.00045,x1=cols[xi+1]-.00045,z0=rows[zi]+.00045,z1=rows[zi+1]-.00045;
  quad(silver,[[x0,hoodY(z1),z1],[x1,hoodY(z1),z1],[x1,hoodY(z0),z0],[x0,hoodY(z0),z0]]);
 }
 quad(middle,[[-.087,.063,.177],[.087,.063,.177],[.086,hoodY(.174),.174],[-.086,hoodY(.174),.174]]);
 // Large smoked windscreen, slim silver surround, tiny wiper and tiled gullwing roof.
 quad(glass,[[-.082,.084,.049],[.082,.084,.049],[.070,.127,-.006],[-.070,.127,-.006]]);
 rod(middle,[-.082,.084,.050],[.082,.084,.050],.0018);rod(light,[-.071,.128,-.006],[.071,.128,-.006],.0022);
 rod(black,[-.061,.085,.049],[.021,.086,.049],.0008);
 for(let i=0;i<4;i++){const x0=-.071+i*.0355+.0002,x1=x0+.0351;quad(light,[[x0,.128,-.006],[x1,.128,-.006],[x1,.128,-.062],[x0,.128,-.062]]);}
 b(middle,[.001,.001,.056],[0,.129,-.034]);b(steel,[.142,.003,.003],[0,.130,-.063]);
 quad(glass,[[-.069,.124,-.065],[.069,.124,-.065],[.082,.083,-.086],[-.082,.083,-.086]]);
 // A visible miniature cabin: two brown bucket seats, console, dashboard and steering wheel.
 const seat=material('#5a5049',.76);
 for(const x of [-.038,.038]){b(seat,[.049,.010,.055],[x,.060,-.024]);b(seat,[.047,.037,.009],[x,.084,-.052],[-.13,0,0]);b(dark,[.018,.009,.009],[x,.106,-.052]);}
 b(dark,[.138,.014,.027],[0,.078,.030]);b(middle,[.018,.016,.070],[0,.068,-.012]);b(black,[.018,.013,.008],[0,.081,.013]);
 add(new THREE.TorusGeometry(.011,.0013,8,24),black,[-.043,.092,.023],[-.45,0,0]);rod(dark,[-.043,.086,.028],[-.043,.078,.033],.0024);
 b(black,[.022,.026,.003],[0,.095,-.069]);for(const a of [0,Math.PI*2/3,Math.PI*4/3])rod(material('#b9ac85',.44),[0,.095,-.066],[Math.sin(a)*.007,.095+Math.cos(a)*.007,-.066],.0010);
 // The dashboard's three illuminated clock rows, flux capacitor and keypad.
 for(const [i,c]of['#b65c35','#b5903d','#719969'].entries()){
  b(black,[.026,.005,.0015],[.034,.090+i*.005,.018]);for(let j=0;j<5;j++)b(material(c,.5),[.003,.002,.0007],[.024+j*.0046,.090+i*.005,.019]);
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)b(light,[.0014,.0014,.001],[.010+j*.0025,.079+i*.0025,.022]);
 // Four inset headlights, thin grille and DMC mark instead of a blunt front box.
 b(dark,[.182,.016,.009],[0,.052,.177]);b(middle,[.180,.006,.012],[0,.037,.176]);b(black,[.147,.005,.010],[0,.030,.172]);
 for(const x of [-.069,-.048,.048,.069]){b(light,[.019,.012,.003],[x,.060,.183]);b(white,[.015,.008,.001],[x,.060,.185]);}
 decal(k,.028*size,.008*size,textMap('DMC','#30383a','#c6cfcc',256,64),p([0,.058,.1835]));
 for(const s of [-1,1]){b(cyan,[.018,.011,.011],[s*.083,.042,.174]);cy(middle,.0022,.0015,[s*.083,.044,.181],[Math.PI/2,0,0]);}
 // Folded hover wheels on the large car; normal road wheels on the smaller collectible.
 for(const s of [-1,1])for(const zc of [-.111,.110]){
  const center:V=[s*(hover?.106:.094),hover?.030:.034,zc];
  const wp=(x:number,y:number,z:number):V=>hover?[center[0]+x,center[1]+y,center[2]+z]:[center[0]-y,center[1]+x,center[2]+z];
  const rot:V=hover?[0,0,0]:[0,0,Math.PI/2];
  cy(rubber,.033,.021,center,rot,.033,40);
  for(const a of [-1,1]){cy(middle,.024,.0015,wp(0,a*.011,0),rot);cy(dark,.020,.0018,wp(0,a*.012,0),rot);cy(hover&&a>0?dark:steel,.0177,.0018,wp(0,a*.013,0),rot);cy(hover&&a>0?black:middle,.0062,.0022,wp(0,a*.014,0),rot);
   for(let j=0;j<16;j++){const t=j*Math.PI/8;rod(hover&&a>0?black:middle,wp(Math.sin(t)*.008,a*.014,Math.cos(t)*.008),wp(Math.sin(t)*.017,a*.014,Math.cos(t)*.017),.0006);}
  }
  // Individual tread pads and staggered shoulder blocks, visible in the close photographs.
  for(let j=0;j<36;j++){const a=j*Math.PI/18;for(const side of [-1,1]){const c=wp(Math.sin(a)*.033,side*.006,Math.cos(a)*.033);b(tread,hover?[.0045,.0065,.0022]:[.0065,.0045,.0022],c,hover?[0,a,side*.1]:[0,0,-a]);}}
  if(hover){rod(black,[s*.067,.041,zc],[s*.104,.041,zc],.007);cy(yellow,.0045,.008,[s*.079,.049,zc],[0,0,Math.PI/2]);b(dark,[.025,.009,.026],[s*.095,.042,zc]);}
 }
 // Exposed rear deck and engine: lots of negative space between recognisable pieces.
 b(black,[.157,.008,.090],[0,.080,-.130]);b(middle,[.078,.007,.069],[0,.087,-.130]);
 for(const x of [-.027,0,.027])for(const z of [-.105,-.125,-.145]){cy(middle,.0036,.003,[x,.093,z]);cy(black,.0017,.0008,[x,.095,z]);}
 for(const s of [-1,1]){
  // Three red reactor cells, steel caps, cyan hose junctions and long white conduit blades.
  for(let j=0;j<3;j++){const z=-.084-j*.012;cy(red,.004,.019,[s*.062,.098,z]);cy(steel,.0045,.002,[s*.062,.109,z]);}
  b(silver,[.019,.006,.082],[s*.073,.086,-.127]);
  const rail:V[]=[[s*.072,.128,-.060],[s*.079,.128,-.074],[s*.082,.110,-.084],[s*.082,.102,-.162]];tube(light,rail,.0038,30);
  tube(cyan,[[s*.074,.126,-.067],[s*.077,.122,-.079],[s*.080,.113,-.087]],.0016,12);
  b(light,[.008,.006,.096],[s*.058,.121,-.113],[-.22,0,0]);
  // Corrugated time-circuit conduits remain separate from the solid rails.
  for(let j=0;j<22;j++){const z=-.076-j*.0039,y=.134-j*.0008;add(new THREE.TorusGeometry(.0023,.00055,5,10),steel,[s*.078,y,z]);}
  tube(dark,[[s*.023,.096,-.106],[s*.040,.114,-.109],[s*.051,.112,-.152]],.0023,18);
  b(black,[.022,.014,.026],[s*.026,.101,-.094]);cy(cyan,.004,.014,[s*.026,.110,-.090]);b(middle,[.016,.009,.014],[s*.042,.098,-.112]);cy(steel,.005,.008,[s*.040,.105,-.122]);rod(light,[s*.038,.107,-.100],[s*.017,.114,-.106],.0020);cy(cyan,.0025,.009,[s*.014,.112,-.102]);
  // Two inclined black radiator/vent banks, open slats rather than a pair of big cubes.
  for(let j=0;j<9;j++){const z=-.144-j*.0048,y=.103+j*.0028;b(j%3===0?dark:black,[.049,.0032,.007],[s*.050,y,z],[-.54,0,0]);}
  for(const xx of [s*.050-.025,s*.050+.025])rod(dark,[xx,.103,-.144],[xx,.130,-.184],.0025);
  for(let j=0;j<4;j++)rod(dark,[s*.050-.023+j*.015,.106,-.146],[s*.050-.023+j*.015,.130,-.184],.0010);
 }
 // Octagonal Mr Fusion platform, white canister, neck, lid and red service lever.
 cy(black,.027,.011,[0,.107,-.134],[0,0,0],.027,8);cy(light,.024,.006,[0,.115,-.134],[0,0,0],.027,12);
 cy(white,.017,.009,[0,.122,-.134],[0,0,0],.021,32);cy(white,.0095,hover?.030:.018,[0,hover?.1415:.1355,-.134]);cy(hover?light:yellow,.0105,.004,[0,hover?.1585:.1465,-.134]);cy(dark,.0065,.0006,[0,hover?.1608:.1488,-.134]);
 decal(k,.012*size,.014*size,textMap('FUSION','#e1e1d4','#323c3e',256,128),p([0,hover?.143:.135,-.124]));
 cy(red,.003,.018,[.032,.119,-.134]);add(new THREE.TorusGeometry(.0035,.0012,6,12),red,[.032,.129,-.134]);
 b(dark,[.167,.020,.008],[0,.057,-.181]);for(const x of [-.060,.060]){b(red,[.038,.010,.002],[x,.060,-.186]);b(material('#c89b54',.4),[.014,.010,.002],[x<0?-.080:.080,.060,-.186]);}
 for(let i=0;i<8;i++)b(middle,[.002,.012,.001],[-.071+i*.020,.056,-.187]);
 decal(k,.024*size,.009*size,textMap('OUTATIME','#d9d4b8','#495a72',512,128),p([0,.056,-.186]),[0,Math.PI,0]);
 if(!hover){
  // The smaller 21103 car has exposed system studs and a cyan bumper/side build.
  for(const x of [-.060,-.044,.044,.060])for(const z of [.131,.147,.163])cy(light,.004,.0028,[x,hoodY(z)+.002,z],undefined,.004,12);
  for(const sign of[-1,1])for(let j=0;j<8;j++){b(light,[.008,.011,.013],[sign*.092,.033,-.063+j*.016]);cy(middle,.0035,.002,[sign*.097,.039,-.063+j*.016],[0,0,Math.PI/2]);}
  b(cyan,[.174,.010,.013],[0,.043,.180]);for(const x of[-.070,-.050,.050,.070])b(white,[.015,.009,.002],[x,.058,.185]);
  for(const x of[-.060,-.044,.044,.060])cy(light,.0038,.0025,[x,.131,-.038]);
 }
 // Carefully limited exposed studs: engine plates and roof hinges, never the smooth large hood.
 for(const x of [-.066,.066])for(const z of [-.068,-.083,-.155]){cy(light,.0026,.0018,[x,.132,z]);cy(middle,.0012,.0002,[x,.133,z]);}
 return k;
}
/** Mathmos Telstar photographed in 67/77/237/239. The 500 mm silhouette
 * has a long downward chrome body, a 205 mm glass bottle and three swept fins. */
function telstar(){
 const k=new K();
 const chrome=new THREE.MeshPhysicalMaterial({name:'laceby-telstar-chrome',color:'#e4e8e2',roughness:.13,metalness:.94,clearcoat:.2,clearcoatRoughness:.16,envMapIntensity:2.1});
 const glass=new THREE.MeshPhysicalMaterial({color:'#cbe8df',roughness:.07,metalness:0,transparent:true,opacity:.07,side:THREE.FrontSide,depthWrite:false,clearcoat:.8,clearcoatRoughness:.06});
 const liquid=new THREE.MeshPhysicalMaterial({color:'#68aaa3',roughness:.14,metalness:0,transparent:true,opacity:.07,side:THREE.FrontSide,depthWrite:false});
 // Full lower chrome rocket body, tapering to its small pointed end between fins.
 k.lathe(chrome,[[.003,.053],[.008,.058],[.015,.081],[.022,.113],[.029,.145],[.035,.176],[.038,.191],[.038,.197],[.035,.199]]);
 k.lathe(chrome,[[.037,.192],[.039,.194],[.039,.199],[.037,.201]]);
 const bottle:[number,number][]=[[.036,.196],[.039,.201],[.040,.215],[.0395,.238],[.038,.267],[.035,.304],[.031,.343],[.027,.379],[.026,.401]];
 k.lathe(glass,bottle);
 k.lathe(liquid,bottle.map(([r,y])=>[r-.0015,y+.001] as [number,number]));
 // Photograph shows the violet wax pooled at the bottom of the aqua bottle.
 const violetWax=new THREE.MeshPhysicalMaterial({name:'laceby-telstar-wax',color:'#480052',roughness:.30,metalness:0,specularIntensity:.12});k.lathe(violetWax,[[.034,.199],[.037,.201],[.038,.210],[.037,.221],[.035,.224]]);k.cy(violetWax,.0365,.022,[0,.211,0],[0,0,0],.035,64);
 k.lathe(new THREE.MeshStandardMaterial({name:'laceby-telstar-liquid',color:'#78bcb1',roughness:.3}),[[.0365,.223],[.037,.237],[.036,.267],[.033,.304],[.029,.343],[.025,.379],[.024,.399]]);
 // A rounded 99 mm cap, rather than an excessively long needle.
 k.lathe(chrome,[[.026,.400],[.026,.407],[.0245,.425],[.022,.447],[.018,.468],[.012,.486],[.006,.496],[0,.500]]);
 // The legs are curved sheet-metal fins; a tubular tripod loses Telstar's outline.
 for(const angle of[-Math.PI/2,Math.PI/6,Math.PI*5/6]){
  const fin=new THREE.Shape();fin.moveTo(.026,.187);fin.bezierCurveTo(.047,.177,.068,.121,.082,.057);fin.bezierCurveTo(.088,.032,.091,.010,.092,.003);fin.lineTo(.088,.001);fin.bezierCurveTo(.076,.024,.068,.059,.057,.081);fin.bezierCurveTo(.043,.110,.022,.096,.014,.069);fin.lineTo(.009,.074);fin.bezierCurveTo(.020,.121,.027,.157,.026,.187);
  const g=new THREE.ExtrudeGeometry(fin,{depth:.0025,bevelEnabled:true,bevelThickness:.0007,bevelSize:.0007,bevelSegments:2,curveSegments:20});g.translate(0,0,-.00125);k.add(g,chrome,[0,0,0],[0,angle,0]);
 }
 return k;
}

export async function build(ctx:BuildContext){const root=new THREE.Group();const add=(g:THREE.Object3D,u:number,y:number,d:number)=>root.add(west(g,u,y,d-.11));
 // Ground the stand on the scaled middle cubby shelf (.557 × .84/.925 m).
 add(createLegoGameBoy(),-.325,.5058162,.39);
 await ctx.checkpoint?.(root);
 const wall=wallE().done('LEGO WALL-E');wall.scale.setScalar(.67);add(wall,-.072,.504,.405);
 await ctx.checkpoint?.(root);
 add(item(createLuxoJr(),'LEGO Disney Pixar Luxo Jr'),-.38,.1755,.35);
 await ctx.checkpoint?.(root);
 add(munny().done('White Munny vinyl figure'),-.075,.178,.34);
 await ctx.checkpoint?.(root);
 const ball=new K();ball.b(material('#ae5737'),[.067,.007,.067],[0,.0035,0]);const ballMap=canvasTexture(512,256,c=>{c.fillStyle='#eac132';c.fillRect(0,0,512,256);c.fillStyle='#388dbe';c.fillRect(105,0,58,256);c.fillRect(365,0,58,256);c.fillStyle='#af4033';c.font='70px Arial';for(const [x,y]of[[32,90],[260,170]])c.fillText('★',x,y);});ball.add(new THREE.SphereGeometry(.043,28,20),new THREE.MeshStandardMaterial({map:ballMap,roughness:.53}),[0,.049,0]);add(ball.done('Luxo yellow star ball'),-.26,.178,.41);
 await ctx.checkpoint?.(root);
 const riser=new K(),black=material('#222b2e',.63);riser.b(black,[.515,.017,.35],[0,.108,.205]);for(const x of[-.25,.25])riser.b(black,[.012,.11,.35],[x,.055,.205]);riser.b(material('#c5a16a',.65),[.492,.050,.013],[0,.076,.387]);riser.cy(black,.011,.001,[0,.095,.395],[Math.PI/2,0,0]);add(riser.done('Black and bamboo collectible display riser'),-.24,CABINET_TOP,.11);
 await ctx.checkpoint?.(root);
 const large=delorean(1,true).done('LEGO Back to the Future DeLorean 10300');large.rotation.y=-Math.PI/2;large.rotation.z=0;large.rotation.x=0;large.position.set(-.05,.16,.18);const holder=new THREE.Group();holder.add(large);add(holder,-.24,CABINET_TOP,.11);
 await ctx.checkpoint?.(root);
 const displaySupport=new K();displaySupport.b(black,[.23,.008,.14],[-.05,.1205,.18]);for(const x of[-.133,.033])for(const z of[.135,.225])displaySupport.b(black,[.011,.048,.012],[x,.1485,z]);for(const z of[.135,.225])displaySupport.b(black,[.20,.008,.012],[-.05,.1765,z]);add(displaySupport.done('DeLorean angled black display cradle'),-.24,CABINET_TOP,.11);
 await ctx.checkpoint?.(root);
 const small=delorean(.46).done('LEGO DeLorean Time Machine 21103');small.rotation.y=-Math.PI/2;small.position.set(-.07,.117535,.30);const sh=new THREE.Group();sh.add(small);add(sh,-.24,CABINET_TOP,.11);
 await ctx.checkpoint?.(root);
 for(const[i,character]of(['doc','marty']as const).entries()){add(item(createBrickheadz(character),'LEGO BrickHeadz '+(character==='marty'?'Marty McFly':'Doc Brown')),-.106+i*.082,CABINET_TOP+.1165,.405);await ctx.checkpoint?.(root);}
 const mf=new THREE.Group();for(const[character,x]of[['marty',-.015],['doc',.018]]as const){const figure=createBTTFMinifigure(character);figure.userData.physics={type:'none'};figure.position.x=x;mf.add(figure);}add(item(mf,'Back to the Future Marty and Doc minifigures'),-.45,CABINET_TOP+.1165,.44);
 await ctx.checkpoint?.(root);
 const plaque=new K();plaque.b(material('#807c70',.56,.15),[.052,.003,.022],[0,.0015,0]);decal(plaque,.048,.019,textMap('OUTATIME','#a5a092','#353c3b',512,128),[0,.0031,0],[-Math.PI/2,0,0]);add(plaque.done('OUTATIME miniature display plaque'),-.02,CABINET_TOP+.12,.448);
 await ctx.checkpoint?.(root);
 const lamp=telstar();add(lamp.done('Mathmos Telstar rocket lava lamp'),.105,CABINET_TOP,.33);
 await ctx.checkpoint?.(root);
 add(item(createIPodMini(),'Silver iPod and white dock'),.070,CABINET_TOP,.44);
 await ctx.checkpoint?.(root);
 // Rectified paper graphics retain the photographed branding. The transparent
 // front aperture reveals a separately modeled figure inside a hollow carton.
 const paper=material('#e6e3d8',.72),box=new K();box.b(paper,[.085,.11,.002],[0,.055,-.024]);
 for(const x of[-.0415,.0415])box.b(paper,[.002,.11,.048],[x,.055,0]);for(const y of[.001,.109])box.b(paper,[.085,.002,.048],[0,y,0]);
 const boxArt=await loadMap('funko-marty-front.webp');box.add(new THREE.PlaneGeometry(.085,.11),new THREE.MeshStandardMaterial({map:boxArt,alphaTest:.2,roughness:.65,side:THREE.DoubleSide}),[0,.055,.025]);
 box.r(new THREE.MeshPhysicalMaterial({color:'#e7ece7',roughness:.14,transparent:true,opacity:.13,depthWrite:false}),[.055,.075,.001],[.010,.055,.0255],.001);
 const flesh=material('#c5a37c',.6),brown=material('#6a4d36',.7),vest=material('#9c3c32',.6),blue=material('#354f64',.75);
 box.r(vest,[.029,.031,.020],[.007,.039,.002],.003);box.sp(flesh,[.021,.020,.017],[.007,.075,.003]);box.sp(brown,[.022,.010,.018],[.007,.088,.001]);
 for(const x of[-.003,.017]){box.r(blue,[.009,.023,.009],[x,.014,.002],.001);box.sp(material('#222723',.5),[.004,.0045,.001],[x,.076,.020]);}
 box.b(paper,[.006,.024,.001],[.007,.039,.0125]);add(box.done('Marty McFly Funko Pop box'),-.09,CABINET_TOP+.12,.16);
 await ctx.checkpoint?.(root);
 const pack=new K(),packmap=await loadMap('hot-wheels-card.webp');pack.b(paper,[.105,.15,.0006],[0,.075,-.0005]);decal(pack,.105,.15,packmap,[0,.075,0]);
 const board=material('#b94870',.4),silverDeck=material('#a8aeaa',.3,.65),wheel=material('#d4bb88',.7);pack.r(board,[.021,.088,.006],[.023,.068,.006],.009,[0,0,-.11]);
 for(const y of[.040,.094]){pack.rod(silverDeck,[.011,y,.011],[.034,y,.011],.0015);for(const x of[.010,.035])pack.cy(wheel,.004,.004,[x,y,.012],[0,0,Math.PI/2]);}
 for(const y of[.047,.088]){pack.r(material('#dedfd9',.54),[.025,.018,.014],[-.021,y,.008],.005,[0,0,-.31]);pack.b(material('#393c38'),[.016,.002,.001],[-.021,y-.003,.016]);}
 pack.r(new THREE.MeshPhysicalMaterial({color:'#edf1e9',roughness:.13,transparent:true,opacity:.06,depthWrite:false}),[.080,.115,.015],[0,.072,.013],.012);
 add(pack.done('Packaged Hot Wheels skateboard'),-.09,CABINET_TOP+.23,.15);
 await ctx.checkpoint?.(root);

 return root;
}
