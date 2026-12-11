import * as THREE from 'three';
import {box,mesh} from '../../runtime/helpers';
import {item,type BuildContext} from '../context';
import art from '../artwork.json';

/** Measured by intersecting posed-photo corner rays with the corresponding wall planes.
 * Only flat printed surfaces use rectified imagery. Frames/sleeves/brackets are modeled.
 */
export async function build(ctx:BuildContext){
 const empty=new THREE.Group();const black=new THREE.MeshStandardMaterial({color:'#151718',roughness:.5});
 const back=new THREE.MeshStandardMaterial({color:'#8e8069',roughness:.95});
 for(const a of art){
  const isAlbum=art.indexOf(a)>4;const isComic=a.name==='marvel-comics';const isPoster=art.indexOf(a)<4;const g=new THREE.Group();
  const w=isAlbum?.315:a.width+.032,h=isAlbum?.315:a.height+.032;
  const map=await new THREE.TextureLoader().loadAsync(`/office/art/${a.name}.webp`);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  // These four framed prints use clean original artwork with neutral paper
  // margins. Suppress the dielectric specular lobe explicitly: roughness alone
  // would still reflect the window, especially at oblique viewing angles.
  const paper=isPoster
   ?new THREE.MeshPhysicalMaterial({name:`office-${a.name}-matte-paper`,map,color:'#ffffff',roughness:1,metalness:0,specularIntensity:0,clearcoat:0,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.035})
   :new THREE.MeshStandardMaterial({map,roughness:isAlbum?.49:.79,color:isAlbum?'#ffffff':'#f6f7f5',emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.035});
  g.add(box([w,h,isAlbum?.003:.018],[0,0,-.01],back));
  const picture=mesh(new THREE.PlaneGeometry(w-(isAlbum?0:.024),h-(isAlbum?0:.024)),paper);picture.position.z=isAlbum?.001:.004;g.add(picture);
  if(!isAlbum){for(const x of [-1,1])g.add(box([.015,h,.025],[x*(w/2-.0075),0,.003],black));for(const y of [-1,1])g.add(box([w,.015,.025],[0,y*(h/2-.0075),.003],black));}
  else{
   // Two minimal black shelf clips under every vinyl sleeve.
   for(const x of [-.105,.105])g.add(box([.024,.009,.018],[x,-h/2-.003,.003],black));
  }
  g.position.fromArray(a.center);g.rotation.y=isComic?Math.PI:isAlbum?-Math.PI/2:Math.PI/2;
  if(isAlbum)g.position.x=1.043;
  item(g,isAlbum?`${a.name} vinyl record sleeve`:`Framed ${a.name} print`);g.userData.knolling={category:isAlbum?'Vinyl records':'Posters and prints'};ctx.attachWall(isComic?3:isAlbum?1:0,g);
  await ctx.checkpoint?.();
 }
 return empty;
}
