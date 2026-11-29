import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type P=[number,number,number];
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
function roundedRect(w:number,h:number,r:number){
 const a=w/2,b=h/2,s=new THREE.Shape();s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0,false);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2,false);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI,false);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5,false);s.closePath();return s;
}

/** Original WiiM Amp, not Pro/Ultra. Front +Z, top +Y, rubber feet at Y=0.
 * Manufacturer drawing:190mm square cabinet,64mm total height;217mm overall
 * depth includes the forward knob and projecting rear speaker terminals. */
export function createWiiMAmp():THREE.Group{
 const amp=new THREE.Group();amp.name='WiiM Amp editable construction';
 const material=(name:string,color:string,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({name,color,roughness,metalness});
 const satin=material('WiiM space grey anodized aluminium','#6d7378',.49,.55),baseMat=material('WiiM dark lower plinth','#292d30',.68),rubber=material('WiiM isolating rubber feet','#101518',.93),black=material('WiiM dark connector recess','#0e1418',.8),silver=material('WiiM machined knob bevel','#b0b7bc',.28,.86),faceMat=material('WiiM satin encoder face','#82888d',.39,.65),gold=material('WiiM gold-plated terminal contact','#bca46a',.3,.85);
 const white=new THREE.MeshBasicMaterial({name:'WiiM white engraved controls',color:'#d5dbdd',toneMapped:false});
 const add=(name:string,g:THREE.BufferGeometry,m:THREE.Material,p:P=[0,0,0])=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;amp.add(o);return o;};
 const rounded=(name:string,size:P,r:number,m:THREE.Material,p:P)=>add(name,new RoundedBoxGeometry(...size,5,Math.min(r,...size.map(n=>n/2-.00001))),m,p);
 const canvas=(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
 const grain=canvas(256,256,c=>{const image=c.createImageData(256,256);let seed=273;for(let i=0;i<image.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)|0;const n=123+(seed>>>24)/24;image.data[i]=image.data[i+1]=image.data[i+2]=n;image.data[i+3]=255;}c.putImageData(image,0,0);});grain.colorSpace=THREE.NoColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(60,60);satin.bumpMap=grain;satin.bumpScale=.000009;
 const smooth=(g:THREE.BufferGeometry)=>{const merged=mergeVertices(g,1e-7);merged.computeVertexNormals();g.dispose();return merged;};
 // Broad, truly flat top and a continuous extruded metal wall. The vertical
 // corners have18mm radii; the top edge carries only a0.6mm machined chamfer.
 const shellGeo=new THREE.ExtrudeGeometry(roundedRect(.1888,.1888,.0174),{depth:.0528,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0006,bevelSegments:6,curveSegments:64});shellGeo.rotateX(-Math.PI/2);
 add('WiiM continuous aluminium top and curved walls',smooth(shellGeo),satin,[0,.0106,0]);
 // Dark tapered base is lower than the metal housing, with a narrow part line.
 const rings=[[.0018,.170,.010],[.0042,.184,.0155],[.0098,.189,.0170]],positions:number[]=[],indices:number[]=[],segments=132;
 for(const[y,w,r]of rings){const pts=roundedRect(w,w,r).getSpacedPoints(segments);for(const p of pts)positions.push(p.x,y,p.y);}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i;indices.push(a,a+segments+1,a+1,a+1,a+segments+1,a+segments+2);}
 const baseGeo=new THREE.BufferGeometry();baseGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));baseGeo.setIndex(indices);baseGeo.computeVertexNormals();add('WiiM dark chamfered lower base',baseGeo,baseMat);
 const underside=add('WiiM underside cover',new THREE.ShapeGeometry(roundedRect(.170,.170,.010),40),baseMat,[0,.0018,0]);underside.rotation.x=Math.PI/2;
 for(const x of [-.071,.071])for(const z of [-.071,.071])add('WiiM rubber isolation foot',new THREE.CylinderGeometry(.0105,.0113,.002,48),rubber,[x,.001,z]);
 for(let row=0;row<5;row++)for(let i=0;i<12;i++){
  const slot=add('WiiM recessed underside cooling slot',new THREE.ShapeGeometry(roundedRect(.0012,.016,.0006),6),black,[-.055+i*.010,.00172,-.052+row*.025]);slot.rotation.x=Math.PI/2;
 }
 // Centered, purpose-drawn WiiM logotype; no photograph on the editable shell.
 const logo=canvas(512,160,c=>{c.clearRect(0,0,512,160);const gradient=c.createLinearGradient(30,0,470,0);gradient.addColorStop(0,'#cbd0d3');gradient.addColorStop(.35,'#a6adb1');gradient.addColorStop(.62,'#343c41');gradient.addColorStop(1,'#12191e');c.strokeStyle=gradient;c.fillStyle=gradient;c.lineWidth=20;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(43,34);c.lineTo(43,115);c.lineTo(102,88);c.lineTo(162,115);c.lineTo(162,34);c.stroke();for(const x of [220,274]){c.beginPath();c.moveTo(x,77);c.lineTo(x,124);c.stroke();c.beginPath();c.arc(x,40,10,0,Math.PI*2);c.fill();}c.beginPath();c.moveTo(330,126);c.lineTo(330,48);c.lineTo(391,75);c.lineTo(452,48);c.lineTo(452,126);c.stroke();});
 const logoMat=new THREE.MeshStandardMaterial({name:'WiiM engraved two-tone top logo',map:logo,alphaTest:.1,roughness:.36,metalness:.55,polygonOffset:true,polygonOffsetFactor:-1});
 const topLogo=add('WiiM centered top logotype',new THREE.PlaneGeometry(.051,.016),logoMat,[0,.064025,0]);topLogo.rotation.x=-Math.PI/2;topLogo.castShadow=false;
 // One uninterrupted fine rule, with status pill and six separate volume dots.
 const line=add('WiiM single horizontal front status rule',new THREE.ShapeGeometry(roundedRect(.108,.00034,.00017),8),white,[-.019,.0370,.095025]);line.castShadow=false;
 const statusRim=add('WiiM inset status LED rim',new THREE.ShapeGeometry(roundedRect(.0074,.00105,.000525),12),silver,[-.0707,.03965,.095040]);statusRim.castShadow=false;
 const status=add('WiiM white status indicator',new THREE.ShapeGeometry(roundedRect(.0065,.00057,.000285),12),white,[-.0707,.03965,.095055]);status.castShadow=false;
 for(let i=0;i<6;i++){const dot=add('WiiM volume indicator '+(i+1),new THREE.CircleGeometry(.00028,24),white,[.0155+i*.0030,.0396,.09505]);dot.castShadow=false;}
 const text=(value:string,color:string,w=1024,h=160)=>canvas(w,h,c=>{c.clearRect(0,0,w,h);c.fillStyle=color;c.textAlign='center';c.textBaseline='alphabetic';c.font='400 110px Arial';const m=c.measureText(value),height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,scale=Math.min(w*.95/m.width,h*.82/height);c.translate(w/2,h/2);c.scale(scale,scale);c.fillText(value,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);});
 const label=(name:string,value:string,w:number,h:number,x:number,y:number,z:number,rear=false)=>{const m=new THREE.MeshBasicMaterial({map:text(value,'#c7ced1'),alphaTest:.13,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}),o=add(name,new THREE.PlaneGeometry(w,h),m,[x,y,z]);if(rear)o.rotation.y=Math.PI;o.castShadow=false;return o;};
 label('WiiM tiny front product name','WiiM Amp',.0165,.0025,-.0555,.0397,.09506);
 // Separate black gasket, rounded metal sidewall and fine concentric front rims.
 const gasket=add('WiiM recessed encoder gasket',new THREE.TorusGeometry(.0178,.00055,12,128),black,[.0565,.0370,.09565]);
 const knobProfile:[[number,number],...[number,number][]]=[[0,0],[.0158,0],[.0168,.0002],[.0175,.0007],[.0175,.0083],[.0171,.0092],[.0161,.0102],[0,.0102]];
 const encoder=add('WiiM rounded metal volume encoder',new THREE.LatheGeometry(knobProfile.map(p=>new THREE.Vector2(...p)),128),faceMat,[.0565,.0370,.0958]);encoder.rotation.x=Math.PI/2;
 add('WiiM encoder bright outer concentric rim',new THREE.TorusGeometry(.01685,.00024,10,128),silver,[.0565,.0370,.1053]);
 add('WiiM encoder fine inner rim',new THREE.TorusGeometry(.01565,.00012,8,128),material('WiiM dial inner etched ring','#525b60',.43,.65),[.0565,.0370,.10606]);
 add('WiiM satin play button face',new THREE.CircleGeometry(.01545,128),faceMat,[.0565,.0370,.10607]);
 const triangle=new THREE.Shape([new THREE.Vector2(-.0017,-.0022),new THREE.Vector2(.0022,0),new THREE.Vector2(-.0017,.0022)]);triangle.holes.push(new THREE.Path([new THREE.Vector2(-.00134,-.00158),new THREE.Vector2(.00157,0),new THREE.Vector2(-.00134,.00158)]));
 const play=add('WiiM outlined play triangle',new THREE.ShapeGeometry(triangle),white,[.0565,.0370,.10610]);play.castShadow=false;
 // Rear connection bay. Port positions follow the original Amp manual; the
 // room photographs also show the projecting red/white analogue connectors.
 const rearPanel=add('WiiM recessed rear connector bay',new THREE.ShapeGeometry(roundedRect(.169,.042,.0030),32),material('WiiM rear panel','#20292d',.66),[0,.035,-.09504]);rearPanel.rotation.y=Math.PI;
 const rearDisk=(name:string,r:number,x:number,y:number,z:number,m:THREE.Material)=>{const disk=add(name,new THREE.CircleGeometry(r,48),m,[x,y,z]);disk.rotation.y=Math.PI;return disk;};
 for(const x of [-.060,-.039])for(const y of [.024,.046]){
  const color=material('WiiM speaker terminal insulator '+(y>.03?'red':'black'),y>.03?'#a33430':'#202427',.52),barrel=add('WiiM gold speaker binding post',new THREE.CylinderGeometry(.0038,.0038,.0145,48),gold,[x,y,-.10275]);barrel.rotation.x=Math.PI/2;
  const collar=add('WiiM terminal collar',new THREE.CylinderGeometry(.0048,.0048,.0033,48),color,[x,y,-.1035]);collar.rotation.x=Math.PI/2;
  const ring=add('WiiM banana terminal outer rim',new THREE.TorusGeometry(.0030,.00055,10,40),gold,[x,y,-.111]);rearDisk('WiiM banana terminal socket',.0022,x,y,-.11101,black);
 }
 for(const [x,m]of [[-.010,material('WiiM white RCA insulator','#d8dbd3',.65)],[.006,material('WiiM red RCA insulator','#b13c32',.6)],[.024,black]]as const){const rca=add('WiiM analogue RCA socket body',new THREE.CylinderGeometry(.0032,.0032,.005,40),gold,[x,x===.024?.022:.047,-.098]);rca.rotation.x=Math.PI/2;rearDisk('WiiM RCA insulator',.0026,x,x===.024?.022:.047,-.1006,m);rearDisk('WiiM RCA central opening',.00075,x,x===.024?.022:.047,-.1007,black);}
 const rearSocket=(name:string,w:number,h:number,x:number,y:number)=>{const rim=add(name+' metal rim',new THREE.ShapeGeometry(roundedRect(w,h,.0007),12),silver,[x,y,-.09512]);rim.rotation.y=Math.PI;const hole=add(name+' recessed opening',new THREE.ShapeGeometry(roundedRect(w-.001,h-.001,.0004),10),black,[x,y,-.09515]);hole.rotation.y=Math.PI;};
 rearSocket('WiiM Ethernet LAN',.0125,.0095,.040,.047);rearSocket('WiiM HDMI ARC',.0145,.0055,.062,.047);rearSocket('WiiM USB-A',.0125,.0054,.021,.047);rearSocket('WiiM optical input',.0085,.0082,.042,.022);rearSocket('WiiM figure-eight AC inlet',.0145,.0075,.064,.022);
 for(let i=0;i<8;i++)rounded('WiiM Ethernet contact',[.00035,.0025,.00010],.00004,gold,[.0362+i*.0011,.047,-.09520]);
 label('WiiM rear line-input label','LINE IN',.012,.0018,-.003,.057,-.09518,true);label('WiiM rear speaker-output label','SPEAKER OUT',.030,.0018,-.0495,.057,-.09518,true);label('WiiM rear USB label','USB',.010,.0016,.021,.056,-.09518,true);label('WiiM rear LAN label','LAN',.010,.0016,.041,.056,-.09518,true);label('WiiM rear HDMI label','HDMI ARC',.016,.0016,.064,.056,-.09518,true);
 // Preserve the authored hanging room lead. Presentation clones omit only it.
 const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.06,.02,-.095),V(.075,0,-.15),V(.17,-.015,-.21)]),24,.003,8,false),rubber);cable.name='WiiM Amp cable';cable.castShadow=cable.receiveShadow=true;cable.userData.presentation={hideIn:['gear','knolling']};amp.add(cable);
 amp.userData.knolling={rotation:[0,0,0]};amp.userData.model={manufacturer:'WiiM',model:'Amp',cabinet:[.190,.064,.190],includingControls:[.190,.064,.2171],front:'+Z',top:'+Y'};
 return amp;
}
