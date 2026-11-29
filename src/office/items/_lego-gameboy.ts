import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {canvasTexture,material,type V} from './storage';
import {item} from '../context';

type P=[number,number];
/** LEGO72046, checked against its product photographs and instruction pages94–103.
 * Native case88×140mm; +Zfront, Y0 is the black stand's shelf contact.
 * Panels, controls, cartridge, cavities and stand are geometry. Only flat print
 * graphics use authored canvas maps; no whole-object photograph is mapped. */
export function createLegoGameBoy():THREE.Group{
 const root=new THREE.Group(),console=new THREE.Group();console.name='Game Boy brick-built console';
 const body=material('#d9dcd9',.32),edge=material('#c6ccc9',.36),bezel=material('#6c726e',.36),dark=material('#242b2c',.48),black=material('#111719',.39),magenta=material('#b60c71',.26),ink='#16446c';
 let seq=0;
 const add=(name:string,g:THREE.BufferGeometry,m:THREE.Material,p:V=[0,0,0],r:V=[0,0,0],parent:THREE.Group=console)=>{const o=new THREE.Mesh(g,m);o.name=`Game Boy:${name}:${seq++}`;o.position.fromArray(p);o.rotation.set(...r);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const box=(name:string,size:V,p:V,m=body,r:V=[0,0,0],round=.00012,parent=console)=>add(name,new RoundedBoxGeometry(...size,1,Math.min(round,...size.map(v=>v*.35))),m,p,r,parent);
 const cylinder=(name:string,rad:number,h:number,p:V,m:THREE.Material,r:V=[0,0,0],rb=rad,parent=console)=>add(name,new THREE.CylinderGeometry(rad,rb,h,40),m,p,r,parent);
 const print=(name:string,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,p:V,r:V=[0,0,0],W=1024,H=256)=>{const map=canvasTexture(W,H,draw);const m=new THREE.MeshStandardMaterial({map,transparent:true,alphaTest:.12,roughness:.46,metalness:0});const o=add(name,new THREE.PlaneGeometry(w,h),m,p,r);o.castShadow=false;return o;};
 const text=(s:string,color=ink,font='bold 70px Arial')=>(c:CanvasRenderingContext2D)=>{c.fillStyle=color;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(s,512,128,1000);};
 const profile=(w:number,h:number,bottom=0,tl=.0032,tr=.0032,br=.024,bl=.0064):P[]=>{
  const pts:P[]=[];const arc=(x:number,y:number,r:number,a:number,b:number)=>{for(let i=0;i<=16;i++){const t=a+(b-a)*i/16;pts.push([x+Math.cos(t)*r,y+Math.sin(t)*r]);}};
  pts.push([-w/2+bl,bottom],[w/2-br,bottom]);arc(w/2-br,bottom+br,br,-Math.PI/2,0);pts.push([w/2,bottom+h-tr]);arc(w/2-tr,bottom+h-tr,tr,0,Math.PI/2);pts.push([-w/2+tl,bottom+h]);arc(-w/2+tl,bottom+h-tl,tl,Math.PI/2,Math.PI);pts.push([-w/2,bottom+bl]);arc(-w/2+bl,bottom+bl,bl,Math.PI,Math.PI*1.5);return pts;
 };
 const outer=profile(.088,.140);
 const extrude=(name:string,poly:P[],depth:number,z:number,m:THREE.Material,holes:P[][]=[])=>{
  const shape=new THREE.Shape();shape.moveTo(...poly[0]);for(const p of poly.slice(1))shape.lineTo(...p);shape.closePath();
  for(const poly of holes){const h=new THREE.Path();h.moveTo(...poly[0]);for(const p of poly.slice(1))h.lineTo(...p);h.closePath();shape.holes.push(h);}
  return add(name,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12}),m,[0,0,z]);
 };
 const clip=(poly:P[],x0:number,x1:number,y0:number,y1:number)=>{
  for(const [axis,v,greater]of[[0,x0,true],[0,x1,false],[1,y0,true],[1,y1,false]] as const){const next:P[]=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ai=greater?a[axis]>=v:a[axis]<=v,bi=greater?b[axis]>=v:b[axis]<=v;if(ai)next.push(a);if(ai!==bi){const t=(v-a[axis])/(b[axis]-a[axis]);next.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}poly=next;}return poly;
 };
 const panel=(name:string,x0:number,x1:number,y0:number,y1:number,m=body,z=.010,d=.0032,outline=outer)=>{
  const p=clip(outline,x0+.00007,x1-.00007,y0+.00007,y1-.00007);if(p.length>2)return extrude(name,p,d,z,m);
 };
 // Hollow perimeter wall; the different front/back plate courses remain visible.
 const inner=profile(.0816,.1336,.0032,.001,.001,.0208,.0032).reverse();
 for(let layer=0;layer<3;layer++)extrude('perimeter casing plate course',outer,.00786,-.014+layer*.008,body,[inner]);
 // Thin inner structure behind the separate front tiles, with an open rear GamePak slot.
 panel('front internal web',-.040,.040,.004,.136,edge,.0068,.003);
 const levels=[0,.008,.040,.072,.096,.128,.140];
 for(const [x0,x1]of[[-.044,-.036],[.036,.044]])for(let i=0;i<levels.length-1;i++)panel('outer curved edge tile',x0,x1,levels[i],levels[i+1]);
 for(const [x0,x1]of[[-.036,-.028],[-.028,.028],[.028,.036]])panel('top power trim',x0,x1,.132,.140);
 for(const [x0,x1]of[[-.036,.020],[.020,.028],[.028,.036]])panel('branding tile',x0,x1,.064,.072);
 // Larger vertical LEGO tiles around the five-stud cross and white rockers.
 const lowerPanels:[number,number,number,number][]=[[-.036,-.020,.056,.064],[-.020,-.012,.056,.064],[-.012,.004,.032,.064],[.004,.020,.032,.064],[.020,.036,.032,.064],[-.036,-.028,.016,.032],[-.036,-.028,0,.016],[-.028,-.004,0,.016],[-.004,.004,0,.016]];
 for(const[x0,x1,y0,y1]of lowerPanels)panel('lower front tile',x0,x1,y0,y1);
 for(const x of[-.032,-.016])for(const y of[.036,.052])panel('Dpad corner surround',x-.004,x+.004,y-.004,y+.004);
 panel('printed quarter-round speaker corner',.004,.036,0,.032);
 // Screen surround: asymmetric lower-right corner and an actual recessed card opening.
 const surround=profile(.072,.060,.074,.0016,.0016,.008,.0016);
 const hole:P[]=[[-.022,.080],[-.022,.128],[.030,.128],[.030,.080]];
 extrude('bezel backing ring',surround,.002,.0108,bezel,[hole]);
 const bars:[number,number,number,number][]=[[-.036,-.022,.080,.094],[-.036,-.022,.094,.106],[-.036,-.022,.106,.120],[-.036,-.022,.120,.128],[-.036,.016,.128,.134],[.016,.036,.128,.134],[.030,.036,.100,.128],[.030,.036,.080,.100],[-.036,-.020,.074,.080],[-.020,.020,.074,.080],[.020,.036,.074,.080]];
 for(const[x0,x1,y0,y1]of bars)panel('bezel surface tile',x0,x1,y0,y1,bezel,.0128,.0024,surround);
 // The lenticular/printed screen is unlit. Its pixel typography and fine grid
 // provide the photographed boot-screen appearance without digital-display glow.
 const lcd=canvasTexture(1024,960,c=>{
  const gradient=c.createLinearGradient(0,0,1024,960);gradient.addColorStop(0,'#8a9451');gradient.addColorStop(.5,'#949c56');gradient.addColorStop(1,'#7c8845');c.fillStyle=gradient;c.fillRect(0,0,1024,960);
  c.fillStyle='rgba(72,83,31,.10)';for(let y=0;y<960;y+=6)c.fillRect(0,y,1024,1);for(let x=0;x<1024;x+=6)c.fillRect(x,0,1,960);
  const glyph:Record<string,string[]>={N:['10001','11001','11001','10101','10011','10011','10001'],i:['00100','00000','01100','00100','00100','00100','01110'],n:['00000','00000','11110','10001','10001','10001','10001'],t:['00100','00100','11111','00100','00100','00100','00011'],e:['00000','00000','01110','10001','11111','10000','01111'],d:['00001','00001','01111','10001','10001','10001','01111'],o:['00000','00000','01110','10001','10001','10001','01110']};
  c.fillStyle='#29361c';let x=247;for(const ch of'Nintendo'){for(let y=0;y<7;y++)for(let j=0;j<5;j++)if(glyph[ch][y][j]==='1')c.fillRect(x+j*11,441+y*13,11,13);x+=66;}c.font='27px Arial';c.fillText('®',x-3,454);
 });
 const screen=add('Nintendo boot screen',new THREE.PlaneGeometry(.052,.048),new THREE.MeshStandardMaterial({map:lcd,roughness:.35}),[.004,.104,.0123]);screen.castShadow=false;
 const lens=add('clear screen film',new THREE.PlaneGeometry(.0522,.0482),new THREE.MeshPhysicalMaterial({color:'#d7dfbd',roughness:.19,transparent:true,opacity:.055,depthWrite:false,clearcoat:.4,envMapIntensity:.12}),[.004,.104,.0143]);lens.castShadow=false;
 print('dot matrix header',.068,.0041,c=>{c.strokeStyle='#a32168';c.lineWidth=11;for(const[a,b]of[[0,245],[830,1020]]){c.beginPath();c.moveTo(a,76);c.lineTo(b,76);c.stroke();}c.strokeStyle='#16446c';for(const[a,b]of[[0,245],[830,1020]]){c.beginPath();c.moveTo(a,150);c.lineTo(b,150);c.stroke();}c.fillStyle='#e9e9df';c.font='65px Arial';c.textBaseline='middle';c.textAlign='center';c.fillText('DOT MATRIX WITH STEREO SOUND',542,123,555);},[0,.131,.01536]);
 cylinder('red battery indicator',.00085,.0003,[-.029,.106,.0155],material('#e54624',.32),[Math.PI/2,0,0]);
 print('BATTERY legend',.009,.0020,text('BATTERY','#ecece1','bold 140px Arial'),[-.029,.1018,.0154]);
 print('Nintendo GAME BOY branding',.062,.0068,c=>{c.fillStyle=ink;c.textBaseline='middle';c.font='bold 92px Arial';c.textAlign='left';c.fillText('Nintendo',0,146,335);c.font='italic 138px Arial';c.fillText('GAME BOY',340,143,630);c.font='42px Arial';c.fillText('TM',970,200);},[-.004,.068,.01335]);
 print('power OFF ON print',.019,.005,c=>{c.strokeStyle='#929b96';c.fillStyle='#929b96';c.lineWidth=8;c.beginPath();c.roundRect(20,76,980,140,65);c.stroke();c.font='bold 100px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('◀OFF·ON▶',512,148);for(let x=170;x<360;x+=46)c.fillRect(x,5,18,62);},[-.023,.137,.0134]);
 // Five individual studded black +Control Pad elements.
 box('Dpad recessed carrier',[.0244,.0244,.0012],[-.024,.044,.0102],dark);
 for(const[dx,dy]of[[0,0],[-.008,0],[.008,0],[0,-.008],[0,.008]]){
  box('Dpad cross tile',[.00785,.00785,.0032],[-.024+dx,.044+dy,.0126],black);
  cylinder('Dpad exposed stud',.0024,.0016,[-.024+dx,.044+dy,.015],black,[Math.PI/2,0,0]);
  print('Dpad stud LEGO mark',.0037,.0015,text('LEGO','#454c4b','bold 170px Arial'),[-.024+dx,.044+dy,.01585]);
 }
 // The two magenta round tiles, and blue print below each (B lower than A).
 for(const[label,x,y]of[['B',.016,.040],['A',.032,.048]] as const){
  cylinder(`${label} button rim`,.00765,.0009,[x,y,.0136],edge,[Math.PI/2,0,0]);
  cylinder(`${label} button`,.0072,.0023,[x,y,.015],magenta,[Math.PI/2,0,0],.0072);
  const cap=new THREE.SphereGeometry(1,40,16,0,Math.PI*2,0,Math.PI/2);cap.scale(.0068,.0006,.0068);add(`${label} curved tile cap`,cap,magenta,[x,y,.01615],[Math.PI/2,0,0]);
  print(`${label} blue lettering`,.0038,.0034,c=>{c.fillStyle=ink;c.font='bold 210px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,128,128);},[x+.001,y-.0108,.0134],[0,0,.30],256,256);
 }
 // The white SELECT/START rockers sit on a matching front tile.
 panel('SELECT START front surround',-.028,.004,.016,.032);
 for(const[label,x]of[['SELECT',-.020],['START',-.004]] as const){
  box(`${label} curved back`,[.0148,.0065,.0052],[x,.025,.0131],body,[0,0,.15],.0028);
  box(`${label} sloped printed face`,[.0152,.0046,.0020],[x,.0217,.0158],body,[-.25,0,.15],.00025);
  print(`${label} legend`,.0142,.0035,text(label,ink,'bold 143px Arial'),[x,.0216,.0169],[-.25,0,.15]);
 }
 print('six printed speaker slots',.029,.030,c=>{c.strokeStyle='#7f8783';c.lineWidth=29;c.lineCap='round';for(let i=0;i<6;i++){const x=88+i*154,y=174-i*17;c.beginPath();c.moveTo(x,y);c.lineTo(x,766-i*17);c.stroke();}},[.0243,.0124,.0134],[0,0,.20],1024,1024);
 print('PHONES headphone print',.019,.0070,c=>{c.fillStyle='#8f9993';c.strokeStyle='#8f9993';c.lineWidth=9;c.beginPath();c.roundRect(22,20,978,147,70);c.stroke();c.font='bold 96px Arial';c.textBaseline='middle';c.fillText('PHONES',332,100,645);c.beginPath();c.arc(175,94,57,Math.PI,0);c.stroke();c.fillRect(106,89,22,45);c.fillRect(221,89,22,45);for(const x of[258,300,342])c.fillRect(x,173,11,80);},[-.014,.0060,.0134]);
 // Top power slider, bottom audio jack and the actual side controls.
 box('power slider dark slot',[.019,.0012,.008],[-.023,.1403,-.001],dark);
 box('power slider',[.008,.0025,.006],[-.018,.1415,-.001],edge);cylinder('power exposed black stud',.0024,.0016,[-.018,.1432,-.001],black);
 cylinder('headphone dark socket',.0022,.0004,[-.014,.0001,0],black,[0,0,0]);
 for(const side of[-1,1]){
  const wheelY=side>0?.069:.112;
  box('side wheel recessed opening',[.002,.015,.009],[side*.0435,wheelY,0],dark);
  cylinder(side>0?'volume wheel':'contrast wheel',.005,.003,[side*.0441,wheelY,0],black,[0,0,Math.PI/2]);
  for(let j=0;j<24;j++){const a=j*Math.PI/12;box('control wheel knurl',[.0034,.00055,.0008],[side*.0441,wheelY+Math.sin(a)*.005,Math.cos(a)*.005],black,[a,0,0],.00008);}
  print(side>0?'VOL legend':'CONTRAST legend',.019,.0028,text(side>0?'VOL ▶':'CONTRAST','#78827c','bold 150px Arial'),[side*.04435,wheelY, .0075],[0,side*Math.PI/2,Math.PI/2]);
 }
 box('EXT connector recess',[.001,.010,.007],[.0445,.112,0],dark);
 for(const y of[.108,.116])box('EXT connector metal rail',[.0015,.0013,.007],[.045,.0+y,0],edge);
 print('EXT. CONNECTOR lettering',.031,.0028,text('EXT. CONNECTOR','#78827c','bold 135px Arial'),[.0446,.112,.008],[0,Math.PI/2,Math.PI/2]);
 // Rear battery grille tiles: actual open bars instead of a smooth back slab.
 box('rear grille dark cavity',[.065,.050,.001],[0,.042,-.0105],dark);
 for(let ix=0;ix<4;ix++)for(let iy=0;iy<6;iy++){
  const x=-.024+ix*.016,y=.022+iy*.008;
  for(const dy of[-.0036,0,.0036])box('rear grille slat',[.0157,.00085,.0032],[x,y+dy,-.0144],body);
  for(const dx of[-.0076,.0076])box('rear grille end',[.0008,.0068,.0032],[x+dx,y,-.0144],body);
 }
 panel('rear battery door lower',-.032,.032,.003,.018,body,-.016,.002);
 for(const x of[-.036,.036])for(let row=0;row<8;row++)box('rear side brick course',[.0078,.0158,.0032],[x,.008+row*.016,-.0144],body);
 print('rear serial',.029,.003,text('G19890421','#677e81','bold 120px Arial'),[0,.073,-.0163],[0,Math.PI,0]);
 // A brick-built GamePak in the open rear slot, with its exposed anti-stud side.
 box('GamePak slot inner',[.058,.060,.001],[0,.109,-.0108],dark);
 const cart=material('#a7aca9',.36);
 box('GamePak back web',[.0558,.0558,.0014],[0,.111,-.0142],cart);
 for(const x of[-.027,.027])box('GamePak side wall',[.002,.056,.0032],[x,.111,-.0165],cart);
 for(const y of[.084,.139])box('GamePak end wall',[.056,.002,.0032],[0,y,-.0165],cart);
 for(const y of[.122,.110])box('GamePak rib',[.053,.0012,.0032],[0,y,-.0165],cart);
 const tube=(x:number,y:number,r=.0024)=>{const ring=new THREE.Shape();ring.absarc(0,0,r,0,Math.PI*2,false);const hole=new THREE.Path();hole.absarc(0,0,r*.68,0,Math.PI*2,true);ring.holes.push(hole);add('GamePak hollow underside tube',new THREE.ExtrudeGeometry(ring,{depth:.0032,bevelEnabled:false,curveSegments:24}),cart,[x,y,-.0182]);add('GamePak tube cavity',new THREE.CircleGeometry(r*.68,24),dark,[x,y,-.01505],[0,Math.PI,0]);};
 for(const x of[-.020,-.012,-.004,.004,.012,.020])tube(x,.132);
 for(const x of[-.016,0,.016])tube(x,.116,.0028);for(const x of[-.008,.008])tube(x,.101,.0028);
 for(const x of[-.024,.024])for(const y of[.091,.099,.107])tube(x,y,.0012);
 box('GamePak top lip',[.0558,.0032,.005],[0,.141,-.0155],cart);
 print('GamePak header',.046,.004,text('Nintendo GAME BOY','#d7dcda','italic 117px Arial'),[0,.137,-.0183],[0,Math.PI,0]);
 // Correct backward lean, supported by the two steep LEGO stand slopes.
 const angle=-.17;console.rotation.x=angle;console.position.set(0,.0064+.014*Math.sin(-angle),.008);root.add(console);
 const stand=new THREE.Group();stand.name='Game Boy:6 by 8 stud black display stand';root.add(stand);
 box('stand 8 by 6 base',[.064,.0032,.048],[0,.0016,-.006],black,[0,0,0],.0001,stand);
 for(let x=-.028;x<.032;x+=.008)for(let z=-.026;z<.018;z+=.008)cylinder('stand exposed stud',.0024,.0016,[x,.004,z],black,[0,0,0],.0024,stand);
 for(const x of[-.016,.016]){
  const shape=new THREE.Shape();shape.moveTo(-.030,.0032);shape.lineTo(-.0052,.0032);shape.lineTo(-.0108,.0352);shape.lineTo(-.0268,.0352);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:false});g.rotateY(-Math.PI/2);g.translate(x+.008,0,0);add('stand steep slope',g,black,[0,0,0],[0,0,0],stand);
 }
 box('stand support bridge',[.048,.0032,.016],[0,.0368,-.0188],black,[0,0,0],.0001,stand);
 for(const x of[-.016,.016])box('stand front tile',[.032,.0032,.024],[x,.0048,.006],black,[0,0,0],.0001,stand);
 cylinder('stand locating pin',.0016,.0064,[0,.0064,.006],black,[0,0,0],.0016,stand);
 root.name='LEGO Nintendo Game Boy';return item(root,root.name);
}
