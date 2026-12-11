import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import scan from './measurements.json';
import { wallShape,wallMatrix, type WallDef } from '../runtime/walls';
import { box,mesh,place,lathe,tube } from '../runtime/helpers';
import { item } from './context';
import { prepareOfficeRealityPanes } from '../environment';

const H=2.385;
const mat=(color:THREE.ColorRepresentation,roughness=.65,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
async function texture(url:string,repeat?:[number,number],color=true){const t=await new THREE.TextureLoader().loadAsync(url);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);}return t;}
function cyl(r:number,h:number,p:[number,number,number],m:THREE.Material){return place(mesh(new THREE.CylinderGeometry(r,r,h,32),m),p);}
function rounded(size:[number,number,number],p:[number,number,number],r:number,m:THREE.Material){return place(mesh(new RoundedBoxGeometry(...size,3,r),m),p);}

/** The measured room is drawable without fetching any textures or furniture. */
export function buildRoomBox(){
 const cream=mat('#dedbd2',.91),white=mat('#efefea',.48);
 const floor=box([2.1796,.08,3.2914],[0,-.04,0],mat('#bbb7ab',1));floor.name='floor';
 const ceiling=box([2.30,.09,3.43],[0,H+.045,0],mat('#e9e7e0',.98));ceiling.name='ceiling';ceiling.userData.sunOccluder=true;
 const names=['west','east','north','south'];
 const walls=scan.walls.map((w,i)=>{
  const def:WallDef={name:names[i],origin:new THREE.Vector3(...w.origin),u:new THREE.Vector3(...w.u),n:new THREE.Vector3(...w.n),length:w.length,thickness:.12,openings:w.openings.map(o=>({kind:'rect' as const,u0:o.u0,u1:o.u1,v0:o.v0,v1:o.v1})),panels:[],height:H,crown:false,ext:[.06,.06]};
  const g=new THREE.Group();g.name='wall-'+names[i];const geo=new THREE.ExtrudeGeometry(wallShape(def),{depth:.12,bevelEnabled:false});geo.translate(0,0,-.12);const slab=mesh(geo,cream,'slab');slab.applyMatrix4(wallMatrix(def));slab.userData.sunOccluder=true;g.add(slab);
  const segments:iRange[]=[];let a=0;for(const op of w.openings.filter(o=>o.kind==='door')){segments.push([a,op.u0-.06]);a=op.u1+.06;}segments.push([a,w.length]);
  for(const [a,b] of segments){if(b<a)continue;for(const [height,y,depth]of [[.09,.045,.016],[.009,.094,.012]]as const){const trim=box([b-a,height,depth],[(a+b)/2,y,depth/2],white);trim.applyMatrix4(wallMatrix(def));trim.name='baseboard';g.add(trim);}}
  return {def,group:g};
 });
 const pendant=new THREE.Group();
 const lx=.012,lz=.27;
 const lights=new THREE.Group();RectAreaLightUniformsLib.init();
 lights.add(new THREE.HemisphereLight('#bbc6d2','#e6dece',1.4));
 const daylight=new THREE.RectAreaLight('#e8f0ff',8,1.06,1.1);daylight.name='office-window-daylight';daylight.position.set(-.048,1.58,-1.57);daylight.lookAt(.0,1.0,.4);lights.add(daylight);
 const sun=new THREE.DirectionalLight('#ffe3b7',2.8);sun.name='office-sun';sun.target.name='office-sun-target';sun.position.set(1.2,2.6,-6);sun.target.position.set(-.55,1.2,1.0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-2.5,right:2.5,top:2.5,bottom:-2.5,near:.2,far:10});sun.shadow.normalBias=.008;sun.shadow.bias=-.0002;sun.shadow.radius=4;lights.add(sun,sun.target);
 const overhead=new THREE.SpotLight('#fff1d7',1.8,5,1.3,1,2);overhead.position.set(lx,2.12,lz);overhead.target.position.set(0,0,.27);overhead.castShadow=true;overhead.shadow.mapSize.set(1024,1024);overhead.shadow.normalBias=.01;lights.add(overhead,overhead.target);
 return {floor,ceiling,walls,lights,pendant};
}

/** Upgrade the already visible box with architectural details and textures. */
export async function buildShell(shell:ReturnType<typeof buildRoomBox>,checkpoint?:()=>Promise<void>){
 const {floor,walls,pendant}=shell;
 const white=mat('#efefea',.48),oak=mat('#fff5dd',.62),black=mat('#151717',.86),rubber=mat('#25292a',.95),chrome=mat('#a8aeb1',.22,.9);
 const [oakMap,oakNor,carpetMap,carpetNor,realityLU,realityLL,realityRU,realityRL]=await Promise.all([
 texture('/textures/oak_diff.webp',[1.8,.45]),texture('/textures/oak_nor.jpg',[1.8,.45],false),
 texture('/textures/carpet_diff.webp',[1.9,1.9]),texture('/textures/carpet_nor.jpg',[1.9,1.9],false),
 texture('/office/window/reality-left-upper.webp'),texture('/office/window/reality-left-lower.webp'),texture('/office/window/reality-right-upper.webp'),texture('/office/window/reality-right-lower.webp')]);
 const realityMaps=new Map([['window-glass-left-upper',realityLU],['window-glass-left-lower',realityLL],['window-glass-right-upper',realityRU],['window-glass-right-lower',realityRL]]);
 oak.map=oakMap;oak.normalMap=oakNor;oak.normalScale.set(.16,.16);
 const floorMat=floor.material as THREE.MeshStandardMaterial;
 floorMat.map=carpetMap;floorMat.normalMap=carpetNor;floorMat.normalScale.set(.22,.22);floorMat.needsUpdate=true;
 // Full-height oak acoustic slats: discrete faces and black felt gaps, measured 40 mm pitch.
 const slats=new THREE.Group();slats.name='wall-east-oak-slats';slats.add(box([.012,H,3.291],[1.079,H/2,0],black));
 const slatGeo=new THREE.BoxGeometry(.018,H,.0275);const inst=new THREE.InstancedMesh(slatGeo,oak,83);inst.castShadow=true;inst.receiveShadow=true;
 for(let i=0;i<83;i++){const z=-1.6457+.017+i*.04;inst.setMatrixAt(i,new THREE.Matrix4().makeTranslation(1.064,H/2,z));}slats.add(inst);walls[1].group.add(slats);
 await checkpoint?.();
 // Recessed uPVC casement, glazing gaskets, four separately framed panes.
 const win=new THREE.Group();win.name='window-casement';win.userData.sunOccluder=true;const x=-.0485,y=1.556,z=-1.755;const w=1.141,h=1.190;
 // The glazing is recessed behind the reveal; the narrow lower rail belongs
 // behind the display board, and must not become a second projecting sill.
 win.add(box([w+.048,.038,.04],[x,.949,z+.007],white));
 for(const xx of [x-w/2+.025,x+w/2-.025])win.add(rounded([.05,h,.065],[xx,y,z],.004,white));
 for(const yy of [y-h/2+.027,y+h/2-.027])win.add(rounded([w,.055,.065],[x,yy,z],.004,white));
 // Photo0,234 and293 place the transom around1.59m above the floor.
 const crossbarY=1.588;
 // Keep the cross-members behind the raised sash beads. Their old front plane
 // projected into the keyboard's rear row on the sill.
 const mullion=rounded([.055,h,.072],[x,y,z-.01],.004,white);mullion.name='window-center-mullion';win.add(mullion);
 const transom=rounded([w,.052,.072],[x,crossbarY,z-.01],.003,white);transom.name='window-transom';win.add(transom);
 for(let side=0;side<2;side++)for(let row=0;row<2;row++){
  const bottom=row?crossbarY+.026:1.016,top=row?2.096:crossbarY-.026;
  const pw=(w-.15)/2,ph=top-bottom,cx=x+(side?1:-1)*(w/4-.008),cy=(bottom+top)/2;
  const edge=box([pw+.022,ph+.022,.012],[cx,cy,z-.005],rubber);edge.castShadow=false;win.add(edge); // Photographic backdrop must not occlude incoming daylight.
  const exteriorMap=side?(row?realityRU:realityRL):(row?realityLU:realityLL);
  const outside=place(mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:exteriorMap,color:'#ffffff',toneMapped:false})),[cx,cy,z+.004]);outside.name=`window-glass-${side?'right':'left'}-${row?'upper':'lower'}`;outside.castShadow=false;outside.receiveShadow=false;outside.userData.noMerge=true;win.add(outside);
  // Raised sash rails and fine glazing beads form straight, continuous corners.
  // The exterior images contain glass only, never a second photographed frame.
  for(const ex of [-1,1])win.add(rounded([.018,ph+.008,.022],[cx+ex*(pw/2-.005),cy,z+.016],.002,white));
  for(const ey of [-1,1])win.add(rounded([pw+.008,.018,.022],[cx,cy+ey*(ph/2-.005),z+.016],.002,white));
  for(const ex of [-1,1])win.add(box([.006,ph-.026,.008],[cx+ex*(pw/2-.017),cy,z+.014],rubber));
  for(const ey of [-1,1])win.add(box([pw-.026,.006,.008],[cx,cy+ey*(ph/2-.017),z+.014],rubber));
 }
 const handle=new THREE.Group();handle.add(rounded([.018,.13,.024],[0,0,0],.008,black));handle.add(cyl(.017,.02,[0,.053,0],black).rotateX(Math.PI/2));handle.position.set(x+.028,crossbarY-.055,z+.055);win.add(handle);
 // The board sits mostly inside the reveal. Its room-side edge is behind the
 // desktop end, rather than projecting across the laptop side of the desk.
 const sill=rounded([1.25,.034,.16],[x,.944,-1.67],.005,white);
 sill.name='window-sill';win.add(sill);
 prepareOfficeRealityPanes(win,realityMaps);
 walls[2].group.add(win);
 await checkpoint?.();
 // Roman blind: fabric drop, stacked soft folds and beaded lift chain.
 const blind=new THREE.Group();blind.name='window-roman-blind';blind.userData.sunOccluder=true;const blindCanvas=document.createElement('canvas');blindCanvas.width=blindCanvas.height=256;const bc=blindCanvas.getContext('2d')!;bc.fillStyle='#918c80';bc.fillRect(0,0,256,256);
 let seed=77;for(let i=0;i<18000;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const px=seed>>>24;seed=(Math.imul(seed,1664525)+1013904223)|0;const py=seed>>>24;bc.fillStyle=i%2?'rgba(255,255,255,.045)':'rgba(30,25,20,.04)';bc.fillRect(px,py,1,1);}
 for(let y=8;y<256;y+=24)for(let x=8;x<256;x+=24){bc.fillStyle='rgba(235,230,215,.17)';bc.beginPath();bc.arc(x+(y%48?0:12),y,1.5,0,Math.PI*2);bc.fill();}
 const blindMap=new THREE.CanvasTexture(blindCanvas);blindMap.colorSpace=THREE.SRGBColorSpace;blindMap.wrapS=blindMap.wrapT=THREE.RepeatWrapping;blindMap.repeat.set(4,.8);blindMap.anisotropy=8;
 const blindMat=new THREE.MeshPhysicalMaterial({map:blindMap,roughness:.99,sheen:.2,sheenRoughness:1});
 // Fitted inside the reveal: source234/293 rays place the lower edge at1.875m
 // at this depth. Keep the measured opening's white header and jambs visible.
 blind.add(box([1.10,.265,.02],[x,2.0075,-1.685],blindMat));
 for(let i=0;i<4;i++)blind.add(rounded([1.10,.028,.033],[x,1.889+i*.034,-1.674+i*.002],.009,blindMat));
 for(let i=0;i<34;i++){const bead=place(mesh(new THREE.SphereGeometry(.0023,6,4),white),[-.597,2.12-i*.012,-1.665]);blind.add(bead);}walls[2].group.add(blind);
 await checkpoint?.();
 // White double-panel radiator, rounded fins, top grille and thermostatic chrome valves.
 const rad=new THREE.Group();rad.add(rounded([.74,.53,.075],[-.06,.54,-1.563],.012,white));
 for(let i=0;i<25;i++)rad.add(rounded([.014,.474,.013],[-.405+i*.0287,.54,-1.517],.006,white));
 rad.add(box([.76,.018,.095],[-.06,.81,-1.559],white));
 for(let i=0;i<38;i++)rad.add(box([.008,.003,.068],[-.419+i*.019,.822,-1.56],mat('#a8aaa7',.8)));
 for(const xx of [-.48,.36]){rad.add(cyl(.012,.18,[xx,.224,-1.568],chrome));rad.add(cyl(.022,.055,[xx,.32,-1.568],chrome));}
 rad.add(cyl(.023,.052,[-.48,.371,-1.568],white));item(rad,'Panel radiator and thermostatic valves');walls[2].group.add(rad);
 await checkpoint?.();
 // Oak entry leaf with vertical stiles and five recessed plank panels.
 const door=new THREE.Group();door.name='door-oak-entry';door.userData.sunOccluder=true;const dx=-.366,doorW=.754;
 door.add(box([doorW,2.10,.038],[dx,1.052,1.672],oak));const shadow=mat('#694725',.8);
 for(let i=0;i<5;i++){const px=dx-doorW/2+.097+i*.14;door.add(box([.002,1.85,.001],[px,1.06,1.651],shadow));}
 for(const xx of [dx-.295,dx+.295])door.add(box([.0025,1.855,.003],[xx,1.054,1.641],shadow));
 for(const yy of [.127,1.981])door.add(box([.60,.003,.003],[dx,yy,1.641],shadow));
 for(const yy of [.07,2.025])door.add(box([doorW,.067,.006],[dx,yy,1.647],oak));
 for(const xx of [dx-doorW/2+.035,dx+doorW/2-.035])door.add(box([.07,2.10,.007],[xx,1.052,1.646],oak));
 // Photos82/90/324 show the lever pointing into the leaf, away from its latch edge.
 // The rose sits on the 70 mm latch stile, 35 mm in from the leaf edge.
 const doorHandle=new THREE.Group();doorHandle.name='door-handle';doorHandle.position.set(dx+doorW/2-.035,1.035,1.625);
 const lever=rounded([.11,.014,.02],[-.045,0,-.015],.006,chrome);lever.name='door-handle-lever';doorHandle.add(lever);
 const rose=cyl(.023,.012,[0,0,0],chrome);rose.rotation.x=Math.PI/2;rose.name='door-handle-rose';doorHandle.add(rose);door.add(doorHandle);
 for(const xx of [dx-doorW/2-.033,dx+doorW/2+.033])door.add(box([.065,2.185,.025],[xx,1.08,1.626],white));
 door.add(box([doorW+.13,.065,.025],[dx,2.142,1.626],white));walls[3].group.add(door);
 await checkpoint?.();
 // Ceiling pendant: spun metal shade, white interior, visible LED bulb and cord.
 const lx=.012,lz=.27;
 const shade=mesh(new THREE.LatheGeometry([new THREE.Vector2(.017,0),new THREE.Vector2(.029,-.015),new THREE.Vector2(.034,-.043),new THREE.Vector2(.065,-.055),new THREE.Vector2(.128,-.09),new THREE.Vector2(.165,-.113),new THREE.Vector2(.171,-.178),new THREE.Vector2(.173,-.183)],72),mat('#202321',.45));
 (shade.material as THREE.Material).side=THREE.DoubleSide;shade.position.set(lx,2.223,lz);shade.scale.set(.88,1,.88);pendant.add(shade);
 const inside=mesh(new THREE.LatheGeometry([new THREE.Vector2(.025,-.036),new THREE.Vector2(.062,-.058),new THREE.Vector2(.126,-.092),new THREE.Vector2(.161,-.12),new THREE.Vector2(.168,-.177)],72),white);(inside.material as THREE.Material).side=THREE.DoubleSide;inside.position.copy(shade.position);inside.scale.set(.88,1,.88);pendant.add(inside);
 pendant.add(cyl(.004,.15,[lx,2.305,lz],white));pendant.add(cyl(.045,.025,[lx,H-.012,lz],white));const bulbMat=new THREE.MeshStandardMaterial({color:'#faf9ef',roughness:.36});pendant.add(cyl(.012,.022,[lx,2.154,lz],white));
 const spiral=Array.from({length:121},(_,i)=>{const a=i/120*Math.PI*6;return new THREE.Vector3(lx+.0105*Math.cos(a),2.138-i/120*.037,lz+.0105*Math.sin(a));});
 pendant.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),120,.0032,8,false),bulbMat));
 item(pendant,'Black spun-metal pendant');
 await checkpoint?.();
 // Wall switch and outlet details belong to their walls.
 const switchPlate=rounded([.073,.073,.009],[.138,1.225,1.631],.003,white);const sw=new THREE.Group();sw.add(switchPlate,box([.018,.026,.003],[.138,1.225,1.624],white));walls[3].group.add(sw);
 await checkpoint?.();
 return shell;
}
type iRange=[number,number];
