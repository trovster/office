import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type P=[number,number,number];
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);

/** Dyson Pure Cool TP04 white/silver. Front +Z, floor=0; body1054mm. */
export function createDysonTP04():THREE.Group{
 const fan=new THREE.Group();fan.name='Dyson TP04 editable construction';
 const material=(name:string,color:string,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({name,color,roughness,metalness});
 const white=material('TP04 warm white molded amplifier','#e5e6e2',.28),fascia=material('TP04 satin white front fascia','#f0f0ec',.24),silver=material('TP04 silver filter and base','#b6bdc1',.40,.62),collar=material('TP04 graphite silver motor collar','#71797d',.31,.72),dark=material('TP04 recessed outlets and joints','#303a3f',.61),black=material('TP04 LCD black glass','#11191c',.19,.17);
 const add=(name:string,g:THREE.BufferGeometry,m:THREE.Material|THREE.Material[],p:P=[0,0,0],parent:THREE.Group=fan)=>{const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 const canvas=(w:number,h:number,draw:(q:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
 const cylinder=(name:string,r:number,h:number,p:P,m:THREE.Material,parent:THREE.Group=fan)=>add(name,new THREE.CylinderGeometry(r,r,h,128),m,p,parent);
 const lathe=(name:string,profile:[number,number][],m:THREE.Material)=>add(name,new THREE.LatheGeometry(profile.map(q=>new THREE.Vector2(...q)),160),m);
 const capsule=(width:number,bottom:number,top:number,n=384)=>{const r=width/2,p=new THREE.Path();p.moveTo(r,bottom+r);p.lineTo(r,top-r);p.absarc(0,top-r,r,0,Math.PI,false);p.lineTo(-r,bottom+r);p.absarc(0,bottom+r,r,Math.PI,Math.PI*2,false);p.closePath();const points=p.getSpacedPoints(n);points[n].copy(points[0]);return points;};
 const line=(name:string,points:THREE.Vector3[],radius:number,m:THREE.Material,parent:THREE.Group=fan,closed=false)=>add(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,closed,'centripetal'),Math.max(64,points.length*2),radius,8,closed),m,[0,0,0],parent);
 lathe('TP04 rounded oscillating foot plate',[[0,0],[.100,0],[.108,.003],[.1115,.009],[.1113,.016],[.108,.023],[.104,.026],[0,.026]],silver);
 cylinder('TP04 lower white filter rim',.1035,.014,[0,.033,0],fascia);
 const grille=canvas(2048,1024,q=>{q.fillStyle='#c6c9cb';q.fillRect(0,0,2048,1024);const cols=192,rows=68;for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){const px=(x+(y%2)*.5)*2048/cols,py=y*1024/rows;q.fillStyle='#525b60';q.beginPath();q.ellipse(px,py,3.1,4.3,0,0,Math.PI*2);q.fill();q.strokeStyle='#e1e4e5';q.lineWidth=.5;q.beginPath();q.ellipse(px+.3,py+.5,3.2,4.4,0,0,Math.PI);q.stroke();}});
 const grilleBump=grille.clone();grilleBump.colorSpace=THREE.NoColorSpace;grilleBump.needsUpdate=true;
 const perforated=material('TP04 fine perforated removable filter shroud','#bfc5c8',.46,.48);perforated.map=grille;perforated.bumpMap=grilleBump;perforated.bumpScale=.00021;
 cylinder('TP04 perforated HEPA filter shroud',.103,.222,[0,.155,0],perforated);
 cylinder('TP04 upper filter seam ring',.1033,.003,[0,.268,0],dark);
 lathe('TP04 tapered motor housing',[[0,.269],[.103,.269],[.103,.285],[.101,.313],[.096,.342],[.087,.367],[.080,.378],[0,.378]],collar);
 for(const side of [-1,1]){
   line('TP04 filter half-shell vertical seam',[V(side*.1033,.043,0),V(side*.1033,.155,0),V(side*.1033,.265,0)],.0006,dark);
   const release=add('TP04 filter release tab',new RoundedBoxGeometry(.005,.019,.015,6,.002),white,[side*.103,.279,0]);release.rotation.z=side*-.08;
 }
 // One closed loft, including the Coanda wall and softly rolled front edge.
 // Every profile uses the same closed contour, so there are no cap cracks.
 const rings:[number,number,number,number][]=[
 [.190,.336,1.048,-.0585],[.204,.330,1.054,-.051],[.206,.330,1.054,-.028],[.206,.330,1.054,-.021],[.206,.330,1.054,.042],
 [.201,.333,1.051,.054],[.191,.339,1.045,.0585],[.153,.389,1.018,.0585],[.143,.397,1.010,.049],[.134,.403,1.004,-.043],[.141,.398,1.010,-.055],
 ];
 const n=384,positions:number[]=[],uv:number[]=[],index:number[]=[],groups:{start:number;count:number;materialIndex:number}[]=[];
 for(const [width,bottom,top,z] of rings){for(const p of capsule(width,bottom,top,n)){positions.push(p.x,p.y,z);uv.push(p.x,p.y);}}
 for(let r=0;r<rings.length;r++){const next=(r+1)%rings.length,start=index.length;for(let j=0;j<n;j++){const a=r*(n+1)+j,b=next*(n+1)+j;index.push(a,a+1,b,a+1,b+1,b);}groups.push({start,count:index.length-start,materialIndex:r===2?2:r>=5&&r<=7?1:0});}
 const loopGeo=new THREE.BufferGeometry();loopGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));loopGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));loopGeo.setIndex(index);for(const g of groups)loopGeo.addGroup(g.start,g.count,g.materialIndex);loopGeo.computeVertexNormals();add('TP04 continuous hollow Air Multiplier loop',loopGeo,[white,fascia,dark]);
 const outlet=capsule(.173,.379,1.031,320).slice(0,-1).map(p=>V(p.x,p.y,.0590));line('TP04 fine continuous front airflow slot',outlet,.00065,dark,fan,true);
 const innerLip=capsule(.164,.388,1.023,320).slice(0,-1).map(p=>V(p.x,p.y,.0590));line('TP04 inner satin outlet lip',innerLip,.00032,silver,fan,true);
 // Small molded interruptions in the long straight outlet slit.
 for(const side of [-1,1])for(let j=0;j<12;j++)add('TP04 outlet structural bridge',new RoundedBoxGeometry(.0025,.0037,.0018,3,.0005),fascia,[side*.0865,.484+j*.035,.0591]);
 // Main circular display sits on the motor cone, separate from the small power key.
 const display=cylinder('TP04 circular LCD glass',.020,.0018,[0,.300,.102],black);display.rotation.x=Math.PI/2;
 const screen=canvas(512,512,q=>{q.fillStyle='#10191a';q.fillRect(0,0,512,512);q.fillStyle='#d4ddda';q.font='30px Arial';q.textAlign='center';q.fillText('AUTO',256,105);q.strokeStyle='#91b64e';q.lineWidth=9;q.beginPath();q.moveTo(94,365);q.lineTo(170,365);q.lineTo(184,220);q.lineTo(209,330);q.lineTo(237,348);q.lineTo(275,343);q.lineTo(310,360);q.lineTo(410,360);q.stroke();q.strokeStyle='#4d6968';q.lineWidth=2;q.beginPath();q.moveTo(94,190);q.lineTo(94,396);q.lineTo(416,396);q.stroke();});
 const screenMat=new THREE.MeshStandardMaterial({name:'TP04 subtle LCD information graphic',map:screen,roughness:.35,emissive:'#ffffff',emissiveMap:screen,emissiveIntensity:.14});add('TP04 LCD air quality graph',new THREE.CircleGeometry(.0182,64),screenMat,[0,.300,.1031]);
 const key=cylinder('TP04 small standby key',.0047,.001,[0,.351,.093],silver);key.rotation.x=Math.PI/2-.35;
 const logo=canvas(512,128,q=>{q.clearRect(0,0,512,128);q.fillStyle='#5f6668';q.font='bold 92px Arial';q.textAlign='center';q.fillText('dyson',256,95);});add('TP04 small lower shroud wordmark',new THREE.PlaneGeometry(.035,.0088),new THREE.MeshStandardMaterial({map:logo,transparent:true,alphaTest:.12,roughness:.6}),[0,.051,.1035]);
 // Silver magnetic remote: accurate proportions and the original six control
 // areas in two columns. Stored face-down, along the loop's 117mm depth.
 const remote=new THREE.Group();remote.name='TP04 silver curved magnetic remote';
 const remoteMetal=material('TP04 remote satin silver alloy','#afb6bb',.37,.68),buttonMat=material('TP04 flush remote key faces','#b1b8be',.44,.53),engrave=material('TP04 remote fine engraved key rims','#525e65',.6);
 const remoteOutline=(inset:number)=>{const w=.038-2*inset,h=.108-2*inset,r=.0025,p=new THREE.Shape();p.moveTo(w/2-r,h/2);p.lineTo(-w/2+r,h/2);p.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);p.lineTo(-w/2,-h/2+r);p.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);p.lineTo(w/2-r,-h/2);p.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);p.lineTo(w/2,h/2-r);p.quadraticCurveTo(w/2,h/2,w/2-r,h/2);p.closePath();const a=p.getSpacedPoints(192);a[192].copy(a[0]);return a;};
 const shellP:number[]=[],shellUV:number[]=[],shellI:number[]=[],shellR=[[-.0049,.0016],[-.0042,.0003],[.0035,0],[.0048,.0009]],sn=192;
 const bow=(x:number)=>.0014*Math.max(0,1-(x/.019)**2);
 for(const [z,inset]of shellR)for(const p of remoteOutline(inset)){shellP.push(p.x,p.y,z+bow(p.x));shellUV.push(p.x,p.y);}
 for(let r=0;r<shellR.length-1;r++)for(let j=0;j<sn;j++){const a=r*(sn+1)+j,b=a+sn+1;shellI.push(a,a+1,b,a+1,b+1,b);}
 for(const end of [0,1]){let previous=end?(shellR.length-1)*(sn+1):0;for(const fraction of [.8,.6,.4,.2,0]){const start=shellP.length/3;for(const p of remoteOutline(end?.0009:.0016)){const x=p.x*fraction,y=p.y*fraction;shellP.push(x,y,(end?.0048:-.0049)+bow(x));shellUV.push(x,y);}for(let j=0;j<sn;j++)end?shellI.push(previous+j,previous+j+1,start+j,previous+j+1,start+j+1,start+j):shellI.push(previous+j,start+j,previous+j+1,previous+j+1,start+j,start+j+1);previous=start;}}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(shellP,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(shellUV,2));rg.setIndex(shellI);rg.computeVertexNormals();
 const rn=rg.getAttribute('normal'),rpos=rg.getAttribute('position'),capStart=shellR.length*(sn+1),capCount=5*(sn+1);
 for(const [from,to,sign]of [[0,sn+1,-1],[(shellR.length-1)*(sn+1),shellR.length*(sn+1),1],[capStart,capStart+capCount,-1],[capStart+capCount,capStart+2*capCount,1]])for(let i=from;i<to;i++){const slope=-.0028*rpos.getX(i)/(.019*.019),normal=V(-slope*sign,0,sign).normalize();rn.setXYZ(i,normal.x,normal.y,normal.z);}
 add('TP04 smoothly curved remote enclosure',rg,remoteMetal,[0,0,0],remote);
 const icon=(kind:string)=>canvas(256,256,q=>{q.clearRect(0,0,256,256);q.strokeStyle='#49555d';q.fillStyle='#49555d';q.lineWidth=8;q.lineCap='round';q.lineJoin='round';q.textAlign='center';q.textBaseline='middle';if(kind==='power'){q.beginPath();q.arc(128,136,69,-Math.PI*.34,Math.PI*1.34);q.stroke();q.beginPath();q.moveTo(128,44);q.lineTo(128,117);q.stroke();}else if(kind==='info'){q.font='bold 190px Arial';q.fillText('i',128,138);}else if(kind==='auto'){q.font='55px Arial';q.fillText('AUTO',128,132);}else if(kind==='oscillation'){for(const s of [-1,1]){q.beginPath();q.moveTo(128+s*34,58);q.lineTo(128+s*77,128);q.lineTo(128+s*34,198);q.closePath();q.stroke();}}else if(kind==='night'){q.beginPath();q.arc(139,127,77,Math.PI*.35,Math.PI*1.63);q.bezierCurveTo(85,90,96,158,168,160);q.closePath();q.stroke();}else{q.lineWidth=6;q.strokeRect(120,48,24,164);q.fillRect(63,104,70,48);q.beginPath();q.moveTo(63,86);q.lineTo(33,128);q.lineTo(63,170);q.closePath();q.fill();for(let y=70;y<170;y+=37){q.beginPath();q.moveTo(171,y+14);q.lineTo(191,y);q.lineTo(197,y+20);q.stroke();}}});
 const topZ=(x:number)=>.0048+bow(x);
 for(const [kind,x,y]of [['power',-.0073,.041],['info',.0073,.041],['auto',.0073,.0265],['direction',.0073,.012],['oscillation',-.0073,-.0025],['night',.0073,-.0025]] as [string,number,number][]){
  add(`TP04 remote ${kind} key`,new THREE.CircleGeometry(.0060,64),buttonMat,[x,y,topZ(x)+.00006],remote);
  add(`TP04 remote ${kind} etched circle`,new THREE.TorusGeometry(.00615,.000055,6,64),engrave,[x,y,topZ(x)+.00010],remote);
  add(`TP04 remote ${kind} symbol`,new THREE.PlaneGeometry(.0102,.0102,8,8),new THREE.MeshStandardMaterial({map:icon(kind),transparent:true,alphaTest:.12,roughness:.6}),[x,y,topZ(x)+.00018],remote);
 }
 const pill=new THREE.Shape();pill.moveTo(-.0061,-.0073);pill.absarc(0,-.0073,.0061,Math.PI,Math.PI*2,false);pill.lineTo(.0061,.0073);pill.absarc(0,.0073,.0061,0,Math.PI,false);pill.closePath();const rockerFlat=new THREE.ShapeGeometry(pill,48),rockerSource=rockerFlat.toNonIndexed().getAttribute('position'),rockerP:number[]=[];
 const split=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,level:number)=>{if(!level){for(const v of [a,b,c])rockerP.push(v.x,v.y,v.z);return;}const ab=a.clone().add(b).multiplyScalar(.5),bc=b.clone().add(c).multiplyScalar(.5),ca=c.clone().add(a).multiplyScalar(.5);split(a,ab,ca,level-1);split(ab,b,bc,level-1);split(ca,bc,c,level-1);split(ab,bc,ca,level-1);};
 for(let i=0;i<rockerSource.count;i+=3)split(V(rockerSource.getX(i),rockerSource.getY(i),0),V(rockerSource.getX(i+1),rockerSource.getY(i+1),0),V(rockerSource.getX(i+2),rockerSource.getY(i+2),0),3);
 rockerFlat.dispose();const rockerGeo=new THREE.BufferGeometry();rockerGeo.setAttribute('position',new THREE.Float32BufferAttribute(rockerP,3));rockerGeo.computeVertexNormals();add('TP04 remote long fan speed rocker',rockerGeo,buttonMat,[-.0073,.0192,topZ(-.0073)+.00007],remote);
 const pillPath=pill.getSpacedPoints(100).slice(0,-1).map(p=>V(p.x-.0073,p.y+.0192,topZ(p.x-.0073)+.00013));line('TP04 remote fan rocker engraved border',pillPath,.000055,engrave,remote,true);
 for(const [y,r]of [[.0265,.0031],[.0119,.00185]])add('TP04 remote fan speed circle mark',new THREE.TorusGeometry(r,.00008,6,48),engrave,[-.0073,y,topZ(-.0073)+.00019],remote);
 const irShape=new THREE.Shape();irShape.moveTo(-.0133,-.0032);irShape.lineTo(.0133,-.0032);irShape.absarc(.0133,0,.0032,-Math.PI/2,Math.PI/2,false);irShape.lineTo(-.0133,.0032);irShape.absarc(-.0133,0,.0032,Math.PI/2,Math.PI*1.5,false);irShape.closePath();const irGeo=new THREE.ExtrudeGeometry(irShape,{depth:.0006,bevelEnabled:false,curveSegments:32});irGeo.rotateX(Math.PI/2);add('TP04 remote rounded black infrared end window',irGeo,black,[0,.0546,.0005],remote);
 const battery=add('TP04 remote underside battery door',new RoundedBoxGeometry(.030,.034,.00025,6,.0018),remoteMetal,[0,-.030,-.00495+bow(0)],remote);battery.castShadow=false;
 remote.traverse(node=>{if(!(node instanceof THREE.Mesh)||!(/ key$| symbol$|etched circle|fan speed circle|long fan speed rocker/.test(node.name)))return;const p=node.geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+bow(p.getX(i)+node.position.x)-bow(node.position.x));node.geometry.computeVertexNormals();if(/ key$| symbol$|long fan speed rocker/.test(node.name)){const normals=node.geometry.getAttribute('normal');for(let i=0;i<p.count;i++){const slope=-.0028*(p.getX(i)+node.position.x)/(.019*.019),n=V(-slope,0,1).normalize();normals.setXYZ(i,n.x,n.y,n.z);}}});
 remote.rotation.x=Math.PI/2;remote.position.set(0,1.0605,.035);fan.add(remote);
 // The amplifier sits forward on the conical motor housing. Its lower
 // arc passes in front of the cone instead of disappearing behind it.
 for(const child of fan.children)if(/continuous hollow Air|front airflow slot|inner satin outlet|outlet structural bridge/.test(child.name))child.position.z+=.035;
 // Curve the cable along the wall so it clears the corner with the fan in place.
 const cable=line('Dyson power cable',[V(0,.050,-.080),V(-.035,.015,-.120),V(-.100,.014,-.075),V(-.240,.015,.070)],.0025,material('TP04 ivory power cable','#cecec4',.8));cable.userData.presentation={hideIn:['gear']};
 fan.userData.knolling={rotation:[0,0,0]};fan.userData.model={manufacturer:'Dyson',model:'Pure Cool TP04',bodyDimensions:[.223,1.054,.223],loopDimensions:[.206,.724,.117],remoteDimensions:[.038,.108,.010],source:'https://www.dyson.co.uk/outlet/refurbished-air-treatment/dyson-pure-cool-tower-white-silver-refurbished'};
 // Remove collapsed cap-center triangles without altering smooth normals.
 fan.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const g=node.geometry,p=g.getAttribute('position'),ix=g.index,kept:number[]=[];const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let removed=0;for(let i=0;i<(ix?.count??p.count);i+=3){const ia=ix?ix.getX(i):i,ib=ix?ix.getX(i+1):i+1,ic=ix?ix.getX(i+2):i+2;a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic);if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-22){removed++;continue;}kept.push(ia,ib,ic);}if(removed)g.setIndex(kept);});
 return fan;
}
