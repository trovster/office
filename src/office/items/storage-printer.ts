import * as THREE from 'three';
import { type BuildContext, item } from '../context';
import { K, material, west, canvasTexture, textMap, decal, CABINET_TOP, type V } from './storage';

function spool(color:string,rad=.099,wide=.061){const k=new K(),white=material('#deded7',.64),hub=material('#c4c5bd',.62),ink=material(color,.37);k.cy(ink,rad*.87,wide,[0,0,0],[Math.PI/2,0,0],rad*.87,48);
 for(const z of[-wide/2,wide/2]){k.cy(white,rad,.0035,[0,0,z],[Math.PI/2,0,0],rad,64);k.cy(hub,rad*.27,.006,[0,0,z*1.09],[Math.PI/2,0,0]);k.cy(material('#777d79'),rad*.14,.008,[0,0,z*1.15],[Math.PI/2,0,0]);
  for(let a=0;a<Math.PI*2;a+=Math.PI/18)for(const r of[.043,.057,.071,.085]){if(r>rad*.89)continue;k.cy(material('#a7aaa3'),.0013,.0004,[Math.cos(a)*r,Math.sin(a)*r,z+(z>0?.002:-.002)],[Math.PI/2,0,0],.0013,6);}}
 for(let j=0;j<36;j++)k.cy(ink,rad*.872,.0005,[0,0,-wide*.47+j*wide*.94/35],[Math.PI/2,0,0],rad*.872,48);
 return k;
}

/** Horizontal spare reels have two open black honeycomb flanges. Their lower
 * flange remains above the wooden shelf instead of disappearing inside it. */
function spareSpool(color:string){
 const k=new K(),plastic=material('#252c2b',.66),filament=material(color,.40),wide=.055;
 const ring=(outer:number,inner:number,depth:number,z:number,perforated=false)=>{const s=new THREE.Shape();s.absarc(0,0,outer,0,Math.PI*2,false);const hub=new THREE.Path();hub.absarc(0,0,inner,0,Math.PI*2,true);s.holes.push(hub);
  if(perforated)for(const[r,count,size]of[[.044,16,.006],[.063,22,.007],[.082,28,.0075]])for(let i=0;i<count;i++){const a=i/count*Math.PI*2,cx=Math.cos(a)*r,cy=Math.sin(a)*r,h=new THREE.Path();for(let j=0;j<6;j++){const t=-j*Math.PI/3;const x=cx+Math.cos(t)*size,y=cy+Math.sin(t)*size;if(!j)h.moveTo(x,y);else h.lineTo(x,y);}h.closePath();s.holes.push(h);}
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:48});g.translate(0,0,z);k.add(g,perforated?plastic:filament);
 };
 ring(.087,.025,wide,-wide/2);
 for(const z of[-wide/2-.0035,wide/2]){ring(.100,.025,.0035,z,true);k.add(new THREE.TorusGeometry(.0985,.0015,6,72),plastic,[0,0,z+.00175]);k.add(new THREE.TorusGeometry(.027,.0018,6,48),plastic,[0,0,z+.00175]);}
 for(let i=0;i<70;i++)k.add(new THREE.TorusGeometry(.0873,.00032,4,80),filament,[0,0,-wide*.48+i*wide*.96/69]);
 return k;
}

export async function build(ctx:BuildContext){const root=new THREE.Group();const white=material('#d7e0dc',.43),silver=material('#b2b7b5',.3,.78),dark=material('#353c3c',.52),black=material('#111818',.6),steel=material('#b3bcbd',.19,.93),gold=material('#918168',.65),blue=material('#21368b',.38);
 const p=new K();
 // Bambu A1: separate Y-travel base, spring steel PEI bed, dual Z pillars, moving X gantry.
 p.r(white,[.348,.052,.35],[0,.033,.215],.014);p.b(dark,[.325,.008,.32],[0,.008,.215]);
 for(const x of[-.09,.09]){p.cy(steel,.004,.27,[x,.064,.20],[Math.PI/2,0,0]);p.b(dark,[.009,.008,.29],[x,.068,.20]);}
 p.r(silver,[.285,.012,.285],[0,.083,.235],.012);p.r(gold,[.276,.002,.276],[0,.0905,.235],.009);
 const bedMap=canvasTexture(512,512,c=>{c.fillStyle='#9a896e';c.fillRect(0,0,512,512);c.strokeStyle='#c5b89e';c.lineWidth=1;c.strokeRect(30,30,452,452);for(let y=70;y<480;y+=32){c.beginPath();c.moveTo(240,y);c.lineTo(272,y);c.stroke();}c.font='13px Arial';c.fillStyle='#bdb198';c.fillText('Bambu Textured PEI Plate',22,495);c.strokeRect(180,180,150,150);});
 const plane=new THREE.PlaneGeometry(.273,.273);p.add(plane,new THREE.MeshStandardMaterial({map:bedMap,roughness:.8}),[0,.092,.235],[-Math.PI/2,0,0]);
 for(const x of[-.163,.163]){p.r(silver,[.033,.378,.044],[x,.246,.055],.007);p.b(dark,[.013,.363,.012],[x,.246,.034]);p.cy(steel,.0038,.367,[x+.005,.247,.083]);p.r(dark,[.044,.037,.055],[x,.068,.056],.004);}
 p.r(silver,[.35,.035,.05],[0,.445,.055],.006);p.b(material('#7a8282',.4,.5),[.301,.016,.016],[0,.423,.074]);
 p.b(silver,[.37,.037,.031],[0,.26,.095]);p.b(dark,[.369,.008,.008],[0,.272,.114]);p.b(steel,[.365,.016,.005],[0,.260,.113]);
 for(let x=-.17;x<.175;x+=.018){p.cy(material('#b7bdba',.2,.88),.0038,.0014,[x,.260,.117],[Math.PI/2,0,0],.0038,12);p.cy(dark,.0016,.002,[x,.260,.118],[Math.PI/2,0,0],.0016,8);}
 // The A1 carriage is a layered extruder, not a single housing block. The
 // dimensions and fan position follow close photos 53/54/333; +Z is its face.
 const shellWhite=material('#e4e8df',.43),recess=material('#727d78',.63),fanBlack=material('#1c2421',.51),fanMetal=material('#b5aa83',.3,.72);
 p.r(dark,[.064,.048,.026],[-.11,.270,.112],.004);
 p.r(white,[.057,.075,.040],[-.11,.272,.134],.005);
 p.r(shellWhite,[.053,.070,.011],[-.11,.272,.160],.004);
 // Narrow cover seam, exposed side latch and the front's two screws.
 for(const x of[-.137,-.083])p.b(recess,[.0007,.059,.012],[x,.273,.153]);
 p.r(white,[.009,.054,.023],[-.078,.278,.142],.004);
 p.b(dark,[.004,.017,.012],[-.075,.292,.145]);
 for(const x of[-.130,-.090])for(const y of[.242,.301]){
  p.cy(material('#79817a',.25,.8),.0018,.0013,[x,y,.167],[Math.PI/2,0,0],.0018,10);
  p.cy(fanBlack,.00065,.0015,[x,y,.168],[Math.PI/2,0,0],.00065,8);
 }
 // Recessed circular extruder fan, metal retaining ring, five curved impeller
 // blades and center bearing. The fan fills over half the actual front cover.
 p.cy(recess,.0167,.002,[-.11,.275,.167],[Math.PI/2,0,0],.0167,48);
 p.add(new THREE.TorusGeometry(.0147,.0016,8,48),fanMetal,[-.11,.275,.170]);
 p.cy(fanBlack,.0135,.002,[-.11,.275,.170],[Math.PI/2,0,0],.0135,48);
 for(let j=0;j<5;j++){
  const a=j*Math.PI*2/5;
  const polar=(r:number,t:number):[number,number]=>[Math.cos(t)*r,Math.sin(t)*r];
  p.shape(fanMetal,[polar(.004,a-.14),polar(.011,a-.30),polar(.0125,a+.13),polar(.009,a+.39),polar(.004,a+.28)],.0009,[-.11,.275,.172],[0,0,0],0);
 }
 p.cy(fanMetal,.0041,.0015,[-.11,.275,.173],[Math.PI/2,0,0],.0041,24);
 p.cy(fanBlack,.0017,.0017,[-.11,.275,.174],[Math.PI/2,0,0],.0017,16);
 decal(p,.043,.009,textMap('Bambu Lab','#e4e8df','#46534a'),[-.11,.248,.167]);
 decal(p,.028,.0045,textMap('TOOLHEAD ASSEMBLY','#e4e8df','#6b756e'),[-.11,.297,.167]);
 // Raised four-way filament inlet and the stepped top connectors visible
 // between the face and the descending PTFE bundle.
 p.r(shellWhite,[.025,.012,.024],[-.11,.314,.140],.002);
 p.cy(white,.007,.026,[-.11,.330,.138],[0,0,0],.0085,20);
 p.r(shellWhite,[.021,.019,.012],[-.11,.347,.139],.002);
 for(let j=0;j<4;j++){
  const x=-.118+j*.0053;
  p.cy(recess,.0025,.004,[x,.358,.139],[0,0,0],.0025,12);
  p.cy(shellWhite,.0019,.005,[x,.361,.139],[0,0,0],.0019,12);
 }
 // The exposed lower hotend has a black tapered shroud, side cooling ducts,
 // tiny copper heater and brass nozzle suspended above the printed chute.
 p.shape(fanBlack,[[-.018,0],[-.020,-.012],[-.012,-.029],[.011,-.029],[.020,-.012],[.017,0]],.019,[-.11,.236,.139],[0,0,0],.001);
 p.b(material('#6b6850',.35,.7),[.012,.009,.009],[-.11,.218,.160]);
 p.r(dark,[.015,.012,.011],[-.11,.207,.153],.002);
 p.cy(material('#b79452',.35,.75),.0034,.005,[-.11,.199,.153],[0,0,0],.0016,12);
 for(const x of[-.132,-.088])p.sp(silver,[.006,.014,.010],[x,.225,.145],[0,0,x<-.11?-.20:.20]);
 // Right Z-drive controller: offset vented cover behind the lower A1 face,
 // cable socket, blue lever and white spring strain relief.
 p.r(white,[.048,.059,.042],[.173,.263,.109],.005);
 p.r(shellWhite,[.045,.052,.006],[.173,.262,.133],.003);
 p.r(white,[.061,.014,.041],[.160,.300,.087],.004);
 for(let j=0;j<9;j++)p.b(recess,[.0012,.001,.027],[.139+j*.005,.3075,.087]);
 p.b(fanBlack,[.014,.015,.013],[.193,.296,.103]);
 p.cy(blue,.003,.034,[.199,.277,.112]);
 decal(p,.038,.010,textMap('Bambu Lab A1','#e4e8df','#59665e'),[.173,.266,.137]);
 decal(p,.026,.004,textMap('Motion system','#e4e8df','#7c847e'),[.173,.244,.137]);
 // Hollow 3D-printed purge chute below the carriage, including the raised
 // rib pattern rather than a solid white hanging rectangular substitute.
 const chuteWhite=material('#e2e6d8',.68);
 p.r(chuteWhite,[.044,.004,.039],[-.149,.164,.134],.0018);
 for(const x of[-.170,-.128])p.b(chuteWhite,[.003,.049,.039],[x,.188,.134]);
 p.b(chuteWhite,[.042,.049,.003],[-.149,.188,.116]);
 p.r(chuteWhite,[.043,.048,.002],[-.149,.187,.154],.001);
 for(const x of[-.163,-.149,-.135])p.b(material('#f0f0e4',.67),[.0016,.041,.002],[x,.187,.156]);
 for(const y of[.170,.183,.197,.207])p.b(material('#f0f0e4',.67),[.040,.0015,.002],[-.149,y,.156]);
 p.rod(chuteWhite,[-.166,.169,.157],[-.151,.181,.157],.0008);
 p.rod(chuteWhite,[-.151,.181,.157],[-.135,.169,.157],.0008);
 p.b(fanBlack,[.021,.008,.022],[-.144,.215,.137]);
 p.b(white,[.071,.018,.04],[.18,.073,.30],[0,0,-.35]);p.r(white,[.082,.055,.009],[.199,.105,.336],.005,[-.5,0,0]);p.r(material('#182025',.16),[.073,.046,.002],[.199,.108,.343],.004,[-.5,0,0]);
 // Four individually routed PTFE lines and a dark toolhead harness arch
 // from the actual top inlets over the gantry to the adjacent AMS feeder.
 // These begin on the toolhead, not in mid-air above the left pillar.
 // Keep flexible routes and their loose couplers separate from the rigid
 // assembly so presentation clones can omit them without touching the room.
 const cables=new K(),ptfeColors=['#8d9186','#4b554b','#62574c','#a3a69d'];
 for(let j=0;j<4;j++){
  const x=-.118+j*.0053,dy=j*.003;
  // Convert the measured AMS connector positions back into printer-local
  // coordinates, including the printer assembly's 1.10 width correction.
  const amsX=j%2===0?.3273:.4455,amsY=j<2?.321:.356;
  cables.tube(material(ptfeColors[j],.40),[[x,.363,.139],[x-.006,.417,.132],[-.095,.477+dy,.124],[-.028,.499+dy,.123],[.098,.479+dy,.122],[.235,.453+dy,.121],[amsX,.399+dy,.190],[amsX,amsY,.255]],.0019,78);
 }
 cables.cy(material('#868a82',.47),.0067,.012,[-.024,.502,.123],[0,0,Math.PI/2],.0067,20);
 cables.cy(material('#888e84',.47),.007,.035,[.266,.459,.119],[0,0,Math.PI/2],.006,24);
 // Independent braided right drive harness with a white corrugated spring
 // at its socket; the downward segment follows the rear of the right pillar.
 cables.tube(material('#242c27',.54),[[.184,.310,.108],[.180,.354,.111],[.145,.411,.120],[.047,.462,.126],[-.063,.472,.130],[-.112,.410,.141],[-.108,.354,.146]],.0027,62);
 cables.cy(shellWhite,.0047,.026,[.184,.313,.108],[0,0,0],.0045,20);
 for(let j=0;j<9;j++)cables.add(new THREE.TorusGeometry(.0048,.0008,5,16),white,[.184,.302+j*.003,.108],[Math.PI/2,0,0]);
 cables.tube(black,[[.004,.079,.057],[.015,.156,.035],[.018,.188,.041],[.026,.158,.060],[.025,.079,.086]],.0032,28);
 const printer=p.done('Bambu Lab A1 3D printer');
 const flexibleParts=cables.done('A1 flexible routes and loose couplers',[0,0,0],0,'none');
 flexibleParts.userData.presentation={hideIn:['gear','knolling']};
 printer.add(flexibleParts);
 // The cable hangs over the shelf in the room; knolling lays its free end
 // beside the printer instead of using it as the device's supporting foot.
 const powerCable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.17,.236,.075],[.20,.18,.033],[.21,.01,-.06],[.15,-.25,-.04]].map(point=>new THREE.Vector3(...point))),36,.004,6,false),black);
 powerCable.name='A1 hanging power cable';powerCable.castShadow=powerCable.receiveShadow=true;
 powerCable.userData.physics={type:'none'};
 powerCable.userData.presentation={hideIn:['gear','knolling']};
 powerCable.userData.knolling={cable:{radius:.004,floorY:.004,points:[[.17,.236,.075],[.20,.18,.033],[.21,.014,-.06],[.25,.008,-.13],[.35,.008,-.16],[.44,.008,-.11]]}};
 printer.add(powerCable);west(printer,-1.205,.76,.005);printer.scale.x=1.10;root.add(printer);
 await ctx.checkpoint?.(root);
 // AMS lite four-channel angled spindle rack, placed on the credenza beside the printer.
 const a=new K();a.cy(dark,.034,.021,[0,.016,.16]);for(const [x,z]of[[-.13,.28],[.13,.28],[0,.015]])a.rod(dark,[0,.02,.16],[x,.015,z],.011);a.rod(silver,[0,.03,.16],[0,.29,.2],.021);a.rod(dark,[-.12,.10,.12],[.08,.29,.10],.011);a.rod(dark,[.12,.10,.12],[-.08,.29,.10],.011);
 for(const y of[.215,.25])for(const x of[-.065,.065]){a.cy(dark,.026,.053,[x,y,.23],[-.2,0,0]);a.cy(material('#e57932',.52),.007,.005,[x,y-.026,.255],[Math.PI/2,0,0]);}
 root.add(west(a.done('Bambu AMS lite four-channel feeder'),-.78,CABINET_TOP,.025));
 await ctx.checkpoint?.(root);
 const colors=['#76519a','#dedbd1','#7b1730','#2e438c'];let j=0;
 for(const y of[.158,.235])for(const x of[-.065,.065]){const reel=spool(colors[j++]).done('AMS lite '+['purple','white','red','blue'][j-1]+' filament spool');reel.position.set(x+(y<.2?.02:-.02),y,y<.2?.365:.055);reel.rotation.y=Math.PI/2;reel.rotation.z=-.10;const holder=new THREE.Group();holder.add(reel);west(holder,-.78,CABINET_TOP,.025);root.add(holder);await ctx.checkpoint?.(root);}
 // Source-identical SKÅDIS wall pegboard, rounded elongated holes and top colour samples.
 const pg=new K(),back=material('#e7e4d9',.8),slot=material('#8b877b',.88);pg.r(back,[.35,.57,.016],[0,0,0],.008);
 for(let row=0;row<18;row++)for(let col=0;col<9;col++)pg.r(slot,[.0037,.014,.001],[(-.15+col*.036)+(row%2?.018:0),-.257+row*.03,.0088],.0018);
 pg.b(back,[.30,.025,.036],[0,.20,.021]);for(let n=0;n<65;n++){const c=new THREE.Color().setHSL(n/65,.62,.43);pg.b(material('#'+c.getHexString()),[.0032,.018,.005],[-.14+n*.0043,.169,.027]);}
 pg.b(back,[.27,.012,.17],[0,-.218,.08]);for(let i=0;i<5;i++)pg.b(back,[.003,.022,.16],[-.158+i*.079,-.21,.08]);
 ctx.attachWall(0,west(pg.done('SKADIS filament pegboard'),-1.72,.79,.018));
 await ctx.checkpoint?.(root);
 for(let i=0;i<4;i++){const sp=spool(['#d79613','#c86520','#d9bf14','#8c9290'][i],.098,.056).done('Wall '+['ochre','orange','yellow','empty'][i]+' filament reel');sp.rotation.y=Math.PI/2;sp.position.set(-.12+i*.079,-.11,.10);const holder=new THREE.Group();holder.add(sp);ctx.attachWall(0,west(holder,-1.72,.79,.018));await ctx.checkpoint?.(root);}
 // Two spare honeycomb-flange rolls on the bottom shelf.
 for(const [idx,color]of['#b8bfc1','#2d9297'].entries()){const sp=spareSpool(color).done('Spare '+(idx?'turquoise':'silver')+' filament reel');sp.rotation.x=-Math.PI/2;sp.position.set(idx?.14:-.14,.063,.23);sp.updateMatrixWorld(true);const shelfTop=(.035+.026/2)*(.76/.903);sp.position.y+=shelfTop+.001-new THREE.Box3().setFromObject(sp,true).min.y;const holder=new THREE.Group();holder.add(sp);root.add(west(holder,-1.205));await ctx.checkpoint?.(root);}
 return root;
}
