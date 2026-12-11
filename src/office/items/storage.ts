import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { item, type BuildContext } from '../context';
import { officeBooks } from '../../book-catalog';

export type V=[number,number,number];
export const CABINET_TOP=.84;
export const CABINET_Z=-.675;
export const HALF_W=.91;
export const rng=(seed:number)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const materialCache=new Map<string,THREE.MeshStandardMaterial>();
export function material(color:string,roughness=.54,metalness=0){const key=`${color},${roughness},${metalness}`;let m=materialCache.get(key);if(!m){m=new THREE.MeshStandardMaterial({color,roughness,metalness});materialCache.set(key,m);}return m;}
export function canvasTexture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
export function woodMaterial(dark=false){const rand=rng(337);const t=canvasTexture(1024,512,c=>{c.fillStyle=dark?'#716047':'#c9b18b';c.fillRect(0,0,1024,512);for(let j=0;j<1900;j++){let y=rand()*512;const a=rand()*.11;c.strokeStyle=rand()>.4?`rgba(65,41,17,${a})`:`rgba(255,235,197,${a})`;c.lineWidth=.3+rand()*1.7;c.beginPath();c.moveTo(0,y);for(let x=0;x<=1024;x+=32)c.lineTo(x,y+Math.sin(x*.008+j)*1.2+Math.sin(x*.027+j)*.4);c.stroke();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return new THREE.MeshStandardMaterial({map:t,roughness:.61,color:dark?'#aaa395':'#f5eee2'});}
export class K{
 parts=new Map<THREE.Material,THREE.BufferGeometry[]>();
 add(g:THREE.BufferGeometry,m:THREE.Material,p:V=[0,0,0],r:V=[0,0,0]){let a=g.index?g.toNonIndexed():g;a.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));a.translate(...p);if(!a.getAttribute('uv'))a.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(a.getAttribute('position').count*2),2));a.clearGroups();const list=this.parts.get(m)??[];list.push(a);this.parts.set(m,list);return this;}
 b(m:THREE.Material,s:V,p:V,r:V=[0,0,0]){return this.add(new THREE.BoxGeometry(...s),m,p,r);}
 r(m:THREE.Material,s:V,p:V,rad=.005,r:V=[0,0,0]){return this.add(new RoundedBoxGeometry(...s,2,Math.min(rad,...s.map(v=>v*.45))),m,p,r);}
 cy(m:THREE.Material,rt:number,h:number,p:V,r:V=[0,0,0],rb=rt,seg=24){return this.add(new THREE.CylinderGeometry(rt,rb,h,seg),m,p,r);}
 sp(m:THREE.Material,s:V,p:V,r:V=[0,0,0]){const g=new THREE.SphereGeometry(1,20,12);g.scale(...s);return this.add(g,m,p,r);}
 rod(m:THREE.Material,a:V,b:V,rad:number){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);const g=new THREE.CylinderGeometry(rad,rad,d.length(),10);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...p.add(q).multiplyScalar(.5).toArray() as V);return this.add(g,m);}
 tube(m:THREE.Material,points:V[],r:number,seg=30){return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),seg,r,6,false),m);}
 lathe(m:THREE.Material,p:[number,number][],pos:V=[0,0,0],r:V=[0,0,0]){return this.add(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),40),m,pos,r);}
 shape(m:THREE.Material,pts:[number,number][],depth:number,p:V=[0,0,0],r:V=[0,0,0],bevel=.0004){const s=new THREE.Shape();s.moveTo(...pts[0]);for(const q of pts.slice(1))s.lineTo(...q);s.closePath();return this.add(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:5}),m,p,r);}
 done(name:string,pos:V=[0,0,0],rot=0,type:'static'|'dynamic'|'none'='static'){const g=new THREE.Group();for(const[m,ps]of this.parts){const a=mergeGeometries(ps,false);if(!a)throw Error('Cannot merge '+name);ps.forEach(p=>p.dispose());const mesh=new THREE.Mesh(a,m);mesh.name=`${name}:${m.type}`;mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);}g.position.set(...pos);g.rotation.y=rot;return item(g,name,type);}
}
export function west(obj:THREE.Object3D,u=0,y=0,depth=.0){obj.rotation.y=Math.PI/2;obj.position.set(-1.08+depth,y,CABINET_Z-u);return obj;}
export async function loadMap(name:string){const t=await new THREE.TextureLoader().loadAsync(name.startsWith('/')?name:'/office/storage/'+name);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
export function decal(k:K,w:number,h:number,map:THREE.Texture,p:V,r:V=[0,0,0]){return k.add(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.7,side:THREE.DoubleSide}),p,r);}
export function textMap(text:string,bg='#f0eee8',fg='#222',w=512,h=128){return canvasTexture(w,h,c=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.font=`${Math.floor(h*.38)}px Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2,w*.92);});}

/** Credenza and printer bookcase are separate furniture assemblies. Local +Z faces east. */
export async function buildFurniture(ctx:BuildContext){
 const root=new THREE.Group(),black=material('#171b1d',.63),inner=material('#111719',.83),brass=material('#b9a567',.26,.85),wood=woodMaterial();
 const k=new K();const h=.925;
 k.b(wood,[1.84,.026,.55],[0,h-.013,.275]);k.b(black,[1.82,.022,.53],[0,.185,.275]);k.b(inner,[1.82,.70,.016],[0,.54,.022]);
 // The four measured bays: south fluted door, central 2x2 cubbies, three drawers, north fluted door.
 const edges=[-.91,-.45,.05,.47,.91];
 for(const x of edges)k.b(black,[.018,.70,.53],[x,.548,.275]);
 for(const [x0,x1]of[[-.9,-.46],[.48,.9]]){
  k.b(black,[x1-x0,.70,.026],[(x0+x1)/2,.548,.537]);
  for(let x=x0+.006;x<x1;x+=.013)k.r(material('#252b2d',.53),[.008,.688,.011],[x,.548,.553],.0038);
  const x=x0<0?x1-.042:x0+.042;k.cy(brass,.011,.021,[x,.825,.573],[Math.PI/2,0,0]);k.cy(brass,.018,.006,[x,.825,.587],[Math.PI/2,0,0]);
 }
 for(let i=0;i<3;i++){const y=.19+(i+.5)*.233;k.r(black,[.405,.228,.028],[.26,y,.541],.002);k.cy(brass,.01,.023,[.26,y,.569],[Math.PI/2,0,0]);k.cy(brass,.0175,.006,[.26,y,.584],[Math.PI/2,0,0]);}
 k.b(black,[.49,.018,.52],[-.20,.548,.275]);k.b(black,[.018,.70,.52],[-.20,.548,.275]);
 for(const x of[-.84,-.26,.34,.84])for(const z of[.09,.47])k.cy(brass,.011,.17,[x,.085,z],[0,0,0],.014);
 const credenza=k.done('Oak-topped fluted credenza');credenza.scale.set(1,CABINET_TOP/.925,.40/.55);root.add(west(credenza));
 await ctx.checkpoint?.(root);
 // Open steel bookcase with rounded weathered-wood shelves, same surface datum.
 const shelf=new K(),oldwood=new THREE.MeshStandardMaterial({map:await loadMap('shelf-grain.webp'),color:'#c0b59f',roughness:.72});for(const y of[.035,.335,.89])shelf.r(oldwood,[.57,.026,.43],[0,y,.215],.025);
 for(const x of[-.269,.269])for(const z of[.029,.403])shelf.b(black,[.022,.91,.022],[x,.455,z]);
 shelf.b(black,[.54,.018,.02],[0,.53,.029]);const bookcase=shelf.done('Printer steel and rustic oak bookshelf');bookcase.scale.set(1,.76/.903,1.10);root.add(west(bookcase,-1.205));
 return root;
}
export async function build(ctx:BuildContext){
 const root=new THREE.Group();
 // Distinct books, photographed spines, catalog cover artwork and individual page blocks.
 // Explicit spine indices keep each photograph attached to its book when the order changes.
 // Photo 10 contains two yellow spines; split its UVs and the original combined width.
 const books: readonly [name:string,width:number,height:number,color:string,spine:number,crop?:readonly [offset:number,width:number]][]=[
  ['To Infinity and Beyond!',.035,.375,'#b5cb70',0],
  ['Alternative Movie Posters',.026,.34,'#c8ad85',1],
  ['Artitude',.041,.35,'#25282c',2],
  ['The History of Bond',.025,.322,'#1d2531',3],
  ['The Antler Boy',.024,.324,'#e9e5da',4],
  ['Draplin Design Co.',.045,.322,'#20282d',5],
  ['Logos That Last',.032,.32,'#d96430',6],
  ['Threadless',.026,.31,'#294359',7],
  ['Steve Jobs',.061,.301,'#e9e6da',8],
  ['Hardboiled Web Design',.027,.282,'#47413b',9],
  ['A Practical Guide to Designing',.023,.282,'#dccb42',10,[0,.68]],
  ['10 Years of Daily Drawings',.011,.282,'#dccb42',10,[.68,.32]],
  ['Above the Fold',.027,.273,'#253d49',11],
  ['Rework',.024,.272,'#b9b9b4',12],
  ['Remote',.026,.267,'#e6e1d4',13],
  ['1000 Days of Drawing',.024,.267,'#2c596e',14],
  ['Another 1000 Days',.024,.267,'#be4c65',15],
  ['This Is For Everyone',.032,.27,'#a5c9b5',16],
  ['A City on Mars',.034,.27,'#243642',17],
 ];
 const total=books.reduce((a,b)=>a+b[1],0);let x=-total/2;
 for(let i=0;i<books.length;i++){
  const[name,w,bh,color,spine,crop]=books[i],b=new K();
  b.b(material('#d8d2bf',.93),[w-.003,bh-.006,.20],[0,bh/2,.235]);
  for(const xx of[-w/2,w/2])b.b(material(color,.75),[.0018,bh,.209],[xx,bh/2,.235]);
  b.r(material(color,.7),[w,bh,.004],[0,bh/2,.341],.001);
  const [map,cover]=await Promise.all([loadMap(`book-${String(spine).padStart(2,'0')}.webp`),loadMap(officeBooks[name].cover)]);
  if(crop){map.offset.x=crop[0];map.repeat.x=crop[1];}
  decal(b,w*.98,bh*.98,map,[0,bh/2,.344]);
  decal(b,.209,bh,cover,[w/2+.0012,bh/2,.235],[0,Math.PI/2,0]);
  // The front cover is on local +X; lay that face upward in every arrangement.
  const g=b.done(name);g.userData.knolling={category:'Books',rotation:[0,0,Math.PI/2]};g.rotation.z=i<2?.045:0;
  root.add(west(g,-1.205+x+w/2,.294));x+=w;
  await ctx.checkpoint?.(root);
 }
 return root;
}
