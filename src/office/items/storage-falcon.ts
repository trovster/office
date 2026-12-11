import * as THREE from 'three';
import { type BuildContext } from '../context';
import { K, material, rng, CABINET_TOP, west, type V, loadMap } from './storage';

/** Photo-built UCS 75192: distinct sloped armour, recessed bays, docking tubes,
 * segmented mandibles, cockpit glazing and LEGO plate/stud construction. */
export async function build(ctx:BuildContext){
 const root=new THREE.Group(),k=new K(),rand=rng(75192);
 const gray=['#adb2ae','#b9bdb8','#979f9d','#c4c6bd','#a5aca8','#d0cec2'].map(c=>material(c,.57));
 const dark=material('#424b4b',.72),black=material('#192326',.76),red=material('#80504b',.63),tan=material('#bdb292',.7),pipe=material('#828d89',.57),silver=material('#aeb9b3',.37,.2);
 const studGray=material('#919b95',.93);
 const deck=await loadMap('falcon-armor-albedo.webp');
 const armor=new THREE.MeshStandardMaterial({color:'#e7e8e1',map:deck,roughness:.73,side:THREE.DoubleSide});
 const mapped=(g:THREE.BufferGeometry)=>{const p=g.getAttribute('position'),uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)+.32)/.64;uv[i*2+1]=1-(p.getZ(i)+.36)/.86;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;};
 const quad=(pts:V[],m:THREE.Material)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));const a=new THREE.Vector3(...pts[1]).sub(new THREE.Vector3(...pts[0])),b=new THREE.Vector3(...pts[2]).sub(new THREE.Vector3(...pts[0]));g.setIndex(a.cross(b).y>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);g.computeVertexNormals();k.add(m===armor?mapped(g):g,m);};
 const plate=(pts:[number,number][],y:number,h:number,m:THREE.Material)=>k.shape(m,pts,h,[0,y,0],[Math.PI/2,0,0],.0004);
 const disc=(r:number,n=72):[number,number][]=>Array.from({length:n},(_,i)=>[Math.cos(i*Math.PI*2/n)*r,Math.sin(i*Math.PI*2/n)*r-.055]);
 const height=(r:number)=>.082-Math.max(0,r-.085)*.235;
 plate(disc(.285),.020,.037,dark);
 // A dark open rim supports two tapered hull surfaces, leaving real relief at seams.
 for(let j=0;j<72;j++){
  const a=j*Math.PI/36,x=Math.cos(a)*.285,z=Math.sin(a)*.285-.055;
  k.b(j%7===0?gray[2]:gray[0],[.019,.016,.012],[x,.012,z],[0,Math.PI/2-a,0]);
  k.cy(black,.0026,.004,[x,.018,z],[Math.PI/2,0,-a],.0026,8);
  if(j%3===0){k.rod(pipe,[x*.96,.012,(z+.055)*.96-.055],[x*.99,.026,(z+.055)*.99-.055],.0015);}
 }
 // Twenty individual sloping wedge plates. Radial seams stop short of the hub.
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10+.006,b=(i+1)*Math.PI/10-.006,r0=.089,r1=.279;
  quad([[Math.cos(a)*r0,height(r0),Math.sin(a)*r0-.055],[Math.cos(b)*r0,height(r0),Math.sin(b)*r0-.055],[Math.cos(b)*r1,height(r1),Math.sin(b)*r1-.055],[Math.cos(a)*r1,height(r1),Math.sin(a)*r1-.055]],armor);
 }
 // Broad tiled cross corridors, not round pipes. Curved port/starboard docking rings.
 for(const side of[-1,1]){
  const x0=side*.084,x1=side*.269,y0=height(.084)+.012,y1=height(.269)+.012;
  quad([[x0,y0,-.089],[x1,y1,-.089],[x1,y1,-.021],[x0,y0,-.021]],armor);
  for(const z of[-.087,-.023])k.rod(gray[2],[x0,y0,z],[x1,y1,z],.0026);
  for(let j=0;j<5;j++){const x=side*(.104+j*.033),y=height(Math.abs(x))+.014;k.b(pipe,[.0015,.003,.059],[x,y,-.055]);}
  k.cy(gray[1],.038,.062,[side*.277,.037,-.055],[0,0,Math.PI/2],.038,36);
  for(const x of[.255,.272,.289,.305]){k.cy(x===.272?dark:gray[0],.039,.003,[side*x,.037,-.055],[0,0,Math.PI/2],.039,36);}
  k.cy(gray[3],.030,.002,[side*.309,.037,-.055],[0,0,Math.PI/2],.030,32);
  for(let n=0;n<9;n++)k.b(dark,[.003,.002,.042],[side*.312,.018+n*.0048,-.055]);
 }
 // Long front service spine, its narrow recessed strips and exposed lift mechanisms.
 for(const [za,zb]of[[-.151,-.087],[.025,.128],[.13,.211],[.213,.298]]){
  const ya=height(Math.abs(za+.055))+.011,yb=height(Math.abs(zb+.055))+.011;
  quad([[-.034,ya,za],[.034,ya,za],[.034,yb,zb],[-.034,yb,zb]],armor);
 }
 for(const sign of[-1,1]){
  for(let j=0;j<9;j++){const x=sign*(.098+j*.020),y=height(Math.abs(x))+.019;k.b(j%3===0?dark:gray[2],[.012,.003,.016],[x,y,-.055]);if(j%2===0)k.cy(pipe,.003,.002,[x,y+.002,-.055]);}
  for(const z of[-.074,-.036])k.rod(pipe,[sign*.091,.086,z],[sign*.252,.049,z],.0014);
 }
 for(let j=0;j<13;j++){const z=.049+j*.018,y=height(Math.abs(z+.055))+.015;k.b(j%4===0?dark:pipe,[.021,.003,.004],[0,y,z]);}
 for(const x of[-.024,.024]){k.rod(gray[2],[x,.081,.039],[x,.031,.295],.0018);k.rod(pipe,[x+.004,.082,.039],[x+.004,.032,.295],.0008);}
 for(const z of[.063,.118,.181,.247]){const y=height(z+.055)+.014;k.b(gray[2],[.032,.004,.018],[0,y,z]);k.cy(dark,.004,.002,[0,y+.003,z]);}
 // Centre cannon well: shallow faceted dome, colored repair plates and twin quad barrels.
 k.cy(dark,.080,.008,[0,.083,-.055],[0,0,0],.083,40);const hubArmor=new THREE.CylinderGeometry(.075,.081,.012,40);hubArmor.translate(0,.092,-.055);k.add(mapped(hubArmor),armor);
 for(let j=0;j<16;j++){const a=j*Math.PI/8;k.b(j<4||j>13?red:gray[j%6],[.021,.003,.018],[Math.cos(a)*.058,.100,Math.sin(a)*.058-.055],[0,-a,0]);}
 k.cy(gray[2],.035,.012,[0,.107,-.055],[0,0,0],.042,12);k.b(gray[1],[.028,.019,.022],[0,.119,-.055]);
 for(const x of[-.009,.009])for(const y of[.120,.128]){k.rod(pipe,[x,y,-.052],[x,y,.008],.0017);k.cy(black,.0024,.010,[x,y,.008],[Math.PI/2,0,0],.0024,10);}
 // Forked bow, with actual holes in its upper plates and machinery below each opening.
 for(const sign of[-1,1]){
  // Source 242 shows a narrow 48 mm front face, about one third of the
  // 147 mm armour width at the root. The service rails follow that taper.
  const outer=(z:number)=>z<.310?.221+(.174-.221)*(z-.132)/(.310-.132):.174+(.134-.174)*(z-.310)/(.475-.310);
  const inner=(z:number)=>z<.213?.074+(.076-.074)*(z-.132)/(.213-.132):.076+(.086-.076)*(z-.213)/(.475-.213);
  const outline:[number,number][]=[[sign*.074,.132],[sign*.221,.132],[sign*.174,.310],[sign*.134,.475],[sign*.086,.475],[sign*.076,.213]];
  plate(outline,.028,.040,dark);
  const shape=new THREE.Shape();shape.moveTo(...outline[0]);for(const q of outline.slice(1))shape.lineTo(...q);shape.closePath();
  const holes:[[number,number],number][]=[[[sign*.142,.232],.023],[[sign*.113,.363],.020]];
  for(const[[x,z],r]of holes){const h=new THREE.Path();h.absellipse(x,z,r,r*1.1,0,Math.PI*2,true,0);shape.holes.push(h);k.cy(black,r*.98,.006,[x,.018,z]);for(let j=-3;j<=3;j++){const w=Math.sqrt(Math.max(0,r*r-(j*.005)**2))*1.65;k.b(pipe,[w,.003,.002],[x,.037,z+j*.005]);}k.b(dark,[.009,.008,.015],[x,.035,z]);k.cy(silver,.004,.003,[x-r*.35,.039,z+r*.2]);k.rod(gray[2],[x-r*.6,.039,z-r*.3],[x+r*.6,.039,z-r*.3],.0013);}
  let g=new THREE.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false,curveSegments:16});g.rotateX(Math.PI/2);g.translate(0,.049,0);mapped(g);k.add(g,armor);
  // Narrow LEGO edge beams and plated tips leave the central gap fully open.
  for(let j=0;j<33;j++){const z=.145+.32*j/32;k.b(gray[j%6],[.011,.017,.009],[sign*(outer(z)-.002),.033,z],[0,sign*.24,0]);k.b(gray[(j+2)%6],[.009,.015,.011],[sign*(inner(z)+.002),.032,z],[0,-sign*.04,0]);}
  for(const d of[-.011,0,.011]){k.rod(d===0?gray[3]:pipe,[sign*.164+d,.057,.163],[sign*.110+d,.057,.449],.0016);}
  k.b(gray[3],[.043,.007,.023],[sign*.110,.051,.462]);for(let j=0;j<6;j++)k.b(dark,[.002,.002,.022],[sign*.110-.0175+j*.007,.055,.462]);
  k.b(red,[.030,.004,.023],[sign*.171,.054,.164]);k.b(tan,[.022,.004,.017],[sign*.102,.054,.413]);
  for(let ix=0;ix<13;ix++)for(let iz=0;iz<39;iz++){
   const z=.151+iz*.008,x=sign*(.081+ix*.008);
   if(Math.abs(x)>outer(z)-.003||Math.abs(x)<inner(z)+.003||holes.some(([[hx,hz],r])=>Math.hypot(x-hx,(z-hz)/1.1)<r+.003))continue;
   if(ix%3!==0&&iz%4!==0)continue;k.cy(studGray,.00235,.0014,[x,.051,z],[0,0,0],.00235,10);
  }
 }
 // Equipment tunnel between the bow plates: layered channels and inset conduits.
 k.b(black,[.111,.018,.126],[0,.026,.210]);for(let j=0;j<13;j++){const z=.151+j*.008;k.b(gray[j%6],[.064,.005,.006],[0,.041,z]);k.cy(pipe,.003,.012,[-.039,.045,z],[0,0,Math.PI/2]);}
 for(const x of[-.026,.026]){k.b(gray[3],[.008,.017,.178],[x,.051,.215]);k.rod(pipe,[x,.064,.125],[x,.064,.294],.0021);}
 k.b(gray[1],[.076,.009,.020],[0,.054,.293]);for(let x=-.032;x<.034;x+=.008)k.cy(gray[0],.0023,.002,[x,.061,.292]);
 // Six radial cooling fans occupy their own raised recessed frames on the rear deck.
 for(const [x,z]of[[-.105,-.235],[0,-.262],[.105,-.235],[-.105,-.158],[0,-.184],[.105,-.158]]){
  const h=height(Math.hypot(x,z+.055))+.003;k.cy(black,.031,.004,[x,h,z],[0,0,0],.031,40);k.add(new THREE.TorusGeometry(.031,.0032,7,40),gray[3],[x,h+.004,z],[Math.PI/2,0,0]);
  for(let n=-6;n<=6;n++){const dz=n*.0042,w=Math.sqrt(Math.max(0,.027**2-dz**2))*2;k.b(pipe,[w,.003,.0015],[x,h+.003,z+dz]);}k.b(gray[2],[.008,.006,.006],[x+.031,h,z]);
 }
 // Blue engine bank, behind a genuine segmented grille along the aft crescent.
 for(let j=0;j<28;j++){const a=Math.PI*1.06+j/27*Math.PI*.88,x=Math.cos(a)*.286,z=Math.sin(a)*.286-.055;k.b(black,[.015,.023,.017],[x,.006,z],[0,-a,0]);k.b(material('#6d8d90',.47,.1),[.011,.007,.018],[x*1.004,.009,(z+.055)*1.004-.055],[0,-a,0]);k.b(gray[2],[.014,.004,.023],[x,.022,z],[0,-a,0]);}
 // Bent cockpit corridor. Its short faceted canopy is a distinct glazed construction.
 const corridorA=new THREE.Vector3(.165,.051,.006),corridorB=new THREE.Vector3(.274,.051,.142),axis=corridorB.clone().sub(corridorA),axisRotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize());
 const corridorGeo=new THREE.CylinderGeometry(.034,.034,axis.length(),16);corridorGeo.applyQuaternion(axisRotation);corridorGeo.translate(...corridorA.clone().add(corridorB).multiplyScalar(.5).toArray() as V);k.add(corridorGeo,gray[2]);
 for(let j=0;j<13;j++){const p=corridorA.clone().lerp(corridorB,j/12),g=new THREE.CylinderGeometry(.0346,.0346,.0014,16);g.applyQuaternion(axisRotation);g.translate(...p.toArray() as V);k.add(g,j%4===0?dark:gray[0]);}
 for(const t of[.05,.21,.87]){const p=corridorA.clone().lerp(corridorB,t),g=new THREE.CylinderGeometry(.037,.037,.007,16);g.applyQuaternion(axisRotation);g.translate(...p.toArray() as V);k.add(g,t===.21?dark:gray[0]);}
 const across=new THREE.Vector3(-axis.z,0,axis.x).normalize(),railRotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),axis.clone().normalize());
 for(const s of[-1,1]){const center=corridorA.clone().lerp(corridorB,.5).addScaledVector(across,s*.019);center.y=.083;const g=new THREE.BoxGeometry(.012,.0045,axis.length());g.applyQuaternion(railRotation);g.translate(...center.toArray() as V);k.add(g,gray[3]);const a=corridorA.clone().addScaledVector(across,s*.023),b=corridorB.clone().addScaledVector(across,s*.023);a.y=b.y=.077;k.rod(pipe,a.toArray(),b.toArray(),.0016);}
 for(let j=0;j<6;j++)k.cy(j===2?dark:gray[1],.032,.009,[.276,.052,.123+j*.009],[Math.PI/2,0,0],.032,16);
 const canopy=material('#30383a',.28,.06);k.cy(canopy,.024,.059,[.276,.052,.202],[Math.PI/2,0,0],.030,8);
 for(const z of[.174,.193,.229])k.cy(gray[1],z===.229?.025:.031,.0025,[.276,.052,z],[Math.PI/2,0,0],z===.229?.025:.031,8);
 for(let j=0;j<8;j++){const a=j*Math.PI/4;k.rod(gray[3],[.276+Math.cos(a)*.030,.052+Math.sin(a)*.030,.174],[.276+Math.cos(a)*.024,.052+Math.sin(a)*.024,.231],.0017);}
 k.cy(gray[2],.024,.002,[.276,.052,.232],[Math.PI/2,0,0],.024,8);k.cy(canopy,.018,.0021,[.276,.052,.233],[Math.PI/2,0,0],.018,8);for(const dx of[-.009,0,.009])k.b(gray[1],[.0018,.034,.003],[.276+dx,.052,.235]);
 // Port radar dish: concave bowl, radial ribs, angled feed and hinged support.
 k.rod(pipe,[-.178,.049,.095],[-.178,.104,.095],.004);k.rod(pipe,[-.198,.049,.095],[-.178,.09,.095],.002);
 const dish=new THREE.LatheGeometry([new THREE.Vector2(.002,0),new THREE.Vector2(.012,.001),new THREE.Vector2(.025,.005),new THREE.Vector2(.038,.012),new THREE.Vector2(.041,.016)],48);k.add(dish,new THREE.MeshStandardMaterial({color:'#a9aea4',roughness:.59,side:THREE.DoubleSide}),[-.178,.105,.095],[.5,0,0]);
 for(let j=0;j<20;j++){const a=j*Math.PI/10;k.rod(gray[2],[-.178,.107,.095],[-.178+Math.cos(a)*.039,.119+Math.sin(a)*.015,.095+Math.sin(a)*.034],.00065);}k.rod(pipe,[-.178,.107,.095],[-.178,.145,.113],.0018);k.cy(gray[2],.006,.008,[-.178,.145,.113],[.5,0,0]);
 // Coherent plate courses/studs on the visible hull, with pipes and grille bays.
 for(let ix=-34;ix<=34;ix++)for(let iz=-41;iz<=13;iz++){
  const x=ix*.008,z=iz*.008,r=Math.hypot(x,z+.055);if(r<.099||r>.275)continue;
  if(Math.abs(x)<.036||Math.abs(z+.055)<.038)continue;
  if([[-.105,-.235],[0,-.262],[.105,-.235],[-.105,-.158],[0,-.184],[.105,-.158]].some(([a,b])=>Math.hypot(x-a,z-b)<.035))continue;
  if(ix%4!==0&&iz%3!==0)continue;const y=height(r)+.002;k.cy(studGray,.00235,.0014,[x,y,z],[0,0,0],.00235,10);
 }
 for(let j=0;j<95;j++){const a=rand()*Math.PI*2,r=.114+rand()*.14,x=Math.cos(a)*r,z=Math.sin(a)*r-.055;if(Math.abs(x)<.039||Math.abs(z+.055)<.042||z<-.14)continue;const y=height(r)+.003;k.b(j%19===0?red:j%13===0?tan:gray[2],[.008*(1+j%3),.003,.008*(1+j%2)],[x,y,z],[0,Math.round(a/(Math.PI/4))*Math.PI/4,0]);if(j%4===0)k.rod(pipe,[x,y+.003,z],[x+.022,y+.003,z],.0010);}
 const falcon=k.done('LEGO UCS Millennium Falcon 75192');
 // Bow runs south along the cabinet, upper face inclines east into the room.
 const pose=new THREE.Group();pose.name='Falcon angled corner display';pose.add(falcon);falcon.scale.x=-1;falcon.rotation.set(-.03,0,-1.13);pose.rotation.y=-.30;pose.position.set(-.862,CABINET_TOP+.2825,-1.283);root.add(pose);
 await ctx.checkpoint?.(root);
 const stand=new K();stand.b(black,[.18,.015,.14],[0,.007,0]);stand.rod(black,[-.06,.01,.025],[-.025,.14,-.02],.007);stand.rod(black,[.06,.01,.025],[.025,.14,-.02],.007);root.add(west(stand.done('Millennium Falcon black display cradle'),.593,CABINET_TOP,.18));
 await ctx.checkpoint?.(root);
 // Trailing variegated ivy at the window end, made of shaped leaf meshes and tendrils.
 const ivy=new K(),stem=material('#425648',.8),greens=['#456451','#59785a','#7c916e','#405747'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.84,side:THREE.DoubleSide}));
 const ceramic=material('#d4d7cb',.68),soil=material('#34372c',.99);
 ivy.lathe(ceramic,[[.034,0],[.040,.003],[.045,.018],[.052,.090],[.053,.101],[.050,.105],[.046,.103],[.044,.092],[.038,.013]]);
 ivy.cy(soil,.045,.003,[0,.098,0]);ivy.cy(ceramic,.036,.004,[0,.002,0]);
 for(let n=0;n<7;n++){const length=.73+n*.025,points:V[]=[];for(let j=0;j<14;j++){const t=j/13;points.push([Math.sin(t*7+n)*.035,.105-t*length,.01+Math.sin(Math.min(1,t*5)*Math.PI/2)*.115+Math.sin(t*5+n)*.014]);}ivy.tube(stem,points,.0012,32);for(let j=0;j<24;j++){const t=j/23,x=Math.sin(t*7+n)*.035+(j%2?-.015:.015),y=.105-t*length,z=.01+Math.sin(Math.min(1,t*5)*Math.PI/2)*.115+Math.sin(t*5+n)*.014;const pts:[number,number][]=[[0,0],[-.009,.006],[-.019,-.001],[-.014,-.010],[-.004,-.020],[0,-.029],[.008,-.017],[.017,-.012],[.019,.001],[.008,.007]];ivy.shape(greens[(n+j)%4],pts,.0003,[x,y,z],[.3,Math.sin(n+j)*.6,Math.sin(j)*.3],0);}}
 // Upright crowns emerge from the previously missing pot before the vines
 // spill over the cabinet's window-side edge.
 for(let n=0;n<13;n++){const a=n*Math.PI*2/13;const x=Math.cos(a)*.050,z=Math.sin(a)*.045,y=.12+(n%4)*.015;ivy.rod(stem,[0,.10,0],[x,y,z],.0011);ivy.shape(greens[n%4],[[0,0],[-.014,.009],[-.027,.003],[-.024,-.012],[-.005,-.039],[.014,-.029],[.026,-.009],[.023,.007],[.011,.012]],.0003,[x,y,z],[-.5,a,0],0);}
 root.add(west(ivy.done('Trailing variegated ivy'),.865,CABINET_TOP,.28));
 await ctx.checkpoint?.(root);
 return root;
}
