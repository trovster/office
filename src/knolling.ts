import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bindOptionDrag } from './option-drag';
import { createKnollingStudio } from './knolling-studio';
import { batchStatic } from './runtime/batch';
import { packObjects, packGroupedObjects } from './knolling-pack';
import { groupSources, stripDisplayParts } from './catalog';
import { createItemLabels, type RoomItem } from './labels';
import type { BuiltRoom, KnollingOptions } from './runtime/types';

export interface KnollingLayoutOptions { grouped?: boolean }
export interface KnollingViewOptions extends KnollingLayoutOptions { labels?: boolean; onSelect?: (sourceName: string) => void }

interface Item { key: string; name: string; labelVisible: boolean; object: THREE.Object3D; size: THREE.Vector3; origin: THREE.Vector3; source: THREE.Object3D; sources: THREE.Object3D[] }
const inventory = new WeakMap<BuiltRoom, Item[]>();
export function invalidateInventory(room:BuiltRoom){inventory.delete(room);}
const excluded = /^(slab|floor|ceiling|wall-|baseboard|crown|window|door(?:$|-)|plate-|beam|soffit|builtins-cabinetry|cabinet-door|.*glow|.*halo)/i;

/** Snapshot before static batching removes the original item boundaries. Geometry stays shared. */
export function collectInventory(room: BuiltRoom) {
  if (inventory.has(room)) return;
  room.group.updateMatrixWorld(true);
  const candidates: THREE.Object3D[] = [];
  const structural = new Set<THREE.Object3D>([room.group, ...room.walls.map(w => w.group), ...room.ceiling]);
  room.group.traverse(o => {
    if (structural.has(o) || !o.name || excluded.test(o.name) || o.name.includes(':')) return;
    const type = o.userData.physics?.type;
    if (type === 'dynamic' || type === 'static') candidates.push(o);
  });
  const candidateSet = new Set(candidates);
  const items: Item[] = [];
  for (const group of groupSources(candidates)) {
    const source=group.sources[0];
    // Separate nested possessions from their support (e.g. items standing on furniture).
    const copy = (node: THREE.Object3D): THREE.Object3D => {
      const clone = node.clone(false);
      for (const child of node.children) if (!candidateSet.has(child)) clone.add(copy(child));
      return clone;
    };
    // Logical sets retain every physical member in its authored relationship.
    // Single items keep the existing local frame for canonical rotations.
    const object=group.sources.length===1?stripDisplayParts(copy(source),'knolling'):new THREE.Group();
    if(group.sources.length===1)source.matrixWorld.decompose(object.position,object.quaternion,object.scale);
    else for(const member of group.sources){
      const clone=stripDisplayParts(copy(member),'knolling');
      member.matrixWorld.decompose(clone.position,clone.quaternion,clone.scale);clone.visible=true;object.add(clone);
    }
    object.visible = true;
    object.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(object,true);
    if (bounds.isEmpty()) continue;
    const size = bounds.getSize(new THREE.Vector3());
    if (Math.max(size.x, size.y, size.z) < 0.015) continue;
    object.position.sub(bounds.getCenter(new THREE.Vector3()));
    object.updateMatrixWorld(true);
    items.push({ key:group.key,name:group.name,labelVisible:group.labelVisible,object,size,origin:bounds.getCenter(new THREE.Vector3()),source,sources:group.sources });
  }
  inventory.set(room, items.sort((a, b) => Math.max(b.size.x,b.size.z) * Math.max(b.size.y,b.size.z) - Math.max(a.size.x,a.size.z) * Math.max(a.size.y,a.size.z)));
}

/** Shared arrangement for the interactive view and deterministic animations. */
export function createKnollingLayout(room: BuiltRoom, layoutOptions: KnollingLayoutOptions = {}) {
  collectInventory(room);
  const items=inventory.get(room)??[];
  const objects=new THREE.Group();
  const originalGeometries=new Set<THREE.BufferGeometry>();
  const generatedGeometries=new Set<THREE.BufferGeometry>();
  const laidOut=items.map(item=>{
    const holder=new THREE.Group();const object=item.object.clone(true);
    const options=item.source.userData.knolling as KnollingOptions|undefined;
    const preferred=item.sources.length===1?options?.rotation:undefined;
    // Flexible leads hang below furniture in the room. Their authored laid-out
    // paths sit beside the device, so the rigid feet determine floor contact.
    object.traverse(node=>{
      const cable=(node.userData.knolling as KnollingOptions|undefined)?.cable;
      if(!(node instanceof THREE.Mesh)||!cable)return;
      const curve=new THREE.CatmullRomCurve3(cable.points.map(point=>new THREE.Vector3(...point)));
      if(cable.floorY!==undefined){const sample=curve.getPoint.bind(curve),minimum=cable.floorY+cable.radius;curve.getPoint=(t,target)=>{const point=sample(t,target);point.y=Math.max(point.y,minimum);return point;};}
      node.geometry=new THREE.TubeGeometry(curve,64,cable.radius,8,false);generatedGeometries.add(node.geometry);
    });
    if(preferred)object.rotation.set(...preferred);
    holder.add(object);
    // Find the upright yaw that gives the tightest footprint before laying thin
    // vertical objects (screens, prints, tools) onto their broad face.
    let angle=0,area=Infinity;
    for(let i=0;i<36;i++){
      holder.rotation.y=i*Math.PI/72;holder.updateMatrixWorld(true);
      const size=new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
      if(size.x*size.z<area){area=size.x*size.z;angle=holder.rotation.y;}
    }
    holder.rotation.y=angle;holder.updateMatrixWorld(true);
    const upright=new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
    const flat=new THREE.Group();flat.add(holder);
    const staysUpright=item.sources.length>1||/MAGNUS Pro Desk|Aeron Chair|Wingback|3D printer/i.test(item.source.name);
    if(!preferred&&!staysUpright&&upright.z<Math.min(upright.x,upright.y))flat.rotation.x=Math.PI/2;
    else if(!preferred&&!staysUpright&&upright.x<Math.min(upright.y,upright.z))flat.rotation.z=-Math.PI/2;
    // Lay labeled/display faces upward, rather than showing the backs of monitors
    // and framed prints. Weight emissive screen maps above generic body textures.
    flat.updateMatrixWorld(true);
    let faceScore=0;
    flat.traverse(node=>{
      if(!(node instanceof THREE.Mesh)||Array.isArray(node.material))return;
      const material=node.material as THREE.MeshStandardMaterial;
      if(!material.map&&!material.emissiveMap)return;
      const pos=node.geometry.getAttribute('position'),idx=node.geometry.index;
      const count=idx?idx.count:pos.count,step=Math.max(1,Math.floor(count/600))*3;
      const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
      for(let i=0;i+2<count;i+=step){
        a.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(node.matrixWorld);
        b.fromBufferAttribute(pos,idx?idx.getX(i+1):i+1).applyMatrix4(node.matrixWorld);
        c.fromBufferAttribute(pos,idx?idx.getX(i+2):i+2).applyMatrix4(node.matrixWorld);
        faceScore+=b.sub(a).cross(c.sub(a)).y*(material.emissiveMap?5:1);
      }
    });
    if(!preferred&&!staysUpright&&faceScore<-.0001)flat.rotateOnWorldAxis(new THREE.Vector3(1,0,0),Math.PI);
    const orient=new THREE.Group();orient.add(flat);orient.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(orient,true);const size=bounds.getSize(new THREE.Vector3());
    flat.position.sub(bounds.getCenter(new THREE.Vector3()));flat.position.y+=size.y/2;
    orient.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;if(!generatedGeometries.has(o.geometry))originalGeometries.add(o.geometry);}});
    objects.add(orient);return {orient,size,object,category:options?.category??'Other objects'};
  });
  const gap=.065;
  const rectangles=laidOut.map(({size,category})=>({width:size.x,height:size.z,category}));
  const flatPacking=layoutOptions.grouped?undefined:packObjects(rectangles,gap);
  const packed=layoutOptions.grouped?packGroupedObjects(rectangles,gap):{
    ...flatPacking!,
    groups:items.length?[{name:'All items',x:0,y:0,width:flatPacking!.width,height:flatPacking!.height,indices:items.map((_,index)=>index)}]:[],
  };
  for(const p of packed.placements){const {orient}=laidOut[p.index];if(p.rotated)orient.rotation.y=Math.PI/2;orient.position.set(p.x+(p.width-gap)/2-packed.width/2,0,p.y+(p.height-gap)/2-packed.height/2);}
  objects.updateMatrixWorld(true);
  return {objects,items,laidOut,packed,originalGeometries,generatedGeometries};
}

let cleanup: (()=>void) | undefined;
let activeRender: (()=>void) | undefined;
let labelsEnabled=true;
export function invalidateKnolling() { activeRender?.(); }
let activeLabels:ReturnType<typeof createItemLabels>|undefined;
export function setKnollingLabels(enabled:boolean){labelsEnabled=enabled;activeLabels?.setLabels(enabled);}
let generation=0;
export function stopKnolling() { generation++; cleanup?.(); cleanup=undefined; }
const paintLoading=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
export async function showKnolling(host: HTMLElement, room: BuiltRoom, title: string, renderer: THREE.WebGLRenderer, options: KnollingViewOptions = {}) {
  stopKnolling();const instance=generation;host.replaceChildren();host.dataset.ready='0';host.setAttribute('aria-busy','true');
  const loading=document.createElement('div');loading.className='loading knolling-loading';loading.setAttribute('role','status');
  const spinner=document.createElement('span');spinner.className='loading-spinner';
  const message=document.createElement('span');message.textContent='Loading the knolling view…';loading.append(spinner,message);host.append(loading);
  cleanup=()=>{loading.remove();host.removeAttribute('aria-busy');};
  // Let the browser present the loader before cloning, packing or uploading geometry.
  await paintLoading();if(instance!==generation)return;
  collectInventory(room);
  if(options.labels!==undefined)labelsEnabled=options.labels;
  const items=inventory.get(room)??[];
  let grouped=options.grouped===true;
  const caption=document.createElement('header');
  const heading=document.createElement('h1');heading.className='knolling-title';heading.textContent=title;
  const note=document.createElement('p');note.className='knolling-note';note.textContent=matchMedia('(pointer: coarse)').matches?'Drag to orbit · Pinch to zoom · Tap to explore':'Drag to orbit · Scroll to zoom · Click to explore';
  const actions=document.createElement('div');actions.className='knolling-actions';
  const toggle=document.createElement('div');toggle.className='view-subnav knolling-view-toggle';toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Knolling arrangement');
  const allButton=document.createElement('button');allButton.type='button';allButton.textContent='All items';allButton.dataset.knollingMode='all';
  const groupedButton=document.createElement('button');groupedButton.type='button';groupedButton.textContent='Grouped';groupedButton.dataset.knollingMode='grouped';
  const fitButton=document.createElement('button');fitButton.type='button';fitButton.className='knolling-fit';fitButton.textContent='Fit all';
  toggle.append(allButton,groupedButton);actions.append(toggle,fitButton);caption.append(heading,note,actions);host.append(caption);
  const updateCaption=()=>{
    for(const [button,active]of [[allButton,!grouped],[groupedButton,grouped]] as const){button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
    host.dataset.grouped=grouped?'1':'0';
  };
  updateCaption();host.dataset.ready='0';host.dataset.items=String(items.length);host.dataset.sources=String(items.reduce((count,item)=>count+item.sources.length,0));host.dataset.groups='0';host.dataset.categories='';
  if(!items.length){note.textContent='No individually modeled objects in this room yet.';allButton.disabled=groupedButton.disabled=fitButton.disabled=true;host.dataset.ready='1';loading.hidden=true;host.setAttribute('aria-busy','false');return;}
  // Keep one WebGL context: a second renderer duplicates the room's textures
  // and buffers, which can exhaust Safari's GPU process on an iPhone.
  const previous={pixelRatio:renderer.getPixelRatio(),toneMapping:renderer.toneMapping,exposure:renderer.toneMappingExposure,
    shadowEnabled:renderer.shadowMap.enabled,shadowType:renderer.shadowMap.type,shadowAutoUpdate:renderer.shadowMap.autoUpdate,
    label:renderer.domElement.getAttribute('aria-label'),touchAction:renderer.domElement.style.touchAction,cursor:renderer.domElement.style.cursor};
  const touch=matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1:1.5));
  const restoreRenderer=()=>{
    renderer.toneMapping=previous.toneMapping;renderer.toneMappingExposure=previous.exposure;
    renderer.shadowMap.enabled=previous.shadowEnabled;renderer.shadowMap.type=previous.shadowType;
    renderer.shadowMap.autoUpdate=previous.shadowAutoUpdate;renderer.shadowMap.needsUpdate=true;
    renderer.setPixelRatio(previous.pixelRatio);renderer.renderLists.dispose();
    if(previous.label===null)renderer.domElement.removeAttribute('aria-label');else renderer.domElement.setAttribute('aria-label',previous.label);
    renderer.domElement.style.touchAction=previous.touchAction;renderer.domElement.style.cursor=previous.cursor;
  };
  cleanup=()=>{restoreRenderer();loading.remove();host.removeAttribute('aria-busy');};
  const tooltip=document.createElement('div');tooltip.className='hover-label knolling-tooltip';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;host.append(tooltip);
  const scene=new THREE.Scene(),studio=createKnollingStudio(renderer,scene,touch?1024:4096),{light}=studio;
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
  camera.position.set(0,30,.001);camera.up.set(0,1,0);camera.lookAt(0,0,0);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableRotate=true;controls.enableDamping=false;controls.maxPolarAngle=Math.PI/2-.04;
  const stopOptionDrag=bindOptionDrag(controls,renderer.domElement);
  controls.screenSpacePanning=true;controls.mouseButtons.LEFT=THREE.MOUSE.ROTATE;controls.mouseButtons.RIGHT=THREE.MOUSE.PAN;controls.minZoom=.5;controls.maxZoom=18;
  let layout: ReturnType<typeof createKnollingLayout> | undefined;
  let itemLabels:ReturnType<typeof createItemLabels>|undefined;
  let annotations=new THREE.Group(),annotationTextures:THREE.Texture[]=[];
  const disposeArrangement=()=>{
    itemLabels?.dispose();if(activeLabels===itemLabels)activeLabels=undefined;itemLabels=undefined;
    if(layout){
      const {objects,originalGeometries,generatedGeometries}=layout;
      scene.remove(objects);
      objects.traverse(o=>{if(o instanceof THREE.Mesh&&!originalGeometries.has(o.geometry))generatedGeometries.add(o.geometry);});
      generatedGeometries.forEach(geometry=>geometry.dispose());
      layout=undefined;
    }
    scene.remove(annotations);
    annotations.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();(o.material as THREE.Material).dispose();}});
    annotationTextures.forEach(texture=>texture.dispose());
    annotations=new THREE.Group();annotationTextures=[];
  };
  let pending=0,disposed=false,canRender=false,arrangement=0;
  const fail=(error:unknown)=>{console.error('Knolling could not load',error);host.dataset.ready='0';loading.hidden=false;spinner.hidden=true;message.textContent='The knolling view could not be opened.';host.setAttribute('aria-busy','false');};
  const render=()=>{if(disposed||pending||!canRender)return;pending=requestAnimationFrame(()=>{pending=0;if(disposed||renderer.getContext().isContextLost())return;try{renderer.render(scene,camera);renderer.shadowMap.autoUpdate=false;host.dataset.ready='1';host.setAttribute('aria-busy','false');loading.hidden=true;}catch(error){fail(error);}});};
  activeRender=render;
  const fit=()=>{
    if(!layout||disposed)return;
    const {packed}=layout,rect=host.getBoundingClientRect(),width=host.clientWidth,height=host.clientHeight;
    // The canvas fills the view, but the layout fits between the actual controls.
    // An asymmetric frustum keeps it horizontally centered below either nav row.
    const top=Math.max(24,toggle.getBoundingClientRect().bottom-rect.top+16);
    const footerTop=Math.min(note.getBoundingClientRect().top,fitButton.getBoundingClientRect().top);
    const bottom=Math.max(24,rect.bottom-footerTop+16);
    const availableHeight=Math.max(1,height-top-bottom),availableWidth=Math.max(1,width-48);
    const scale=Math.max((packed.height+.2)/availableHeight,(packed.width+.24)/availableWidth),centerY=(top+height-bottom)/2;
    camera.left=-width*scale/2;camera.right=width*scale/2;camera.top=centerY*scale;camera.bottom=-(height-centerY)*scale;
    camera.zoom=1;camera.position.set(0,30,.001);controls.target.set(0,0,0);camera.updateProjectionMatrix();controls.update();render();
  };
  const arrange=async(nextGrouped:boolean)=>{
    if(disposed)return;
    const request=++arrangement;canRender=false;cancelAnimationFrame(pending);pending=0;
    grouped=nextGrouped;updateCaption();host.dataset.ready='0';host.setAttribute('aria-busy','true');loading.hidden=false;spinner.hidden=false;message.textContent='Loading the knolling view…';
    await paintLoading();if(disposed||request!==arrangement)return;
    disposeArrangement();
    layout=createKnollingLayout(room,{grouped});
    const {objects,packed,laidOut}=layout;scene.add(objects);
    // Keep independent snapshots before rendering batches the visible meshes.
    const labelItems:RoomItem[]=laidOut.map(({orient,category},index)=>{
      const item=items[index],snapshot=orient.clone(true);snapshot.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(snapshot,true);
      return {name:item.name,sourceName:item.source.name,labelVisible:item.labelVisible,category,source:snapshot,sources:[snapshot],snapshot,bounds,center:bounds.getCenter(new THREE.Vector3()),size:bounds.getSize(new THREE.Vector3())};
    });
    itemLabels=createItemLabels(renderer.domElement,camera,labelItems,tooltip,options.onSelect?item=>options.onSelect!(item.sourceName):undefined);activeLabels=itemLabels;setKnollingLabels(labelsEnabled);
    batchStatic(objects,[],{mergeDynamic:true});
    if(grouped)for(const group of packed.groups){
      const x=group.x-packed.width/2,z=group.y-packed.height/2;
      const lineGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,.002,z),new THREE.Vector3(x+group.width,.002,z),new THREE.Vector3(x+group.width,.002,z+group.height),new THREE.Vector3(x,.002,z+group.height)]);
      annotations.add(new THREE.LineLoop(lineGeometry,new THREE.LineBasicMaterial({color:'#b8b4aa',transparent:true,opacity:.6})));
      const canvas=document.createElement('canvas'),context=canvas.getContext('2d')!;context.font='500 64px Arial';canvas.width=Math.ceil(context.measureText(group.name).width)+12;canvas.height=96;
      context.font='500 64px Arial';context.fillStyle='#424b40';context.textBaseline='middle';context.fillText(group.name,6,48);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;annotationTextures.push(texture);
      const width=Math.min(canvas.width/canvas.height*.14,group.width-.06),height=width/canvas.width*canvas.height;
      const label=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));label.rotation.x=-Math.PI/2;label.position.set(x+.03+width/2,.003,z+.11);annotations.add(label);
    }
    scene.add(annotations);
    const extent=Math.max(packed.width,packed.height);
    Object.assign(light.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.1,far:50});light.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
    host.dataset.groups=String(packed.groups.length);host.dataset.categories=grouped?packed.groups.map(group=>group.name).join('|'):'';
    renderer.domElement.setAttribute('aria-label',grouped?'Grouped knolling arrangement':'All-items knolling arrangement');updateCaption();fit();
    message.textContent='Rendering the knolling view…';
    await paintLoading();if(disposed||request!==arrangement)return;
    canRender=true;render();
  };
  const showAll=()=>{if(grouped)void arrange(false).catch(fail);};
  const showGrouped=()=>{if(!grouped)void arrange(true).catch(fail);};
  allButton.addEventListener('click',showAll);groupedButton.addEventListener('click',showGrouped);
  const resize=()=>{renderer.setSize(host.clientWidth,host.clientHeight);fit();};
  const observer=new ResizeObserver(resize);observer.observe(host);
  const viewChanged=()=>{itemLabels?.hide();render();};
  const contextLost=()=>{cancelAnimationFrame(pending);pending=0;fail(new Error('WebGL context lost'));};
  const contextRestored=()=>{renderer.shadowMap.needsUpdate=true;spinner.hidden=false;message.textContent='Rendering the knolling view…';render();};
  renderer.domElement.addEventListener('webglcontextlost',contextLost);renderer.domElement.addEventListener('webglcontextrestored',contextRestored);
  controls.addEventListener('change',viewChanged);fitButton.addEventListener('click',fit);renderer.domElement.addEventListener('dblclick',fit);
  cleanup=()=>{disposed=true;if(activeRender===render)activeRender=undefined;cancelAnimationFrame(pending);observer.disconnect();stopOptionDrag();controls.dispose();allButton.removeEventListener('click',showAll);groupedButton.removeEventListener('click',showGrouped);fitButton.removeEventListener('click',fit);renderer.domElement.removeEventListener('dblclick',fit);renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.domElement.removeEventListener('webglcontextrestored',contextRestored);disposeArrangement();studio.dispose();restoreRenderer();loading.remove();host.removeAttribute('aria-busy');};
  resize();try{await arrange(grouped);}catch(error){fail(error);}
}
