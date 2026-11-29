import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createBrowserClockTexture } from '../browser-clock';

/** Nest Hub 2nd gen,177.4×120.4×69.5mm, floorY0/front+Z.
 * The passed live texture is retained, so every shared snapshot updates too. */
function roundedPanel(w:number,h:number,t:number,r:number){
 const bevel=Math.min(.00025,t*.18),a=w/2-bevel,b=h/2-bevel,rr=r-bevel,s=new THREE.Shape();s.moveTo(-a+rr,-b);s.lineTo(a-rr,-b);s.quadraticCurveTo(a,-b,a,-b+rr);s.lineTo(a,b-rr);s.quadraticCurveTo(a,b,a-rr,b);s.lineTo(-a+rr,b);s.quadraticCurveTo(-a,b,-a,b-rr);s.lineTo(-a,-b+rr);s.quadraticCurveTo(-a,-b,-a+rr,-b);s.closePath();const depth=t-2*bevel,g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:20});g.translate(0,0,-depth/2);return g;
}

export function createNestHub(clockTexture?:THREE.Texture):THREE.Group {
 const root=new THREE.Group();root.name='Nest Hub second-generation detailed model';
 const white=new THREE.MeshStandardMaterial({color:'#e2e3df',roughness:.5}),dark=new THREE.MeshStandardMaterial({color:'#313737',roughness:.8});
 function add(g:THREE.BufferGeometry,m:THREE.Material,name:string,p:[number,number,number],parent=root){const o=new THREE.Mesh(g,m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function box(s:[number,number,number],r:number,m:THREE.Material,name:string,p:[number,number,number],parent=root){return add(new RoundedBoxGeometry(...s,4,Math.min(r,...s.map(v=>v*.45))),m,name,p,parent);}
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;ctx.fillStyle='#a2a6a2';ctx.fillRect(0,0,128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const thread=(Math.sin(x*Math.PI/4)*Math.sin(y*Math.PI/4)>0?1:-1),n=Math.sin(x*13+y*71)*2;ctx.fillStyle=`rgb(${159+thread*5+n},${164+thread*5+n},${160+thread*5+n})`;ctx.fillRect(x,y,1,1);}const weave=new THREE.CanvasTexture(c);weave.colorSpace=THREE.SRGBColorSpace;weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(7,3);weave.anisotropy=8;const fabric=new THREE.MeshStandardMaterial({map:weave,bumpMap:weave,bumpScale:.00010,roughness:.95});
 const vertices:number[]=[],uvs:number[]=[],indices:number[]=[],layers=[[0,.102,.050,-.006],[.002,.110,.058,-.004],[.007,.113,.061,-.0035],[.040,.105,.055,-.006],[.061,.095,.055,-.009],[.067,.089,.052,-.010]],segments=96;
 layers.forEach(([y,w,d,z],row)=>{for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2,co=Math.cos(a),si=Math.sin(a);vertices.push(Math.sign(co)*Math.pow(Math.abs(co),.56)*w/2,y,z+Math.sign(si)*Math.pow(Math.abs(si),.56)*d/2);uvs.push(i/segments,row/(layers.length-1));if(row&&i<segments){const p=(row-1)*(segments+1)+i,q=p+segments+1;indices.push(p,q,p+1,p+1,q,q+1);}}});const cap=vertices.length/3,last=(layers.length-1)*(segments+1);vertices.push(0,.067,-.010);uvs.push(.5,.5);for(let i=0;i<segments;i++)indices.push(cap,last+i+1,last+i);const shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));shell.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));shell.setIndex(indices);shell.computeVertexNormals();add(shell,fabric,'Nest woven tapered speaker base',[0,0,0]);box([.102,.0012,.050],.012,dark,'Nest anti-slip rubber sole',[0,.0006,-.006]);
 const display=new THREE.Group();display.name='Nest floating display assembly';display.position.set(0,.0657,.0191);display.rotation.x=-.18;root.add(display);
 add(roundedPanel(.1774,.111,.0062,.0085),white,'Nest rounded floating white display',[0,0,0],display);
 add(roundedPanel(.1738,.108,.0012,.0075),new THREE.MeshStandardMaterial({color:'#eeefea',roughness:.44}),'Nest edge-to-edge front bezel',[0,0,.0034],display);
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(.154,.0902),new THREE.MeshBasicMaterial({map:clockTexture??createBrowserClockTexture(),toneMapped:false}));screen.name='Nest live browser-local clock display';screen.position.set(0,-.0009,.0041);display.add(screen);
 for(const x of[-.061,0,.061]){const sensor=add(new THREE.CircleGeometry(x===0?.0009:.00035,20),new THREE.MeshStandardMaterial({color:x===0?'#888e8c':'#5d6661',roughness:.6}),'Nest microphone or ambient light aperture',[x,.0504,.00405],display);sensor.castShadow=false;}
 box([.012,.0035,.0018],.0012,dark,'Nest rear microphone mute switch',[0,.046,-.0038],display);
 for(const y of[-.010,.008])box([.003,.012,.003],.001,white,'Nest rear volume button',[.0855,y,-.0035],display);
 const port=add(new THREE.CylinderGeometry(.0033,.0033,.0012,32),dark,'Nest rear DC power socket',[0,.015,-.0363]);port.rotation.x=Math.PI/2;
 root.userData.model={manufacturer:'Google',model:'Nest Hub (2nd gen)',dimensions:[.1774,.1204,.0695],liveClock:true};
 root.userData.knolling={rotation:[-Math.PI/2,0,0]};return root;
}
