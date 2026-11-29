import * as THREE from 'three';

type P=[number,number,number];

/** Existing LEGO Luxo stand/base frame, with an articulated shade aimed at the
 * adjacent ball. +Z is front; the original base underside remains atY2.5mm. */
export function createLuxoJr():THREE.Group {
 const root=new THREE.Group();root.name='Luxo Jr articulated model';
 const white=new THREE.MeshStandardMaterial({color:'#e7e9e3',roughness:.33}),metal=new THREE.MeshStandardMaterial({color:'#a1aba9',roughness:.25,metalness:.8}),dark=new THREE.MeshStandardMaterial({color:'#4d5654',roughness:.54});
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,name:string,position:P=[0,0,0],parent=root)=>{const o=new THREE.Mesh(geometry,material);o.name=name;o.position.set(...position);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const cylinder=(radius:number,height:number,position:P,name:string,mat:THREE.Material=white,bottom=radius,parent=root)=>add(new THREE.CylinderGeometry(radius,bottom,height,40),mat,name,position,parent);
 const rod=(a:P,b:P,radius:number,name:string,mat:THREE.Material=white,parent=root)=>{const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),delta=q.clone().sub(p),o=add(new THREE.CylinderGeometry(radius,radius,delta.length(),16),mat,name,p.clone().add(q).multiplyScalar(.5).toArray() as P,parent);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;};
 cylinder(.052,.009,[0,.007,0],'Luxo fixed round lower base');
 cylinder(.045,.014,[0,.014,0],'Luxo tapered upper base',white,.049);
 cylinder(.018,.020,[0,.031,0],'Luxo central base hinge housing');
 for(const x of[-.012,.012]){
  rod([x,.035,0],[x,.112,-.025],.004,'Luxo lower articulated arm');
  rod([x,.112,-.025],[x,.187,.004],.004,'Luxo upper articulated arm');
  rod([x,.045,.012],[x,.125,-.011],.003,'Luxo lower parallel linkage');
  rod([x,.125,-.011],[x,.190,.018],.003,'Luxo upper parallel linkage');
 }
 for(const[y,z]of[[.039,.006],[.117,-.025],[.188,.011]]){const joint=cylinder(.008,.032,[0,y,z],'Luxo transverse hinge pin',metal);joint.rotation.z=Math.PI/2;}
 // The neck yoke brings the wide downturned cone in front of the arm links.
 // Its fixed hinge, not the stand or the ball, changes for the looking-down pose.
 rod([0,.188,.011],[0,.188,.034],.006,'Luxo forward shade yoke');
 add(new THREE.SphereGeometry(.008,24,16),white,'Luxo shade ball hinge',[0,.188,.034]);
 const cablePoints:P[]=[[0,.038,0],[.012,.100,-.035],[0,.175,-.009],[0,.190,.004],[0,.190,.033]];
 add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePoints.map(p=>new THREE.Vector3(...p))),44,.002,8,false),dark,'Luxo flexible neck cable');

 const target=new THREE.Vector3(.12,.0515,.06),pivot=new THREE.Vector3(0,.188,.034),axis=target.clone().sub(pivot).normalize();
 const shade=new THREE.Group();shade.name='Luxo articulated shade pivot';shade.position.copy(pivot);
 // LatheGeometry's axis is+Y. The opening, inner reflector and bulb all share
 // this exact transform; using a -Z-facing lookAt would turn the wrong axis.
 shade.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);root.add(shade);
 const profile:[[number,number],...Array<[number,number]>]=[[.009,0],[.015,.012],[.025,.037],[.045,.063],[.046,.069],[.043,.070],[.035,.065],[.018,.024],[.009,.006],[.009,0]];
 add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),96),white,'Luxo hollow conical shade',[0,0,0],shade);
 cylinder(.009,.008,[0,.004,0],'Luxo shade neck closure',white,.009,shade);
 cylinder(.010,.018,[0,.020,0],'Luxo recessed bulb socket',metal,.010,shade);
 const bulbMaterial=new THREE.MeshPhysicalMaterial({color:'#efead4',roughness:.27,metalness:0,clearcoat:.3,clearcoatRoughness:.16});
 const bulb=add(new THREE.SphereGeometry(1,40,24),bulbMaterial,'Luxo visible recessed light bulb',[0,.046,0],shade);bulb.scale.set(.018,.021,.018);
 const opening=new THREE.Object3D();opening.name='Luxo shade opening centre';opening.position.set(0,.069,0);shade.add(opening);
 root.userData.model={manufacturer:'LEGO',set:'21357',fixedBase:true,target:target.toArray(),shadePivot:pivot.toArray(),openingAxis:[0,1,0],openingRadius:.043,ballRadius:.043};
 return root;
}
