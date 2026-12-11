import * as THREE from 'three';
import { createNestHub } from './_nest-hub';
import { createGhostbuster, createBrickheadz } from './_lego-figures';
import {K,material,canvasTexture,textMap,decal} from './storage';
import {item,type BuildContext} from '../context';
const V=(x:number,y:number,z:number)=>[x,y,z] as [number,number,number];

type P=[number,number,number];
function quad(k:K,m:THREE.Material,ps:P[]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps.flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();k.add(g,m);}
function print(k:K,w:number,h:number,map:THREE.Texture,p:P,r:P=[0,0,0]){k.add(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.54,alphaTest:.12,side:THREE.DoubleSide}),p,r);}
function ghostLogo(){return canvasTexture(256,256,c=>{c.clearRect(0,0,256,256);c.fillStyle='#f4f3e6';c.strokeStyle='#252b2c';c.lineWidth=4;c.beginPath();c.moveTo(83,197);c.bezierCurveTo(58,197,67,165,56,150);c.lineTo(27,142);c.lineTo(52,125);c.lineTo(69,127);c.lineTo(72,93);c.bezierCurveTo(79,33,171,36,181,97);c.lineTo(182,125);c.lineTo(210,108);c.lineTo(227,121);c.lineTo(199,153);c.lineTo(184,151);c.lineTo(196,196);c.lineTo(167,183);c.lineTo(143,208);c.lineTo(121,185);c.lineTo(103,205);c.closePath();c.fill();c.stroke();c.fillStyle='#232b2c';for(const x of [109,148]){c.beginPath();c.ellipse(x,101,9,14,0,0,7);c.fill();}c.beginPath();c.ellipse(129,137,17,12,0,0,7);c.fill();c.strokeStyle='#d52d22';c.lineWidth=23;c.beginPath();c.arc(128,128,98,0,7);c.stroke();c.beginPath();c.moveTo(59,202);c.lineTo(200,55);c.stroke();});}

/** 21108 proportions checked against LEGO's 20×6×9cm specification and photos284/285.
 * Forward is +Z, so the finished car faces east along the sill. */
function ectoOne(logo:THREE.Texture){
 const k=new K(),white=material('#e5e5dc',.45),ivory=material('#deded0',.5),red=material('#bc302c',.43),black=material('#151e20',.68),steel=material('#a6b1b0',.30,.5),gray=material('#677576',.50),yellow=material('#c9ba78',.53),blue=material('#53b2ca',.22,.12),olive=material('#b7be58',.5);
 const glass=new THREE.MeshPhysicalMaterial({color:'#425654',roughness:.18,transparent:true,opacity:.68,depthWrite:false,side:THREE.DoubleSide,metalness:0,clearcoat:.1,clearcoatRoughness:.22,envMapIntensity:.25});
 k.b(black,[.058,.009,.192],[0,.019,0]);k.b(white,[.064,.017,.194],[0,.030,0]);
 // Plate-built Cadillac sides with wheel arches cut into their bottom outline.
 for(const s of [-1,1]){
  const shape=new THREE.Shape();shape.moveTo(-.101,.022);
  for(const zc of [-.064,.063]){shape.lineTo(zc-.0155,.022);for(let j=0;j<=12;j++){const t=Math.PI-j*Math.PI/12;shape.lineTo(zc+Math.cos(t)*.0155,.022+Math.sin(t)*.0155);}}
  shape.lineTo(.103,.022);shape.lineTo(.103,.042);shape.lineTo(.068,.044);shape.lineTo(.048,.042);shape.lineTo(-.072,.042);shape.lineTo(-.101,.045);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.005,bevelEnabled:true,bevelThickness:.00025,bevelSize:.00025,bevelSegments:1});const a=g.getAttribute('position');for(let i=0;i<a.count;i++)a.setXYZ(i,s*(.027+a.getZ(i)),a.getY(i),a.getX(i));g.computeVertexNormals();const side=new THREE.MeshStandardMaterial({color:'#e5e5dc',roughness:.45,side:THREE.DoubleSide});k.add(g,side);
  k.b(red,[.0017,.003,.172],[s*.033,.041,-.008]);k.b(steel,[.0016,.0016,.177],[s*.033,.026,-.004]);
  // Red 1959 fins taper down toward the doors instead of becoming a red box.
  const finShape=new THREE.Shape();finShape.moveTo(-.100,.044);finShape.lineTo(-.100,.057);finShape.lineTo(-.061,.044);finShape.closePath();const finGeo=new THREE.ExtrudeGeometry(finShape,{depth:.003,bevelEnabled:true,bevelSize:.0002,bevelThickness:.0002,bevelSegments:1});const fp=finGeo.getAttribute('position');for(let i=0;i<fp.count;i++)fp.setXYZ(i,s*(.030+fp.getZ(i)),fp.getY(i),fp.getX(i));finGeo.computeVertexNormals();k.add(finGeo,new THREE.MeshStandardMaterial({color:'#bc302c',roughness:.43,side:THREE.DoubleSide}));
  for(const z of [-.038,.011])k.b(gray,[.0007,.019,.0006],[s*.0335,.031,z]);
  print(k,.012,.012,logo,[s*.034,.032,.007],[0,s*Math.PI/2,0]);
  // Roofline, three framed side windows, handles and mirrors.
  for(const zz of [-.065,-.033,.008,.033])k.b(steel,[.0025,.022,.003],[s*.029,.053,zz]);
  quad(k,glass,[[s*.029,.043,-.069],[s*.029,.043,.048],[s*.025,.066,.028],[s*.027,.066,-.071]]);
  k.b(white,[.003,.004,.110],[s*.030,.065,-.018]);k.b(steel,[.003,.0015,.111],[s*.031,.043,-.013]);for(const z of [-.091,-.081,-.071])k.cy(red,.0022,.002,[s*.034,.049,z],[0,0,Math.PI/2],.0022,16);
  for(const zz of [-.023,.018])k.b(steel,[.0013,.0014,.008],[s*.034,.040,zz]);
  k.rod(steel,[s*.030,.045,.043],[s*.039,.047,.047],.0010);k.b(steel,[.0035,.005,.007],[s*.039,.048,.046]);
  // Circular tire shoulder rings, white-wall inserts and stamped hubs.
  for(const z of [-.064,.063]){k.cy(black,.0143,.009,[s*.0317,.018,z],[0,0,Math.PI/2],.0143,36);k.cy(ivory,.0108,.0096,[s*.0317,.018,z],[0,0,Math.PI/2],.0108,32);k.cy(steel,.0078,.0100,[s*.0317,.018,z],[0,0,Math.PI/2],.0078,24);k.cy(gray,.0031,.0105,[s*.0317,.018,z],[0,0,Math.PI/2],.0031,16);
   for(let j=0;j<24;j++){const t=j*Math.PI/12;k.b(material('#313b3b',.8),[.0095,.0012,.0018],[s*.032,.018+Math.sin(t)*.0142,z+Math.cos(t)*.0142],[t,0,0]);}}
 }
 // Long hearse roof, sloping windscreen and brown seats behind actual glass surfaces.
 k.b(ivory,[.057,.004,.102],[0,.065,-.021]);
 quad(k,glass,[[-.028,.042,.051],[.028,.042,.051],[.025,.065,.029],[-.025,.065,.029]]);
 for(const s of [-1,1])k.rod(steel,[s*.029,.042,.051],[s*.026,.066,.028],.0015);
 k.b(steel,[.055,.0018,.0018],[0,.042,.052]);k.rod(black,[-.021,.043,.053],[.009,.043,.053],.00065);
 for(const x of [-.013,.013]){k.b(material('#756556',.75),[.020,.005,.020],[x,.043,.008]);k.b(material('#756556',.75),[.020,.013,.004],[x,.052,-.004]);}
 k.b(black,[.049,.003,.104],[0,.040,-.009]);k.b(black,[.049,.007,.014],[0,.048,.040]);k.add(new THREE.TorusGeometry(.005,.0007,6,16),black,[-.014,.054,.035],[-.45,0,0]);
 // Broad central bonnet with raised fender tips and paired front chrome details.
 k.b(white,[.032,.006,.046],[0,.040,.076]);
 for(const x of [-.026,.026]){k.b(white,[.013,.009,.050],[x,.041,.077]);k.cy(yellow,.0045,.002,[x,.047,.097],[0,0,0],.0045,20);k.cy(gray,.0020,.0025,[x,.0482,.097]);k.cy(steel,.0045,.003,[x,.033,.103],[Math.PI/2,0,0],.0045,24);}
 k.b(steel,[.067,.008,.007],[0,.024,.105]);k.b(gray,[.034,.010,.0015],[0,.034,.1055]);for(let i=0;i<11;i++)k.b(steel,[.001,.009,.001],[-.015+i*.003,.034,.1066]);
 k.b(steel,[.067,.007,.007],[0,.025,-.105]);for(const x of [-.025,.025]){k.cy(red,.004,.002,[x,.039,-.103],[Math.PI/2,0,0]);k.cy(yellow,.002,.003,[x,.024,-.109],[Math.PI/2,0,0]);}
 // The characteristic front-side black ladder, built as rails and six open rungs.
 for(const z of [-.054,-.027])k.b(black,[.0025,.058,.0025],[-.036,.058,z]);
 for(let j=0;j<7;j++)k.b(black,[.0028,.0024,.029],[-.036,.030+j*.008,-.0405]);
 // Layered rack, roof instruments, lime cells, blue hose and transparent emergency lights.
 k.b(steel,[.063,.004,.108],[0,.070,-.020]);
 for(const x of [-.030,.030])k.b(black,[.0018,.006,.105],[x,.074,-.021]);
 for(const z of [-.068,.027])k.b(gray,[.066,.006,.003],[0,.073,z]);
 k.b(black,[.035,.005,.037],[.005,.078,-.042]);for(let j=0;j<6;j++)k.b(steel,[.036,.0018,.0025],[.005,.082,-.058+j*.006]);
 k.b(ivory,[.021,.008,.019],[.005,.087,-.025]);for(const x of [0,.010])for(const z of [-.029,-.020])k.cy(ivory,.0026,.002,[x,.092,z]);
 for(let j=0;j<3;j++){k.cy(olive,.0042,.009,[-.024,.082,-.026+j*.011],[Math.PI/2,0,0],.0042,20);k.cy(black,.0047,.002,[-.024,.082,-.031+j*.011],[Math.PI/2,0,0],.0047,20);}
 for(const s of [-1,1]){k.shape(blue,[[-.008,0],[.008,0],[0,.005]],.009,[s*.023,.074,.012],[0,Math.PI/2,0]);for(const z of [.019,.031]){k.b(white,[.008,.003,.008],[s*.025,.072,z]);k.cy(blue,.0028,.006,[s*.025,.076,z],[0,0,0],.0028,16);}}
 for(let j=0;j<6;j++){k.cy(steel,.003,.014,[.008,.080,-.002+j*.0045],[0,0,Math.PI/2],.003,16);}
 k.tube(material('#278db7',.35),[[.024,.081,-.070],[.024,.101,-.063],[.024,.103,-.042],[.024,.081,-.035]],.0018,28);
 k.cy(ivory,.0033,.035,[0,.087,-.075],[0,0,Math.PI/2],.0028,20);for(const x of [-.010,.010])k.cy(red,.0036,.0035,[x,.087,-.075],[0,0,Math.PI/2],.0036,16);
 k.rod(black,[-.019,.079,-.080],[-.031,.086,-.085],.0010);k.rod(steel,[-.031,.086,-.085],[-.031,.096,-.085],.0010);
 const dish=new THREE.MeshPhysicalMaterial({color:'#c5d8d5',roughness:.12,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide});k.lathe(dish,[[0,0],[.003,.0005],[.006,.002],[.0065,.004]],[-.031,.097,-.085],[.65,0,0]);
 k.rod(steel,[-.031,.044,.057],[-.031,.112,.057],.0006);k.sp(steel,[.0011,.0011,.0011],[-.031,.112,.057]);
 k.tube(black,[[-.035,.042,-.008],[-.037,.058,-.015],[-.029,.078,-.022]],.0008,16);
 for(const x of [-.012,.012])for(const z of [.063,.077])k.cy(ivory,.0026,.0016,[x,.044,z],[0,0,0],.0026,16);
 return k;
}

/** Sill possessions: y=.961, fitted within the revised measured sill depth. */
export async function build(ctx:BuildContext){
 const root=new THREE.Group();const white=material('#e3e2d9',.51),cream=material('#c7c7b9',.64),black=material('#161b1c',.64),red=material('#b8271d',.45),chrome=material('#afb5b6',.27,.78),glass=material('#4e6971',.22,.2),green=material('#8e9b5b',.8),tan=material('#91826c',.95);
 // Reconstructed 21108 Cadillac and the four individually modeled Ghostbusters.
 const logo=ghostLogo();const ecto=ectoOne(logo).done('LEGO Ghostbusters Ecto-1 on windowsill',[-.482,.9574,-1.675],Math.PI/2);ecto.userData.knolling={rotation:[0,0,0]};ctx.attachWall(2,ecto);
 await ctx.checkpoint?.(root);
 const plinth=new K();plinth.b(white,[.156,.005,.026],[0,.0025,0]);for(let i=0;i<20;i++)plinth.b(i%2?material('#c1ac5b',.55):black,[.0078,.0028,.0008],[-.0741+i*.0078,.003,.0135]);for(let i=0;i<20;i++)plinth.cy(white,.0023,.0018,[-.074+i*.0078,.006,0],[0,0,0],.0023,12);print(plinth,.014,.014,logo,[0,.006,.0145]);ctx.attachWall(2,plinth.done('Ghostbusters Minifigure Display Plinth',[-.473,.961,-1.615],0));
 await ctx.checkpoint?.(root);
 for(const [i,character]of(['winston','ray','egon','peter'] as const).entries()){const figure=item(createGhostbuster(character),'Ghostbusters '+['Winston Zeddemore','Ray Stantz','Egon Spengler','Peter Venkman'][i]);figure.position.set(-.527+i*.036,.9677,-1.614);ctx.attachWall(2,figure);await ctx.checkpoint?.(root);}
 // Varmilo VA88Mac: 88-key UK ISO / Mac TKL, photographed with custom accent caps.
 // 354 × 131 × 33 mm; six sculpted rows, separated navigation and arrow clusters.
 const keyboardCase=new K(),vaCase=material('#c8ccc3',.72),vaUpper=material('#e4e6dc',.65),vaPlate=material('#c7cdc3',.78),vaRubber=material('#585b56',.88);
 keyboardCase.r(vaCase,[.354,.010,.131],[0,.006,0],.0028);
 keyboardCase.r(vaUpper,[.352,.008,.129],[0,.0115,0],.0026);
 keyboardCase.r(vaPlate,[.346,.002,.122],[0,.0155,-.001],.0018);
 // The case rises toward the window; all key switch beds follow the same incline.
 const keyboard=keyboardCase.done('Spare white mechanical keyboard',[-.173,.961,-1.656],0);
 for(const part of keyboard.children){if(!(part instanceof THREE.Mesh))continue;const a=part.geometry.getAttribute('position');for(let i=0;i<a.count;i++){const z=a.getZ(i),y=a.getY(i);if(y>.010)a.setY(i,y+(.0655-z)/.131*.006);}a.needsUpdate=true;part.geometry.computeVertexNormals();}
 const underside=new K();
 // Five rubber pads and two recessed, folded tilt feet on the underside.
 for(const x of [-.151,0,.151])underside.r(vaRubber,[.018,.001,.008],[x,.0005,.050],.002);
 for(const x of [-.151,.151]){underside.r(vaRubber,[.019,.001,.009],[x,.0005,-.048],.002);underside.r(vaCase,[.017,.002,.022],[x,.002,-.046],.0017);underside.b(vaRubber,[.014,.001,.004],[x,.0007,-.055]);}
 underside.r(material('#9b9c95',.65),[.095,.0004,.031],[0,.0012,-.011],.001);
 underside.r(material('#9c9e97',.47),[.010,.004,.0011],[-.113,.013,-.065],.001);
 underside.r(material('#2e3331',.8),[.0075,.0021,.0005],[-.113,.013,-.06565],.0005);
 for(const x of [-.157,.157])for(const z of [-.045,.045]){underside.cy(material('#bfc0b8',.4,.35),.0012,.0004,[x,.0012,z]);underside.b(vaRubber,[.0018,.0004,.00035],[x,.0009,z]);}
 const under=underside.done('Varmilo keyboard underside');for(const child of [...under.children])keyboard.add(child);
 type VAKey={x:number;z:number;w:number;row:number;label:string;secondary?:string;color?:string;iso?:boolean;};
 const vaKeys:VAKey[]=[],pitch=.01905,left=-.1742,rows=[-.0525,-.027,-.00795,.01110,.03015,.04920];
 const addVA=(u:number,row:number,w:number,label:string,secondary='',color?:string)=>vaKeys.push({x:left+(u+w/2)*pitch,z:rows[row],w:w*pitch-.00125,row,label,secondary,color});
 addVA(0,0,1,'esc','', '#cb427b');
 [2,3,4,5,6.5,7.5,8.5,9.5,11,12,13,14].forEach((u,i)=>addVA(u,0,1,'F'+(i+1),['☼','☀','▤','▦','☼','☀','◀◀','▶Ⅱ','▶▶','♬','−','+'][i]));
 for(let i=0;i<3;i++)addVA(15.3+i,0,1,'F'+(13+i));
 const numberLabels=['§','1','2','3','4','5','6','7','8','9','0','−','='],numberShift=['±','!','@','£','$','%','^','&','*','(',')','_','+'];
 numberLabels.forEach((key,i)=>addVA(i,1,1,key,numberShift[i]));addVA(13,1,2,'delete','⌫');
 for(let i=0;i<3;i++)addVA(15.3+i,1,1,['fn','home','page'][i],['','↖','↑'][i]);
 addVA(0,2,1.5,'tab','⇥');'QWERTYUIOP'.split('').forEach((key,i)=>addVA(1.5+i,2,1,key));addVA(11.5,2,1,'[','{');addVA(12.5,2,1,']','}');
 vaKeys.push({x:left+14.25*pitch,z:(rows[2]+rows[3])/2,w:1.5*pitch-.00125,row:2,label:'return',secondary:'↵',iso:true});
 for(let i=0;i<3;i++)addVA(15.3+i,2,1,['delete','end','page'][i],['⌦','↘','↓'][i]);
 addVA(0,3,1.75,'caps lock','⇪');'ASDFGHJKL'.split('').forEach((key,i)=>addVA(1.75+i,3,1,key));addVA(10.75,3,1,';',':');addVA(11.75,3,1,"'",'"');addVA(12.75,3,1,'\\','|');
 addVA(0,4,1.25,'shift','⇧');addVA(1.25,4,1,'`','~');'ZXCVBNM'.split('').forEach((key,i)=>addVA(2.25+i,4,1,key));addVA(9.25,4,1,',','<');addVA(10.25,4,1,'.','>');addVA(11.25,4,1,'/','?');addVA(12.25,4,2.75,'shift','⇧');
 addVA(16.3,4,1,'↑','', '#d3b32d');
 let bottom=0;for(const [width,label,symbol] of [[1.25,'control','⌃'],[1.25,'option','⌥'],[1.25,'command','⌘'],[6.25,'',''],[1.25,'command','⌘'],[1.25,'option','⌥'],[1.25,'fn',''],[1.25,'control','⌃']] as const){addVA(bottom,5,width,label,symbol);bottom+=width;}
 addVA(15.3,5,1,'←','', '#ca417d');addVA(16.3,5,1,'↓','', '#2aa9c3');addVA(17.3,5,1,'→','', '#8071b4');
 const vaLegends=canvasTexture(2048,768,c=>{c.clearRect(0,0,2048,768);c.fillStyle='#747a70';c.textAlign='center';c.textBaseline='middle';vaKeys.forEach((key,index)=>{const x=index%16*128+64,y=Math.floor(index/16)*128+64;if(key.color)c.fillStyle='#555559';else c.fillStyle='#747a70';if(key.label.length===1){c.font='500 24px Arial';c.fillText(key.label,x,y+(key.secondary?18:0));if(key.secondary){c.font='19px Arial';c.fillText(key.secondary,x,y-22);}}else if(/^F\d/.test(key.label)){c.font='17px Arial';c.fillText(key.label,x+26,y+26);c.font='23px Arial';c.fillText(key.secondary??'',x,y-10);}else{c.font='16px Arial';c.fillText(key.label,x,y+21,110);c.font='25px Arial';c.fillText(key.secondary??'',x,y-14);}});});
 const vaLegendMaterial=new THREE.MeshBasicMaterial({name:'Varmilo UK ISO Mac legends',map:vaLegends,alphaTest:.10,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
 const vaLegendGeometry:THREE.BufferGeometry[]=[];
 const vaCapRing=(w:number,d:number)=>{const points:THREE.Vector2[]=[],radius=.0014;for(let corner=0;corner<4;corner++){const angle=corner*Math.PI/2,cx=(corner===0||corner===3?1:-1)*(w/2-radius),cz=(corner<2?1:-1)*(d/2-radius);for(let j=0;j<=6;j++){const a=angle+j/6*Math.PI/2;points.push(new THREE.Vector2(cx+Math.cos(a)*radius,cz+Math.sin(a)*radius));}}return points;};
 const vaCap=(w:number,row:number,accent:boolean)=>{
  const d=.0178,h=accent?.0113:[.0103,.0096,.0085,.0080,.0084,.0092][row],topW=w-.0035,topD=d-.0045,ring=vaCapRing(w,d),top=vaCapRing(topW,topD),positions:number[]=[],indices:number[]=[],n=ring.length,tilt=[-.035,-.09,-.045,.035,.11,.18][row];
  const height=(x:number,z:number)=>h+z*tilt+(accent?-.0011*(1-Math.min(1,(x/.006)**2+(z/.006)**2)):w>.095?.00035*(1-Math.min(1,(z/(topD/2))**2)):-.00065*(1-Math.min(1,(x/(topW/2))**2)));
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){const mix=[0,0,.95,1][j],p=ring[i].clone().lerp(top[i],mix),y=j===0?0:j===1?.0014:height(p.x,p.y)-(j===2?.0007:0);positions.push(p.x,y,p.y);}
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;indices.push(a,a+n,b,b,a+n,b+n);}
  // Three concentric rings make the cylindrical finger dish a real surface.
  for(let j=1;j<=3;j++)for(let i=0;i<n;i++){const f=1-j/4,p=top[i].clone().multiplyScalar(f);positions.push(p.x,height(p.x,p.y),p.y);}
  for(let j=3;j<6;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;indices.push(a,a+n,b,b,a+n,b+n);}
  const center=positions.length/3;positions.push(0,height(0,0),0);for(let i=0;i<n;i++)indices.push(6*n+i,center,6*n+(i+1)%n);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return {g,h,tilt,height,topW,topD};
 };
 vaKeys.forEach((key,index)=>{
  const bed=.0160+(.0655-key.z)/.131*.006;
  let cap:THREE.Mesh;
  if(key.iso){
   const shape=new THREE.Shape(),a=key.w/2,b=(pitch+.0178)/2;shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a+.25*pitch,b);shape.lineTo(-a+.25*pitch,.0006);shape.lineTo(-a,.0006);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:.0088,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0008,bevelSegments:3,curveSegments:4});g.rotateX(Math.PI/2);g.translate(0,.0082,0);cap=new THREE.Mesh(g,material('#dadfd5',.62));
  }else{const body=vaCap(key.w,key.row,!!key.color);cap=new THREE.Mesh(body.g,material(key.color??'#dadfd5',.62));}
  cap.position.set(key.x,bed,key.z);cap.name='Varmilo '+(key.label||'space')+' keycap';cap.castShadow=cap.receiveShadow=true;keyboard.add(cap);
  // Separate, curved label patches use one atlas while every sculpted key remains editable.
  const labelW=Math.min(key.w-.0043,key.label.length>1?.024:.0136),labelD=key.iso?.027:.0127,patch=new THREE.PlaneGeometry(labelW,labelD,6,6);patch.rotateX(-Math.PI/2);const p=patch.getAttribute('position'),uv=patch.getAttribute('uv'),profile=vaCap(key.w,key.row,!!key.color);
  for(let j=0;j<p.count;j++){const x=p.getX(j),z=p.getZ(j);p.setXYZ(j,key.x+x,bed+(key.iso?.0089:profile.height(x,z))+.00025,key.z+z);uv.setXY(j,((index%16)+uv.getX(j))/16,1-(Math.floor(index/16)+(1-uv.getY(j)))/6);}
  patch.computeVertexNormals();vaLegendGeometry.push(patch);
  // Visible switch housings keep the key gaps appropriately light instead of a black grid.
  const stem=new THREE.Mesh(new THREE.BoxGeometry(.012,.003,.012),vaPlate);stem.position.set(key.x,bed-.001,key.z);stem.name='Varmilo key switch housing';stem.castShadow=true;keyboard.add(stem);
  if(key.label==='F'||key.label==='J'){const homing=new THREE.Mesh(new THREE.BoxGeometry(.0032,.00035,.00065),material('#e4e4dc',.6));homing.position.set(key.x,bed+profile.height(0,.0043)+.0001,key.z+.0043);keyboard.add(homing);}
 });
 // Alpha-tested printed ink stays clear at the same scale as the modeled K2 legends.
 const vaInk=new K();for(const g of vaLegendGeometry)vaInk.add(g,vaLegendMaterial);const ink=vaInk.done('Varmilo printed Mac ISO legends');for(const child of [...ink.children]){child.castShadow=false;keyboard.add(child);}
 const badgeMap=textMap('VARMILO','#c8ccc3','#9a9d95',512,80);const badge=new THREE.Mesh(new THREE.PlaneGeometry(.033,.0042),new THREE.MeshStandardMaterial({map:badgeMap,roughness:.65}));badge.position.set(.142,.007,.06562);keyboard.add(badge);
 keyboard.userData.model={manufacturer:'Varmilo',model:'VA88Mac',keys:vaKeys.length,layout:'UK ISO Mac',dimensions:[.354,.033,.131]};ctx.attachWall(2,keyboard);
 await ctx.checkpoint?.(root);
 for(const[character,name,x]of[['stripe','LEGO Stripe Gremlins Brickheadz',.205],['gizmo','LEGO Gizmo Gremlins Brickheadz',.330]]as const){const figure=item(createBrickheadz(character),name);figure.position.set(x,.961,-1.692);ctx.attachWall(2,figure);await ctx.checkpoint?.(root);}
 const hubObject=item(createNestHub(),'Google Nest Hub clock display');hubObject.position.set(.455,.961,-1.655);hubObject.rotation.y=-.10;ctx.attachWall(2,hubObject);
 await ctx.checkpoint?.(root);
 return root;
}
