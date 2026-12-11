import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { item, type BuildContext } from '../context';
import { createRg35xxPlus } from './_rg35xx-plus';
import { createMxMaster3 } from './_mx-master-3';
import { createWiiMAmp } from './_wiim-amp';
import { createMacBookPro } from './_macbook-pro';

/** MAGNUS Pro workstation. Height fitted to LiDAR/depth's .878m median desktop;
 * possessions positioned from posed photographs 269, 275, 281 and 309.
 * Every removable article remains an independent editable/knollable group. */
const TOP=.89;
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
function material(color:string,roughness=.5,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function mesh(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a;}
function round(s:number[],r:number,m:THREE.Material,p=[0,0,0]){return mesh(new RoundedBoxGeometry(s[0],s[1],s[2],3,Math.min(r,...s.map(t=>t/2-.00001))),m,...p as [number,number,number]);}
function cyl(r:number,h:number,m:THREE.Material,p=[0,0,0],r2=r){return mesh(new THREE.CylinderGeometry(r,r2,h,40),m,...p as [number,number,number]);}
function line(points:number[][],r:number,m:THREE.Material){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>v(...p as [number,number,number]))),Math.max(12,points.length*8),r,8,false),m);}
function canvas(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function text(s:string,color='#bbb',bg='transparent',w=512,h=128){return canvas(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=color;g.font=`${Math.floor(h*.65)}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(s,w/2,h/2);});}
function plane(w:number,h:number,map:THREE.Texture,p:number[],rx=0,ry=0){const a=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.52,alphaTest:.08}),...p as [number,number,number]);a.rotation.set(rx,ry,0);return a;}
function grain(seed:number,size=256){let k=seed;return canvas(size,size,g=>{const d=g.createImageData(size,size);for(let i=0;i<d.data.length;i+=4){k=(Math.imul(k,1664525)+1013904223)|0;const n=118+(k>>>24)/12;d.data[i]=d.data[i+1]=d.data[i+2]=n;d.data[i+3]=255;}g.putImageData(d,0,0);});}

export function buildFurniture(_ctx:BuildContext){
 const root=new THREE.Group();
 const black=material('#141619',.43),steel=material('#15171a',.35,.5),rubber=material('#0b0c0e',.78),gray=material('#3f4347',.62);
 const grainMap=grain(7);grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;grainMap.repeat.set(5,5);
 const desktopMat=new THREE.MeshStandardMaterial({color:'#15181b',roughness:.72,bumpMap:grainMap,bumpScale:.0003});
 // Steel lift frame, tapered flat feet, three-section telescoping columns, magnetic rear trough.
 const desk=new THREE.Group();
 desk.add(round([1.5,.022,.7],.006,steel,[0,TOP-.012,0]));
 desk.add(round([1.485,.003,.685],.004,desktopMat,[0,TOP+.001,0]));
 for(const x of [-.635,.635]){
  const foot=new THREE.Shape();foot.moveTo(-.042,-.34);foot.lineTo(.042,-.34);foot.lineTo(.048,.31);foot.quadraticCurveTo(.05,.345,.03,.35);foot.lineTo(-.03,.35);foot.quadraticCurveTo(-.05,.345,-.048,.31);foot.closePath();
  const footGeo=new THREE.ExtrudeGeometry(foot,{depth:.025,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:3});footGeo.rotateX(-Math.PI/2);desk.add(mesh(footGeo,steel,x,.018,0));
  for(const [width,depth,bottom,height] of [[.105,.085,.042,.31],[.092,.073,.31,.29],[.081,.064,.58,TOP-.595]])desk.add(round([width,height,depth],.003,steel,[x,bottom+height/2,-.055]));
  desk.add(round([.09,.035,.57],.003,steel,[x,TOP-.05,-.015]));
  for(const z of [-.285,.28])desk.add(cyl(.019,.009,rubber,[x,.009,z]));
 }
 desk.add(round([1.18,.085,.095],.005,black,[0,TOP-.075,-.1]));
 desk.add(round([1.43,.1,.12],.005,black,[0,TOP-.065,-.255]));
 desk.add(round([1.44,.003,.095],.002,black,[0,TOP-.014,-.3]));
 // stitched front edge of the leatherette mat, red panel ends and control strip
 const stitches=new THREE.Group();
 for(let i=0;i<190;i++)stitches.add(round([.0035,.0005,.0007],.0002,gray,[-.735+i*.00775,TOP+.0035,.331]));
 desk.add(stitches);
 desk.add(round([.192,.014,.016],.003,black,[.592,TOP-.012,.356]));
 desk.add(plane(.14,.009,text('▲  ▼   1  2  3   85.0','#a6a9ab'),[.592,TOP-.013,.365]));
 desk.add(plane(.092,.009,text('SECRET LAB','#5d6063'),[-.635,TOP-.004,.352]));
 desk.position.set(.78,0,-.805);desk.rotation.y=-Math.PI/2;root.add(item(desk,'Secretlab MAGNUS Pro Desk'));

 return root;
}

export async function build(ctx:BuildContext){
 const root=new THREE.Group();
 const black=material('#141619',.43),steel=material('#15171a',.35,.5),rubber=material('#0b0c0e',.78),silver=material('#a4a8ac',.24,.8),gray=material('#3f4347',.62),light=material('#b4b6b7',.45),white=material('#e8e7df',.45);
 function put(g:THREE.Group,name:string,x:number,y:number,z:number,rot=0){g.position.set(.78-z,TOP+y,-.805+x);g.rotation.y=-Math.PI/2+rot;root.add(item(g,name));return g;}

 // LG 27UK850 monitor suspended from an articulated arm. Local +Z is the display face.
 const monitor=new THREE.Group();
 monitor.add(round([.615,.363,.037],.008,black,[0,0,-.018]));
 monitor.add(round([.574,.325,.014],.004,gray,[0,.006,-.042]));
 const screen=canvas(1024,576,g=>{
  const a=g.createLinearGradient(0,0,1024,576);a.addColorStop(0,'#343b3e');a.addColorStop(.3,'#1b2328');a.addColorStop(1,'#080e13');g.fillStyle=a;g.fillRect(0,0,1024,576);
  const r=g.createRadialGradient(60,10,0,160,40,650);r.addColorStop(0,'rgba(220,230,230,.13)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,1024,576);
  g.globalAlpha=.05;g.strokeStyle='#d1d4d5';g.lineWidth=2;for(let i=0;i<18;i++){g.beginPath();g.moveTo(400+i*11,330+i*4);g.bezierCurveTo(600,310+i*9,500,440+i*3,740,395+i*6);g.stroke();}
 });
 const screenMat=new THREE.MeshPhysicalMaterial({map:screen,color:'#a4aaae',roughness:.25,metalness:.12,clearcoat:.6,clearcoatRoughness:.18});
 monitor.add(mesh(new THREE.PlaneGeometry(.600,.3375),screenMat,0,.004,.002));
 monitor.add(plane(.018,.006,text('LG','#d8dbdc'),[0,-.176,.0025]));
 monitor.add(round([.004,.0015,.002],.0005,white,[0,-.1775,.003]));
 monitor.add(cyl(.035,.045,black,[0,-.105,-.06]));
 // Arm emerges from rear grommet; visible pivots and VESA mounting plate remain real geometry.
 monitor.add(round([.09,.09,.012],.003,black,[0,-.01,-.05]));
 monitor.add(line([[0,-.02,-.06],[-.04,-.08,-.075],[-.23,-.07,-.075],[-.3,-.18,-.09]],.02,black));
 for(const p of [[-.04,-.08,-.075],[-.23,-.07,-.075],[-.3,-.18,-.09]])monitor.add(cyl(.03,.045,black,p));
 monitor.add(line([[-.3,-.18,-.09],[-.3,-.32,-.09]],.017,steel));
 monitor.add(round([.09,.022,.1],.005,black,[-.3,-.34,-.09]));
 put(monitor,'LG 27UK850 Monitor and Articulated Arm',.14,.375,-.08);
 await ctx.checkpoint?.(root);

 // Height-adjustable notebook arm and tray, with 14-inch M1 Pro notebook.
 const laptopStand=new THREE.Group();
 const tray=new THREE.Group();tray.add(round([.28,.012,.23],.004,black,[0,0,0]));
 for(const x of [-.12,.12])tray.add(round([.018,.026,.025],.004,black,[x,.015,.109]));tray.rotation.x=.4663;laptopStand.add(tray);
 laptopStand.add(line([[0,-.015,-.04],[.020,-.080,-.20],[.075,-.10,-.354]],.018,black));
 laptopStand.add(line([[.075,-.10,-.354],[.075,-.1903,-.354]],.018,black));
 for(const p of [[.020,-.080,-.20],[.075,-.10,-.354]])laptopStand.add(cyl(.024,.040,black,p));
 laptopStand.add(round([.075,.018,.09],.004,black,[.075,-.1993,-.354]));
 put(laptopStand,'Laptop Adjustable Arm and Tray',-.2443,.2083,.095,.5857);
 await ctx.checkpoint?.(root);
 const laptop=createMacBookPro();
 // Corner fit against the adjacent LG in three cameras: notebook and tray move together.
 put(laptop,'MacBook Pro 14 inch M1 Pro',-.2443,.222854,.095,.5857);laptop.rotation.order='YXZ';laptop.rotation.x=.4663;
 await ctx.checkpoint?.(root);

 // K2 mechanical keyboard: 84 individually shaped keycaps with printed legends, red escape key.
 const keyboard=new THREE.Group();
 keyboard.add(round([.317,.020,.129],.004,steel,[0,.010,0]));
 keyboard.add(round([.305,.006,.117],.002,black,[0,.023,0]));
 const keysLight=material('#a5b1b8',.45),keysDark=material('#66747c',.5),red=material('#f84922',.5);
 const rows=[['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','del','⌂','end'],['`','1','2','3','4','5','6','7','8','9','0','−','=','⌫','pg↑'],['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\','pg↓'],['caps','A','S','D','F','G','H','J','K','L',';','\'','enter','home'],['shift','Z','X','C','V','B','N','M',',','.','/','shift','↑','end'],['ctrl','alt','⌘','space','⌘','fn','ctrl','←','↓','→']];
 const widths:number[][]=[[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1,1,1,1,1,2,1],[1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5,1],[1.7,1,1,1,1,1,1,1,1,1,1,1,2.3,1],[2.2,1,1,1,1,1,1,1,1,1,1,1.8,1,1],[1.3,1.1,1.2,6.4,1.2,1,1.3,1.5,1.5,1.5]];
 const atlas=canvas(2048,256,g=>{g.clearRect(0,0,2048,256);g.fillStyle='#e4eaed';g.textAlign='center';g.textBaseline='middle';g.font='24px Arial';let k=0;for(const row of rows)for(const label of row){const x=(k%32)*64,y=Math.floor(k/32)*64;g.fillText(label==='space'?'':label,x+32,y+30);k++;}});
 const legends:THREE.BufferGeometry[]=[];let ki=0;
 rows.forEach((row,r)=>{const total=widths[r].reduce((a,b)=>a+b,0),unit=.295/total;let x=-.1475;row.forEach((label,c)=>{const units=widths[r][c],w=unit*units-.0028,xx=x+unit*units/2,z=-.049+r*.0198;
  const key=round([w,.010,.0167],.0018,r===0&&c===0?red:(r===0||c===0||c>=row.length-2)?keysLight:keysDark,[xx,.033,z]);keyboard.add(key);
  const labelGeo=new THREE.PlaneGeometry(Math.min(w,.025),.014);labelGeo.rotateX(-Math.PI/2);labelGeo.translate(xx,.0386,z);
  const uv=labelGeo.getAttribute('uv');for(let j=0;j<uv.count;j++)uv.setXY(j,(ki%32+uv.getX(j))/32,(3-Math.floor(ki/32)+uv.getY(j))/4);legends.push(labelGeo);ki++;x+=unit*units;
 });});
 const legendGeo=mergeGeometries(legends);if(legendGeo)keyboard.add(mesh(legendGeo,new THREE.MeshBasicMaterial({map:atlas,alphaTest:.08,polygonOffset:true,polygonOffsetFactor:-1})));
 const keyboardCable=line([[-.11,.013,-.065],[-.13,.006,-.08],[-.23,.005,-.08]],.0022,black);keyboardCable.name='Keychron USB cable';keyboardCable.userData.presentation={hideIn:['gear','knolling']};keyboard.add(keyboardCable);
 put(keyboard,'Keychron K2 Mechanical Keyboard',.065,.005,.15);
 await ctx.checkpoint?.(root);

 // Detailed ergonomic shell, thumb rest and recessed metal wheels.
 const mouse=createMxMaster3();
 put(mouse,'Logitech MX Master 3 Mouse',.295,.0025,.150,-.025);
 await ctx.checkpoint?.(root);

 // Original WiiM Amp: satin aluminum shell, status line and play encoder.
 const amp=createWiiMAmp();
 put(amp,'WiiM Amp Streaming Amplifier',.10,.0025,-.102);
 await ctx.checkpoint?.(root);

 // Original Monitor Audio MASS 10 satellites (2012): 224 H × 128 W × 128 D mm.
 // The thin satin caps share the cloth neck outline, without an overhanging ledge.
 // The stable source keys remain unchanged for the catalog.
 const massProfiles=[
  [.003,.048,.049,.013],[.012,.051,.052,.015],[.038,.0575,.058,.019],
  [.074,.0625,.0625,.023],[.105,.064,.064,.024],[.133,.0635,.0635,.0235],
  [.168,.0595,.060,.020],[.199,.052,.053,.016],[.219,.0456,.0466,.0115],
  [.221,.0452,.0462,.011],
 ];
 function massProfile(y:number){
  let k=0;while(k<massProfiles.length-2&&y>massProfiles[k+1][0])k++;
  const q=THREE.MathUtils.clamp((y-massProfiles[k][0])/(massProfiles[k+1][0]-massProfiles[k][0]),0,1),out=[y];
  for(let i=1;i<=3;i++){const p0=massProfiles[Math.max(0,k-1)][i],p1=massProfiles[k][i],p2=massProfiles[k+1][i],p3=massProfiles[Math.min(massProfiles.length-1,k+2)][i];out.push(Math.min(i<3?.064:.025,.5*((2*p1)+(-p0+p2)*q+(2*p0-5*p1+4*p2-p3)*q*q+(-p0+3*p1-3*p2+p3)*q*q*q)));}
  return out;
 }
 function massOutline(w:number,d:number,r:number){
  const a=w/2,b=d/2,s=new THREE.Shape();s.moveTo(-a+r,b);s.lineTo(a-r,b);s.absarc(a-r,b-r,r,Math.PI/2,0,true);s.lineTo(a,-b+r);s.absarc(a-r,-b+r,r,0,-Math.PI/2,true);s.lineTo(-a+r,-b);s.absarc(-a+r,-b+r,r,-Math.PI/2,-Math.PI,true);s.lineTo(-a,b-r);s.absarc(-a+r,b-r,r,Math.PI,Math.PI/2,true);s.closePath();return s;
 }
 function massRing(a:number,b:number){
  const raw:THREE.Vector2[]=[],distances=[0],steps=1024;
  for(let i=0;i<=steps;i++){const t=Math.PI/2-i/steps*Math.PI*2,c=Math.cos(t),s=Math.sin(t);raw.push(new THREE.Vector2(a*Math.sign(c)*Math.pow(Math.abs(c),2/3.15),b*Math.sign(s)*Math.pow(Math.abs(s),2/3.15)));if(i)distances.push(distances[i-1]+raw[i].distanceTo(raw[i-1]));}
  const ring:THREE.Vector2[]=[];let k=0;for(let i=0;i<=128;i++){const distance=distances[steps]*i/128;while(k<steps-1&&distances[k+1]<distance)k++;ring.push(raw[k].clone().lerp(raw[k+1],(distance-distances[k])/(distances[k+1]-distances[k])));}return ring;
 }
 const massWeave=canvas(512,512,g=>{const image=g.createImageData(512,512);let seed=912;for(let y=0;y<512;y++)for(let x=0;x<512;x++){seed=(Math.imul(seed,1664525)+1013904223)|0;const warp=x%8,weft=y%8,over=(Math.floor(x/8)+Math.floor(y/8))%2,thread=over?(warp<3?31:warp>5?-22:0):(weft<3?31:weft>5?-22:0),value=128+thread+(seed>>>24)/8-16,i=(y*512+x)*4;image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255;}g.putImageData(image,0,0);});
 massWeave.colorSpace=THREE.NoColorSpace;massWeave.wrapS=massWeave.wrapT=THREE.RepeatWrapping;massWeave.repeat.set(10,4.5);
 const massColor=canvas(512,512,g=>{
  let seed=1943;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
  const coarse=Array.from({length:128*128},()=>random()*80-40),fine=Array.from({length:256*256},()=>random()*32-16);
  const noise=(values:number[],size:number,x:number,y:number)=>{const xx=x/512*size,yy=y/512*size,ix=Math.floor(xx),iy=Math.floor(yy),u=xx-ix,t=yy-iy,s=u*u*(3-2*u),v=t*t*(3-2*t),a=THREE.MathUtils.lerp(values[(iy%size)*size+ix%size],values[(iy%size)*size+(ix+1)%size],s),b=THREE.MathUtils.lerp(values[((iy+1)%size)*size+ix%size],values[((iy+1)%size)*size+(ix+1)%size],s);return THREE.MathUtils.lerp(a,b,v);};
  const image=g.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const value=240+noise(coarse,128,x,y)*1.0+noise(fine,256,x,y)*.40+(random()-.5)*8,i=(y*512+x)*4;image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255;}g.putImageData(image,0,0);
  for(let i=0;i<18000;i++){const x=random()*512,y=random()*512;g.strokeStyle=i%3?'rgba(90,90,90,.14)':'rgba(255,255,255,.20)';g.lineWidth=.4+random()*.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+(random()-.5)*3,y+1+random()*3);g.stroke();}
 });massColor.wrapS=massColor.wrapT=THREE.RepeatWrapping;massColor.repeat.set(10,4.5);massColor.userData.fiberContrast=2;
 const massRoughness=canvas(256,256,g=>{let seed=517;const image=g.createImageData(256,256);for(let i=0;i<image.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)|0;const n=238+(seed>>>24)/20;image.data[i]=image.data[i+1]=image.data[i+2]=n;image.data[i+3]=255;}g.putImageData(image,0,0);});massRoughness.colorSpace=THREE.NoColorSpace;massRoughness.wrapS=massRoughness.wrapT=THREE.RepeatWrapping;massRoughness.repeat.set(10,5);
 const massCloth=new THREE.MeshPhysicalMaterial({name:'mass-10-charcoal-cloth',color:'#343638',map:massColor,roughness:.94,roughnessMap:massRoughness,bumpMap:massWeave,bumpScale:.00030,specularIntensity:.28,sheen:.12,sheenColor:'#646666',sheenRoughness:.9});
 const brushed=canvas(256,256,g=>{let seed=83;for(let y=0;y<256;y++){seed=(Math.imul(seed,1664525)+1013904223)|0;const c=122+(seed>>>24)/22;g.fillStyle=`rgb(${c},${c},${c})`;g.fillRect(0,y,256,1);}});brushed.colorSpace=THREE.NoColorSpace;brushed.wrapS=brushed.wrapT=THREE.RepeatWrapping;brushed.repeat.set(60,60);
 const massMetal=new THREE.MeshStandardMaterial({name:'mass-10-brushed-aluminium',color:'#d1d2d2',metalness:.45,roughness:.40,envMapIntensity:1.25,bumpMap:brushed,bumpScale:.000014});
 const massRim=new THREE.MeshStandardMaterial({color:'#eeeeee',metalness:.50,roughness:.27,envMapIntensity:1.4});
 const massBottom=material('#626669',.56,.75),massGasket=material('#25272a',.9);
 const massBadge=canvas(1024,192,g=>{g.clearRect(0,0,1024,192);g.strokeStyle='#b0b4b6';g.lineWidth=9;g.beginPath();g.roundRect(10,16,1004,160,78);g.stroke();g.lineWidth=7;g.beginPath();g.ellipse(97,96,54,52,0,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(64,112);g.lineTo(82,72);g.lineTo(99,113);g.lineTo(117,73);g.lineTo(132,112);g.stroke();g.fillStyle='#b0b4b6';g.font='500 95px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('MONITOR AUDIO',580,100,790);});
 for(const [x,name] of [[-.68,'Left'],[.68,'Right']] as const){
  const speaker=new THREE.Group();
  const positions:number[]=[],uvs:number[]=[],indices:number[]=[],rows=72,segments=128;
  for(let j=0;j<=rows;j++){const y=.003+j/rows*.218,[,a,b,r]=massProfile(y),ring=massRing(a,b);for(let i=0;i<=segments;i++){positions.push(ring[i].x,y,ring[i].y);uvs.push(i/segments,(y-.003)/.218);}}
  for(let j=0;j<rows;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i;indices.push(a,a+1,a+segments+1,a+1,a+segments+2,a+segments+1);}
  const bodyGeometry=new THREE.BufferGeometry();bodyGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));bodyGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));bodyGeometry.setIndex(indices);bodyGeometry.computeVertexNormals();
  const body=mesh(bodyGeometry,massCloth);body.name='MASS 10 curved cloth enclosure';speaker.add(body);
  const endcap=(w:number,d:number,r:number,depth:number,y:number,mat:THREE.Material|THREE.Material[],name:string,outline?:THREE.Shape)=>{const geometry=new THREE.ExtrudeGeometry(outline??massOutline(w,d,r),{depth,bevelEnabled:true,bevelSize:.0004,bevelThickness:.0004,bevelSegments:3,curveSegments:16});geometry.rotateX(Math.PI/2);const cap=new THREE.Mesh(geometry,mat);cap.position.y=y;cap.castShadow=cap.receiveShadow=true;cap.name=name;speaker.add(cap);};
  endcap(.0896,.0916,.0202,.001,.2210,massGasket,'MASS 10 top cloth seam',new THREE.Shape(massRing(.0448,.0458)));
  endcap(.0896,.0916,.020,.0025,.2236,[massMetal,massRim],'MASS 10 satin aluminium top cap',new THREE.Shape(massRing(.0448,.0458)));
  endcap(.094,.096,.026,.0025,.0031,massBottom,'MASS 10 lower aluminium end cap',new THREE.Shape(massRing(.047,.048)));
  for(const xx of [-.030,.030])for(const z of [-.031,.031])speaker.add(cyl(.0045,.001,rubber,[xx,.0005,z]));
  // Small outlined Monitor Audio plaque follows the lower curved front face.
  const badge=new THREE.Group();badge.position.set(0,.020,massProfile(.020)[2]+.00075);badge.rotation.x=.22;
  badge.add(round([.032,.0064,.0007],.002,massBottom));badge.add(plane(.031,.006,massBadge,[0,0,.00045]));speaker.add(badge);
  // Manufacturer-documented rear port, fixing and concealed terminal recess.
  const port=cyl(.0125,.003,material('#08090a',.95),[0,.120,-.0625]);port.rotation.x=Math.PI/2;speaker.add(port);
  const portLip=mesh(new THREE.TorusGeometry(.013,.0011,8,48),massGasket,0,.120,-.0629);speaker.add(portLip);
  const mounting=cyl(.0033,.0012,massBottom,[0,.073,-massProfile(.073)[2]-.0005]);mounting.rotation.x=Math.PI/2;speaker.add(mounting);
  speaker.add(round([.036,.003,.012],.001,massGasket,[0,.004,-.041]));
  for(const xx of [-.009,.009]){const post=cyl(.0024,.003,massMetal,[xx,.004,-.044]);post.rotation.x=Math.PI/2;speaker.add(post);}
  const lead=line([[0,.01,-.035],[.025,-.005,-.06],[.04,-.10,-.095]],.002,black);lead.name='MASS 10 speaker lead';lead.userData.presentation={hideIn:['gear']};lead.userData.knolling={cable:{radius:.002,points:[[0,.004,-.048],[.027,-.012,-.059],[.058,-.016,-.0615],[.083,.003,-.0615],[.102,.026,-.0615]]}};speaker.add(lead);
  put(speaker,`Cambridge Audio ${name} Speaker`,x+(name==='Left'?.015:-.025),.0025,name==='Left'?0:-.105,name==='Left'?.4:-.38);
  speaker.userData.knolling={rotation:[-Math.PI/2,0,0]};
  await ctx.checkpoint?.(root);
 }

 // Circular wireless charging stand and separate AirPods charging case.
 const charger=new THREE.Group();charger.add(cyl(.042,.009,gray,[0,.0045,0]));charger.add(cyl(.039,.001,rubber,[0,.009,0]));
 charger.add(cyl(.0027,.090,silver,[0,.058,-.016]));
 const circle=new THREE.Group();circle.rotation.x=-.08;circle.position.set(0,.104,-.017);
 const disk=cyl(.034,.006,gray);disk.rotation.x=Math.PI/2;circle.add(disk);
 const diskInner=cyl(.031,.001,material('#101214',.53));diskInner.rotation.x=Math.PI/2;diskInner.position.z=.0035;circle.add(diskInner);
 const chargeMark=canvas(64,96,g=>{g.clearRect(0,0,64,96);g.fillStyle='#c3c6c6';g.beginPath();for(const [i,p] of [[0,[39,12]],[1,[18,53]],[2,[31,52]],[3,[23,83]],[4,[48,40]],[5,[34,42]]] as [number,number[]][]){if(i===0)g.moveTo(p[0],p[1]);else g.lineTo(p[0],p[1]);}g.closePath();g.fill();});circle.add(plane(.006,.009,chargeMark,[0,0,.0042]));charger.add(circle);
 charger.add(line([[0,.0023,-.031],[.018,.003,-.07],[.06,.0023,-.105]],.0018,black));
 // The charging disk is in front of the LG, not behind its screen plane.
 put(charger,'Anker PowerWave Wireless Charging Stand',.364,.0025,-.0335);
 await ctx.checkpoint?.(root);
 // AirPods 5 case rests on its back on the charging base, as in photos275/281/308.
 // A single closed, finely tessellated shell keeps the molded surface continuous.
 const airpods=new THREE.Group(),airpodsPlastic=new THREE.MeshPhysicalMaterial({name:'AirPods polished white molded plastic',color:'#f1f3ef',roughness:.19,metalness:0,clearcoat:.38,clearcoatRoughness:.16,specularIntensity:.5});
 const airpodsW=.0501,airpodsH=.0212,airpodsD=.0462,airpodsR=.0095;
 const airpodsShell=mesh(new RoundedBoxGeometry(airpodsW,airpodsH,airpodsD,16,airpodsR),airpodsPlastic,0,airpodsH/2,0);airpodsShell.name='AirPods continuous molded shell';airpods.add(airpodsShell);
 // The lid joint is a hairline at the shell surface, not a slab through the case.
 const lidCurve=new class extends THREE.Curve<THREE.Vector3>{constructor(){super();}}();
 lidCurve.getPoint=(t:number,target=new THREE.Vector3())=>{const segment=Math.min(7,Math.floor(t*8)),corner=Math.floor(segment/2),f=t===1?1:t*8-segment,center=(c:number)=>[(c===0||c===3?1:-1)*(airpodsW/2-airpodsR),(c<2?1:-1)*(airpodsH/2-airpodsR)],p=center(corner);let x:number,y:number;if(segment%2===0){const a=(corner+f)*Math.PI/2;x=p[0]+Math.cos(a)*airpodsR;y=p[1]+Math.sin(a)*airpodsR;}else{const a=(corner+1)*Math.PI/2,q=center((corner+1)%4);x=THREE.MathUtils.lerp(p[0]+Math.cos(a)*airpodsR,q[0]+Math.cos(a)*airpodsR,f);y=THREE.MathUtils.lerp(p[1]+Math.sin(a)*airpodsR,q[1]+Math.sin(a)*airpodsR,f);}return target.set(x,y+airpodsH/2,-.0108);};
 const lidJoint=mesh(new THREE.TubeGeometry(lidCurve,384,.000055,6,true),material('#848b8b',.71));lidJoint.name='AirPods fine recessed lid seam';
 // Keep the invisible underside of the hairline inside the contact plane.
 const seamPositions=lidJoint.geometry.getAttribute('position');for(let i=0;i<seamPositions.count;i++)if(seamPositions.getY(i)<.00002)seamPositions.setY(i,.00002);seamPositions.needsUpdate=true;lidJoint.geometry.computeVertexNormals();airpods.add(lidJoint);
 const portShape=new THREE.Shape();portShape.moveTo(-.00245,-.00105);portShape.lineTo(.00245,-.00105);portShape.absarc(.00245,0,.00105,-Math.PI/2,Math.PI/2,false);portShape.lineTo(-.00245,.00105);portShape.absarc(-.00245,0,.00105,Math.PI/2,Math.PI*1.5,false);portShape.closePath();
 const chargingPort=mesh(new THREE.ShapeGeometry(portShape,16),material('#303536',.69),0,airpodsH/2,airpodsD/2+.000018);chargingPort.name='AirPods USB-C charging opening';airpods.add(chargingPort);
 const portTongue=mesh(new RoundedBoxGeometry(.0048,.00045,.00010,5,.00010),material('#9b9f9f',.43,.25),0,airpodsH/2,airpodsD/2+.000022);portTongue.name='AirPods charging port tongue';airpods.add(portTongue);
 const statusLens=mesh(new THREE.SphereGeometry(1,24,12),material('#8caa75',.3),0,airpodsH+.000018,.0018);statusLens.scale.set(.00037,.000055,.00037);statusLens.name='AirPods status indicator lens';airpods.add(statusLens);
 airpods.userData.model={manufacturer:'Apple',model:'AirPods 5 charging case',dimensions:[airpodsW,airpodsH,airpodsD],pose:'resting on back'};
 put(airpods,'Apple AirPods Charging Case',.364,.012,-.0225);
 await ctx.checkpoint?.(root);

 // Photo-matched white RG35XX Plus; rear shell rests on the desktop.
 const game=createRg35xxPlus();
 put(game,'White Pocket Game Console',.253,.0025,-.095,-.02);
 await ctx.checkpoint?.(root);

 // Snake plant in a patterned dark pot and wooden cross-foot stand; leaves have curled outlines.
 const plant=new THREE.Group(),potmat=material('#41484b',.8),soil=material('#2a2621',.96),wood=material('#bf8c53',.65);
 plant.add(cyl(.042,.073,potmat,[0,.089,0],.035));plant.add(cyl(.036,.003,soil,[0,.126,0]));
 for(let row=0;row<6;row++)for(let c=0;c<24;c++){const a=c/24*Math.PI*2+(row%2)*.13;plant.add(mesh(new THREE.SphereGeometry(.0013,5,4),potmat,Math.sin(a)*(.037+row*.0008),.058+row*.009,Math.cos(a)*(.037+row*.0008)));}
 for(const a of [0,Math.PI/2]){const leg=round([.104,.055,.009],.003,wood,[0,.028,0]);leg.rotation.y=a;plant.add(leg);}
 const leafTex=canvas(256,512,g=>{g.fillStyle='#547d50';g.fillRect(0,0,256,512);g.fillStyle='#b3b96d';g.fillRect(0,0,18,512);g.fillRect(238,0,18,512);g.strokeStyle='#b5c396';g.lineWidth=12;for(let i=-4;i<26;i++){g.beginPath();g.moveTo(0,i*25);g.lineTo(256,i*25+40);g.stroke();}g.strokeStyle='#274c39';g.lineWidth=5;for(let i=-4;i<26;i++){g.beginPath();g.moveTo(0,i*25+15);g.lineTo(256,i*25+55);g.stroke();}});
 const leafMat=new THREE.MeshStandardMaterial({map:leafTex,color:'#739c78',roughness:.72,side:THREE.DoubleSide});
 for(let k=0;k<9;k++){
  const a=k*2.399,h=.12+(k%4)*.025,ww=.019+(k%3)*.004,pts:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let r=0;r<=14;r++){const t=r/14,w=ww*Math.sin(Math.PI*Math.pow(t,.75));const rr=.01+.025*t*t;for(let c=0;c<3;c++){const ss=c-1;pts.push(Math.sin(a)*rr+Math.cos(a)*w*ss,.123+t*h,Math.cos(a)*rr-Math.sin(a)*w*ss+.004*(1-ss*ss));uv.push(c/2,t);}}
  for(let r=0;r<14;r++)for(let c=0;c<2;c++){const a0=r*3+c;idx.push(a0,a0+1,a0+4,a0,a0+4,a0+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();plant.add(mesh(g,leafMat));
 }
 plant.scale.y=.76;put(plant,'Snake Plant in Textured Pot and Wooden Stand',.517,.005,-.145);
 await ctx.checkpoint?.(root);

 // Rainbow-striped ceramic coaster, with a white glazed rim and cork underside.
 const coaster=new THREE.Group();coaster.add(round([.098,.004,.098],.004,material('#9c7855',.96),[0,.002,0]));
 coaster.add(round([.101,.004,.101],.003,white,[0,.005,0]));
 const rainbow=canvas(512,512,g=>{g.fillStyle='#f0eee5';g.fillRect(0,0,512,512);const colors=['#267aaf','#68b5d1','#aed16d','#d93d35','#d93d35','#e78d39','#e78d39','#d93d35','#d93d35','#aed16d','#68b5d1','#267aaf'];colors.forEach((c,i)=>{g.fillStyle=c;g.fillRect(12,24+i*39.7,488,24);});});
 coaster.add(plane(.097,.097,rainbow,[0,.0072,0],-Math.PI/2));put(coaster,'Rainbow Stripe Ceramic Coaster',.54,.005,.15);
 await ctx.checkpoint?.(root);

 const reader=new THREE.Group();reader.add(round([.119,.008,.16],.006,black,[0,.004,0]));
 const readerMap=canvas(384,512,g=>{g.fillStyle='#c5c8c0';g.fillRect(0,0,384,512);g.strokeStyle='#364348';g.lineWidth=5;for(let k=0;k<70;k++){const a=k*2.399;g.beginPath();g.moveTo(192,256);g.lineTo(192+Math.sin(a)*(90+k%60),256+Math.cos(a)*(140+k%80));g.stroke();}g.fillStyle='#45585b';g.font='20px serif';g.textAlign='center';g.fillText('KINDLE',192,480);});
 reader.add(plane(.101,.139,readerMap,[0,.0082,-.002],-Math.PI/2));put(reader,'Kindle E Reader',-.63,.005,.16,-.08);
 await ctx.checkpoint?.(root);

 // Subwoofer and flat electronics enclosure under desk; neither is a generic RoomPlan bound.
 const sub=new THREE.Group();sub.add(round([.23,.225,.25],.012,black,[0,.13,0]));sub.add(round([.216,.20,.003],.008,gray,[0,.135,.127]));
 const grill=canvas(128,128,g=>{g.fillStyle='#303335';g.fillRect(0,0,128,128);g.fillStyle='#16191c';for(let y=0;y<128;y+=5)for(let x=0;x<128;x+=5){g.beginPath();g.arc(x+(y%2)*2,y,1.1,0,Math.PI*2);g.fill();}});const gm=new THREE.MeshStandardMaterial({map:grill,color:'#505456',roughness:.8});sub.add(mesh(new THREE.PlaneGeometry(.205,.19),gm,0,.132,.129));
 for(const x of [-.08,.08])for(const z of [-.08,.08])sub.add(cyl(.012,.016,rubber,[x,.008,z]));sub.position.set(.92,0,-1.275);sub.rotation.y=-Math.PI/2;root.add(item(sub,'Cambridge Minx X201 Subwoofer'));
 await ctx.checkpoint?.(root);
 const box=new THREE.Group();box.add(round([.105,.28,.24],.009,black,[0,.14,0]));box.add(line([[0,.12,-.12],[.03,.03,-.17],[.13,.03,-.18]],.003,black));box.position.set(.98,0,-.245);box.rotation.y=-Math.PI/2;root.add(item(box,'Under Desk Electronics Enclosure'));
 await ctx.checkpoint?.(root);
 // Cable bundles are deliberately excluded from the separate object inventory.
 const cables=new THREE.Group();cables.name='workstation-cables';cables.userData.physics={type:'none'};
 cables.add(line([[.97,.84,-1.27],[1.025,.70,-1.26],[1.03,.32,-1.20],[1.035,.07,-1.29],[.98,.03,-1.35]],.003,black));
 cables.add(line([[1.03,.79,-.44],[1.04,.58,-.42],[1.045,.27,-.39],[1.02,.10,-.31]],.0025,black));root.add(cables);
 await ctx.checkpoint?.(root);
 return root;
}
