import * as THREE from 'three';

// Anbernic's original RG35XX Plus: 81 × 117 × 22 mm shell. Face positions
// follow the supplied white-product reference; the notably round lower-right
// corner, tiny opposite corners and near-edge glass distinguish this model.
// Local +Y is the display face, -Z the screen end; the back rests at Y=0.
const W=.081,L=.117;
type P=[number,number];
const mat=(color:string,roughness=.5,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});

function outline(inset=0){
 const a=W/2-inset,b=L/2-inset,tl=Math.max(.0005,.00185-inset),tr=tl,bl=tl,br=Math.max(.001,.01325-inset),s=new THREE.Shape();
 s.moveTo(-a+tl,b);s.lineTo(a-tr,b);s.absarc(a-tr,b-tr,tr,Math.PI/2,0,true);s.lineTo(a,-b+br);s.absarc(a-br,-b+br,br,0,-Math.PI/2,true);s.lineTo(-a+bl,-b);s.absarc(-a+bl,-b+bl,bl,-Math.PI/2,-Math.PI,true);s.lineTo(-a,b-tl);s.absarc(-a+tl,b-tl,tl,Math.PI,Math.PI/2,true);s.closePath();return s;
}
function roundedRect(w:number,h:number,r:number,cx=0,cy=0){
 r=Math.min(r,w/2,h/2);
 const a=w/2,b=h/2,s=new THREE.Shape();s.moveTo(cx-a+r,cy-b);s.lineTo(cx+a-r,cy-b);s.quadraticCurveTo(cx+a,cy-b,cx+a,cy-b+r);s.lineTo(cx+a,cy+b-r);s.quadraticCurveTo(cx+a,cy+b,cx+a-r,cy+b);s.lineTo(cx-a+r,cy+b);s.quadraticCurveTo(cx-a,cy+b,cx-a,cy+b-r);s.lineTo(cx-a,cy-b+r);s.quadraticCurveTo(cx-a,cy-b,cx-a+r,cy-b);s.closePath();return s;
}
function capsule(w:number,h:number,cx=0,cy=0,angle=0){
 const s=roundedRect(w,h,h/2),points=s.getPoints(16).map(p=>new THREE.Vector2(cx+p.x*Math.cos(angle)-p.y*Math.sin(angle),cy+p.x*Math.sin(angle)+p.y*Math.cos(angle)));return new THREE.Shape(points);
}
function softPolygon(points:P[],radius:number){
 const s=new THREE.Shape(),corners=points.map(([x,y],i)=>{const p=new THREE.Vector2(x,y),before=new THREE.Vector2(...points[(i+points.length-1)%points.length]),after=new THREE.Vector2(...points[(i+1)%points.length]),d=Math.min(radius,p.distanceTo(before)/3,p.distanceTo(after)/3);return{p,from:p.clone().add(before.sub(p).normalize().multiplyScalar(d)),to:p.clone().add(after.sub(p).normalize().multiplyScalar(d))};});
 s.moveTo(corners[0].from.x,corners[0].from.y);for(const c of corners){s.lineTo(c.from.x,c.from.y);s.quadraticCurveTo(c.p.x,c.p.y,c.to.x,c.to.y);}s.closePath();return s;
}

export function createRg35xxPlus():THREE.Group{
 const root=new THREE.Group();root.name='RG35XX Plus detailed model';
 const white=mat('#e9e8e1',.57),side=mat('#deded7',.62),seam=mat('#92958f',.88),dark=mat('#141618',.56),rubber=mat('#232629',.77),ink=mat('#353a3d',.8),silver=mat('#a5adb0',.33,.72);
 function add(g:THREE.BufferGeometry,m:THREE.Material,name:string,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o;}
 function extrude(shape:THREE.Shape,m:THREE.Material,name:string,y:number,depth:number,bevel=0){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:5,curveSegments:32});g.rotateX(-Math.PI/2);return add(g,m,name,0,y,0);}
 function puck(r:number,h:number,m:THREE.Material,name:string,x:number,y:number,z:number){return add(new THREE.CylinderGeometry(r,r,h,48),m,name,x,y,z);}
 function textTexture(value:string,color:string,w=512,h=128){const c=document.createElement('canvas');if(value.length===1)w=128;c.width=w;c.height=h;const ctx=c.getContext('2d')!;ctx.clearRect(0,0,w,h);ctx.fillStyle=color;ctx.font='500 100px Arial';const metrics=ctx.measureText(value),size=100*Math.min(w*.90/metrics.width,h*.84/(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent));ctx.font=`500 ${size}px Arial`;const fit=ctx.measureText(value);ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(value,w/2,(h+fit.actualBoundingBoxAscent-fit.actualBoundingBoxDescent)/2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
 function label(value:string,color:string,w:number,h:number,x:number,y:number,z:number,angle=0){const m=new THREE.MeshStandardMaterial({map:textTexture(value,color),alphaTest:.2,roughness:.66,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),o=add(new THREE.PlaneGeometry(w,h),m,'RG35XX Plus '+value+' legend',x,y,z);o.rotation.set(-Math.PI/2,0,angle);o.castShadow=false;return o;}
 function topShape(shape:THREE.Shape,m:THREE.Material,name:string,y:number){const g=new THREE.ShapeGeometry(shape,32);g.rotateX(-Math.PI/2);return add(g,m,name,0,y,0);}

 // Two molded halves, a hairline parting seam and a separate front skin with
 // actual holes. Dark floors below the openings give the grille physical depth.
 const rear=outline(.00135);
 rear.holes.push(new THREE.Path(roundedRect(.069,.053,.0034,0,-.028).getPoints(32)));
 for(const[x,w]of[[-.0315,.0135],[-.0159,.0128],[.0159,.0128],[.0315,.0135]]as const)rear.holes.push(new THREE.Path(roundedRect(w+.0007,.0148,.0024,x,.0175).getPoints(32)));
 extrude(rear,side,'RG35XX Plus rear molded shell',.00135,.0089,.00135);
 extrude(outline(.0002),seam,'RG35XX Plus case parting seam',.01155,.00036);
 extrude(outline(.00135),white,'RG35XX Plus front molded shell',.01330,.00675,.00135);
 const face=outline(.00135);
 const speakerCuts:THREE.Shape[]=[];
 for(let i=0;i<6;i++){
  const length=[.0092,.0115,.0132,.0132,.0115,.0092][i],x=.0239+i*.00185,z=.0515-i*.00145;
  const cut=capsule(length,.00088,x,-z,-Math.PI/4);speakerCuts.push(cut);face.holes.push(new THREE.Path(cut.getPoints(32)));
  topShape(cut,dark,`RG35XX Plus speaker slot ${i+1} dark cavity`,.02146);
 }
 // A recess under the bezel prevents a white seam through its glass perimeter.
 const bezelX=-.00018,bezelZ=-.02705,bezelW=.07855,bezelL=.0610;
 const glassHole=roundedRect(bezelW-.0005,bezelL-.0005,.00065,bezelX,-bezelZ);face.holes.push(new THREE.Path(glassHole.getPoints(32)));
 extrude(face,white,'RG35XX Plus perforated front face',.0214,.0006);
 const glass=extrude(roundedRect(bezelW,bezelL,.00085,bezelX,-bezelZ),mat('#08090a',.26),'RG35XX Plus black glass bezel',.02157,.00055,.00012);
 const screenMat=new THREE.MeshStandardMaterial({color:'#202223',roughness:.39,metalness:.02,envMapIntensity:.10});
 topShape(roundedRect(.0712,.0534,.0002,bezelX,-bezelZ),screenMat,'RG35XX Plus flat inactive display',.02227);
 glass.userData.part='bezel';

 // Rounded cross, raised rim, central dish and subtly molded directional arrows.
 const dpadX=-.02347,dpadZ=.0214,half=.0114,arm=.0039;
 const cross=softPolygon([[-arm,half],[arm,half],[arm,arm],[half,arm],[half,-arm],[arm,-arm],[arm,-half],[-arm,-half],[-arm,-arm],[-half,-arm],[-half,arm],[-arm,arm]],.0011);
 const crossRim=softPolygon([[-arm-.00055,half+.00055],[arm+.00055,half+.00055],[arm+.00055,arm+.00055],[half+.00055,arm+.00055],[half+.00055,-arm-.00055],[arm+.00055,-arm-.00055],[arm+.00055,-half-.00055],[-arm-.00055,-half-.00055],[-arm-.00055,-arm-.00055],[-half-.00055,-arm-.00055],[-half-.00055,arm+.00055],[-arm-.00055,arm+.00055]],.0014);
 const rim=extrude(crossRim,mat('#9a9d97',.77),'RG35XX Plus D-pad recessed surround',.02202,.00018);rim.position.x=dpadX;rim.position.z=dpadZ;
 const pad=extrude(cross,dark,'RG35XX Plus rounded directional pad',.02220,.00155,.00022);pad.position.x=dpadX;pad.position.z=dpadZ;
 puck(.0027,.0001,mat('#191c1e',.76),'RG35XX Plus D-pad center dish',dpadX,.02393,dpadZ);
 const arrowMat=mat('#33373a',.8);
 for(let i=0;i<4;i++){const g=new THREE.Shape(),r=.0073;g.moveTo(-.0014,r-.0009);g.lineTo(-.0014,r+.0005);g.lineTo(-.0023,r+.0005);g.lineTo(0,r+.0024);g.lineTo(.0023,r+.0005);g.lineTo(.0014,r+.0005);g.lineTo(.0014,r-.0009);g.closePath();const o=topShape(g,arrowMat,'RG35XX Plus molded D-pad arrow',.02402);o.position.x=dpadX;o.position.z=dpadZ;o.rotation.y=i*Math.PI/2;}

 function roundButton(name:string,x:number,z:number,r:number,color?:string){
  puck(r+.00048,.00025,mat('#969a95',.70),`RG35XX Plus ${name} socket rim`,x,.02214,z);
  puck(r+.00012,.00035,rubber,`RG35XX Plus ${name} socket`,x,.02225,z);
  const profile=[new THREE.Vector2(0,0),new THREE.Vector2(r*.93,0),new THREE.Vector2(r,.00025),new THREE.Vector2(r,.00125),new THREE.Vector2(r*.9,.00170),new THREE.Vector2(r*.70,.00183),new THREE.Vector2(0,.00183)];add(new THREE.LatheGeometry(profile,48),dark,`RG35XX Plus ${name} button`,x,.02235,z);
  if(color)label(name,color,r*1.42,r*1.48,x,.02423,z);
 }
 roundButton('MENU',-.00005,.01312,.00228);label('MENU','#484c4e',.0065,.0019,-.00005,.02206,.0180);
 for(const[name,x,z,color]of[['X',.02329,.01321,'#3165ef'],['Y',.01515,.02132,'#45dc43'],['A',.03144,.02132,'#e43d3d'],['B',.02338,.02989,'#f1dc34']]as const)roundButton(name,x,z,.00410,color);

 // Select/Start are slanted 45 degrees rather than two horizontal lozenges.
 for(const[name,x]of[['SELECT',-.00728],['START',.00664]]as const){const group=new THREE.Group();group.name=`RG35XX Plus ${name} control`;group.position.set(x,0,.03973);group.rotation.y=Math.PI/4;root.add(group);
  for(const[shape,m,y,depth,bevel,n]of[[capsule(.0103,.0045),mat('#a4a7a1',.68),.02202,.00012,0,'recess'],[capsule(.00875,.0034),rubber,.02219,.00115,.0002,'button']]as const){const o=extrude(shape,m,`RG35XX Plus ${name} ${n}`,y,depth,bevel);group.add(o);}
  const text=label(name,'#484c4e',.0086,.00175,0,.02208,.00465);group.add(text);
 }

 // Side keys use the same two-part mold seam. Socket details are geometry,
 // not product photographs: mini-HD above, USB-C and audio along the lower edge.
 function sideKey(name:string,x:number,z:number,length:number){const sign=Math.sign(x),o=extrude(capsule(length,Math.min(.0048,length)),rubber,`RG35XX Plus ${name}`,0,.00065,.00015);o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(sign,0,0),new THREE.Vector3(0,sign,0)));o.position.set(x,.0145,z);return o;}
 sideKey('volume rocker',-W/2-.00005,-.038,.017);sideKey('power key',W/2+.00005,-.038,.0084);sideKey('reset key',W/2+.00003,-.0275,.0034);
 // Recessed microSD openings in the right edge; the card lips remain black.
 for(const[z,name]of[[-.002,'TF1/INT'],[.022,'TF2/EXT']]as const){const slot=add(new THREE.BoxGeometry(.0005,.0015,.0124),rubber,'RG35XX Plus '+name+' card slot',W/2+.00005,.0108,z);slot.userData.part='slot';}
 function edgePort(name:string,x:number,z:number,w:number,h:number,r:number){const g=new THREE.ShapeGeometry(roundedRect(w,h,r));const o=add(g,silver,`RG35XX Plus ${name} metal rim`,x,.0110,z);o.rotation.y=z<0?Math.PI:0;const inner=add(new THREE.ShapeGeometry(roundedRect(w-.0010,h-.00075,Math.max(.0002,r-.0003))),dark,`RG35XX Plus ${name} opening`,x,.0110,z+(z<0?-.00005:.00005));inner.rotation.copy(o.rotation);return inner;}
 edgePort('mini HDMI',0,-L/2-.00005,.0115,.0041,.0012);edgePort('USB-C',-.0108,L/2+.00005,.0090,.0030,.00135);
 const audio=new THREE.Group();audio.name='RG35XX Plus headphone socket';audio.position.set(.0173,.0108,L/2+.00012);root.add(audio);const jack=new THREE.Mesh(new THREE.TorusGeometry(.00265,.00038,12,40),silver);audio.add(jack);audio.add(new THREE.Mesh(new THREE.CircleGeometry(.00236,40),dark));

 // Four independent shoulder paddles and the removable rear battery cover.
 // Rear surfaces stay nonnegative so the object can be laid flat in knolling.
 for(const[name,x,w]of[['L1',-.0315,.0135],['L2',-.0159,.0128],['R2',.0159,.0128],['R1',.0315,.0135]]as const){extrude(roundedRect(w,.014,.0022,x,.0175),rubber,'RG35XX Plus '+name+' shoulder paddle',.0005,.0056,.0005);const lettering=label(name,'#737878',.007,.003,x,0,-.0175);lettering.rotation.set(Math.PI/2,0,Math.PI);}
 const backCover=extrude(roundedRect(.0684,.0524,.0032,0,-.028),side,'RG35XX Plus removable rear battery cover',0,.0025);
 backCover.userData.part='back cover';
 for(const[x,z]of[[-.034,-.050],[.034,-.050],[-.034,.010],[.034,.010],[-.034,.045],[.034,.045],[0,.001]]as P[]){puck(.00165,.00018,mat('#868d8c',.65,.3),'RG35XX Plus rear screw recess',x,.0001,z);}
 const rearMark=label('ANBERNIC  RG35XX Plus','#666d6e',.035,.0045,0,0,-.039);rearMark.rotation.set(Math.PI/2,0,Math.PI);
 root.userData.knolling={rotation:[0,0,0]};
 root.userData.model={product:'Anbernic RG35XX Plus',shellMm:[81,117,22],reference:'Authoritative supplied front image; Anbernic RG35XX Plus manufacturer multi-angle reference'};
 return root;
}
