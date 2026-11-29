import * as THREE from 'three';
import { batchStatic } from '../runtime/batch';
import type { RoomModule,BuiltRoom,KnollingOptions } from '../runtime/types';
import {buildShell} from './shell';
import type {BuildContext,ItemModule} from './context';
const modules=import.meta.glob<ItemModule>('./items/*.ts');
export const office:RoomModule={id:'office',label:'My Office',async build():Promise<BuiltRoom>{
 const shell=await buildShell();const group=new THREE.Group();group.name='office';group.add(shell.floor,shell.ceiling,shell.pendant,...shell.walls.map(w=>w.group));
 const ctx:BuildContext={wallGroups:shell.walls.map(w=>w.group),attachWall:(i,o)=>{shell.walls[i].group.add(o);return o;},addLight:l=>shell.lights.add(l)};
 const q=new URLSearchParams(globalThis.location?.search??'');const only=q.get('items')?.split(','),hide=q.get('hideItems')?.split(',');
 for(const[path,load]of Object.entries(modules)){const name=path.split('/').pop()!.replace('.ts','');if(name.startsWith('_')||(only&&!only.includes(name))||hide?.includes(name))continue;
  try{const m=await load();if(m.build){const o=await m.build(ctx);o.name||=name;group.add(o);}}catch(error){console.error(`Office item ${name} failed`,error);throw error;}}
 // Keep related possessions together, while retaining each item's editable
 // boundary and its canonical display face. Books and artwork tag themselves.
 group.traverse(o=>{
  if(!['static','dynamic'].includes(o.userData.physics?.type))return;
  const options:KnollingOptions={...o.userData.knolling};
  if(/Millennium Falcon|LEGO.*DeLorean/.test(o.name))options.rotation=[0,0,0];
  else if(/credenza|bookshelf|Snake Plant|Trailing variegated ivy|longboard|lumbar cushion|White Munny/i.test(o.name))options.rotation=[-Math.PI/2,0,0];
  options.category??=/credenza|bookshelf|Black and bamboo collectible display riser/i.test(o.name)?'Room fixtures'
   :/filament (spool|reel)/i.test(o.name)?'Printer spools'
   :/Bambu|SKADIS/i.test(o.name)?'Printing equipment'
   :/LEGO|Ghostbusters|minifigure|Luxo yellow|Munny|Funko|Hot Wheels|OUTATIME|collectible display|DeLorean.*cradle|Falcon.*cradle/i.test(o.name)?'Collectibles'
   :/guitar|longboard|Punk Rock Board/i.test(o.name)?'Guitars and boards'
   :/MAGNUS Pro Desk|Aeron Chair|reading chair|dog bed|lumbar cushion/i.test(o.name)?'Furniture'
   :/radiator|pendant|Nanoleaf|Socket|Mains Plug|Air Freshener|Dyson/i.test(o.name)?'Room fixtures'
   :/Snake Plant|Trailing variegated ivy|Telstar/i.test(o.name)?'Plants and decor'
   :'Desk equipment';
  o.userData.knolling=options;
 });
 let reflection:THREE.MeshStandardMaterial|undefined;group.traverse(o=>{if(o instanceof THREE.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial&&['laceby-prs-finish','laceby-prs-clearcoat'].includes(m.name)){m.color.set('#ffffff');m.envMapIntensity=1.2;reflection=m;}}});
 const lamp=group.getObjectByName('Mathmos Telstar rocket lava lamp'),lampMaterials=new Set<THREE.Material>();let lampChrome:THREE.MeshStandardMaterial|undefined;
 lamp?.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){lampMaterials.add(m);if(m instanceof THREE.MeshStandardMaterial&&m.name==='laceby-telstar-chrome')lampChrome=m;}});
 const lampAt=lamp?.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(.13,.25,0));
 let optimized:ReturnType<typeof batchStatic>|undefined;
 return {group,lights:shell.lights,walls:shell.walls,ceiling:[shell.ceiling],wallTop:2.385,
  camera:{orbit:[-3.0,3.3,4.2],target:[0,.9,0]},
  exposure:q.has('exp')?Number(q.get('exp')):1.0,
  render:{toneMapping:q.get('tm')==='agx'?THREE.AgXToneMapping:THREE.NeutralToneMapping,shadowType:THREE.PCFShadowMap,ao:{radius:.22,distanceExponent:1.5,thickness:.65,scale:1.05,samples:16,intensity:.75,halfRes:true},envSize:256,envBounces:1,envNeutral:true},
  environment:{mirror:reflection,mirrorAt:[.78,1.55,1.17],center:[0,1.25,0],intensity:q.has('env')?Number(q.get('env')):.6,probes:lampChrome&&lampAt?[{material:lampChrome,at:lampAt.toArray() as [number,number,number],excludeMaterials:[...lampMaterials],intensity:1.1}]:[]},bloom:{strength:.12,radius:.3,threshold:4.5},
  optimize(opts){if(!optimized&&!q.has('nobatch'))optimized=batchStatic(group,[...shell.walls.map(w=>w.group),shell.ceiling],{mergeDynamic:!!opts?.static});return optimized;},

 };
}};
