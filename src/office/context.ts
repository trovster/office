import * as THREE from 'three';
export interface BuildContext {
  wallGroups: THREE.Group[];
  attachWall<T extends THREE.Object3D>(wall:number, object:T):T;
  addLight(light:THREE.Light):void;
}
export function item<T extends THREE.Object3D>(object:T,name:string,type:'static'|'dynamic'|'none'='static'):T {
  object.name=name;
  object.userData.physics={type,...(type==='dynamic'?{mass:.5,shape:'hull'}:{})};
  object.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  return object;
}
export interface ItemModule {build(ctx:BuildContext):THREE.Object3D|Promise<THREE.Object3D>}
