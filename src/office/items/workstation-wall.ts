import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { item,type BuildContext } from '../context';

/** Under-desk graphic and electrical details measured in posed photos 198/200/201.
 * Sticker-board graphic rectified from photo198; plane fitted to east wall. Photo198
 * rays put its bottom 8–10cm beyond RoomPlan's wall, so floor contact is preserved
 * and the object's exact lean is approximate rather than reproducing that drift. */
function mat(color:string,roughness=.6,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function mesh(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;}
function box(w:number,h:number,d:number,m:THREE.Material,x=0,y=0,z=0,r=.002){return mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.00001,h/2-.00001,d/2-.00001)),m,x,y,z);}
function cable(points:number[][],r:number,m:THREE.Material){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),40,r,8),m);}
export async function build(ctx:BuildContext){
 const root=new THREE.Group(),cream=mat('#e0dfd4',.45),white=mat('#f0eee3',.4),dark=mat('#363535',.7),silver=mat('#9ca0a2',.25,.8);
 const map=await new THREE.TextureLoader().loadAsync('/office/workstation/sticker-board.webp');map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 const board=new THREE.Group();board.add(box(.42,.48,.006,mat('#cbc9bb'),0,.24,0));
 board.add(mesh(new THREE.PlaneGeometry(.416,.476),new THREE.MeshStandardMaterial({map,roughness:.46}),0,.24,.0031));
 board.position.set(1.046,.012,-.85);board.rotation.set(.025,-Math.PI/2,0,'YXZ');root.add(item(board,'Sticker Covered Punk Rock Board'));
 await ctx.checkpoint?.(root);
 // A two-gang switched socket and adjacent fused spur. These are fixed architectural fittings.
 const sockets=new THREE.Group();sockets.add(box(.146,.086,.008,cream,-.044,0,0),box(.086,.086,.008,cream,.074,0,0));
 for(const x of [-.08,-.012]){
  sockets.add(box(.012,.017,.0015,white,x+.018,.026,.005));
  // BS 1363 three rectangular shutter openings, in their true triangular arrangement.
  sockets.add(box(.004,.009,.001,dark,x,.008,.0048),box(.007,.004,.001,dark,x-.012,-.010,.0048),box(.007,.004,.001,dark,x+.012,-.010,.0048));
 }
 for(const x of [-.106,.018,.044,.108]){
  const screw=mesh(new THREE.CylinderGeometry(.0027,.0027,.001,16),silver,x,0,.005);screw.rotation.x=Math.PI/2;sockets.add(screw);
  sockets.add(box(.0038,.0005,.0005,dark,x,0,.0058));
 }
 sockets.add(box(.015,.011,.002,white,.074,.010,.005),box(.023,.011,.001,cream,.074,-.020,.005));
 sockets.position.set(1.055,.570,-.197);sockets.rotation.y=-Math.PI/2;
 // Fixed fittings are a single named assembly; removable plug-in objects remain independent.
 item(sockets,'UK Double Socket and Fused Spur');ctx.attachWall(1,sockets);
 await ctx.checkpoint?.(root);
 const freshener=new THREE.Group();
 freshener.add(box(.068,.112,.032,white,0,0,.016,.012));
 freshener.add(box(.061,.080,.003,cream,0,.014,.033,.01));
 const amber=new THREE.MeshPhysicalMaterial({color:'#c2b463',roughness:.28,transparent:true,opacity:.78,depthWrite:false});
 for(const x of [-.021,0,.021]){
  freshener.add(box(.018,.018,.016,amber,x,-.038,.023,.004));
  freshener.add(box(.013,.008,.014,mat('#9b8f3c'),x,-.045,.023,.002));
 }
 freshener.position.set(1.041,.559,-.277);freshener.rotation.y=-Math.PI/2;ctx.attachWall(1,item(freshener,'Plug In Air Freshener'));
 await ctx.checkpoint?.(root);
 const plug=new THREE.Group();plug.add(box(.041,.044,.030,white,0,0,.015,.009));plug.add(box(.015,.011,.012,cream,0,-.024,.012,.005));
 plug.add(cable([[0,-.021,.020],[0,-.15,.020],[-.005,-.35,.015],[-.035,-.48,.05]],.0027,cream));
 plug.position.set(1.041,.566,-.209);plug.rotation.y=-Math.PI/2;ctx.attachWall(1,item(plug,'White Mains Plug and Cable'));
 await ctx.checkpoint?.(root);
 // Short USB lead hanging from the rear tray, visible in the underside close-up.
 const usb=new THREE.Group();usb.add(cable([[0,.18,0],[.025,.12,.01],[.043,.08,.03]],.0017,mat('#282e31')));usb.add(box(.008,.012,.015,mat('#282e31'),.043,.074,.03,.002));usb.add(box(.004,.002,.006,silver,.043,.069,.034,.001));usb.position.set(1.02,.57,-.13);usb.rotation.y=-Math.PI/2;usb.userData.physics={type:'none'};ctx.attachWall(1,usb);
 await ctx.checkpoint?.(root);
 return root;
}
