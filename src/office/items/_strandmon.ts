import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

type P = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** IKEA STRANDMON, Nordvalla dark grey. Front +Z, feet on Y=0; metres. */
export function createStrandmon(): THREE.Group {
  const chair = new THREE.Group();
  chair.name = 'STRANDMON editable upholstered construction';
  const add = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material, position: P = [0, 0, 0]) => {
    const object = new THREE.Mesh(geometry, material); object.name = name; object.position.set(...position);
    object.castShadow = object.receiveShadow = true; chair.add(object); return object;
  };
  const canvas = (size: number, draw: (context: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d')!);
    return new THREE.CanvasTexture(c);
  };
  // A neutral, small-scale 2/2 twill. UVs below are in metres; one 40mm tile
  // contains 64 yarns. The map contains no photographic shading or room light.
  let seed = 1703;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  const weave = canvas(512, c => {
    const d = c.createImageData(512, 512), yarn = Array.from({ length: 64 }, () => (random() - .5) * 9);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const warp = Math.floor(x / 8), weft = Math.floor(y / 8), over = ((warp - weft + 128) % 4) < 2;
      const a = ((over ? x : y) % 8 + .5) / 8, ridge = Math.sin(a * Math.PI), fibre = (random() - .5) * 18;
      const value = 178 + 13 * ridge + yarn[over ? warp : weft] + fibre + 2 * Math.sin(x * .13 + y * .09);
      const k = (y * 512 + x) * 4; d.data[k] = value; d.data[k + 1] = value + 1; d.data[k + 2] = value + 1; d.data[k + 3] = 255;
    } c.putImageData(d, 0, 0);
  });
  weave.colorSpace = THREE.SRGBColorSpace; weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(25, 25); weave.anisotropy = 8;
  const bump = weave.clone(); bump.colorSpace = THREE.NoColorSpace; bump.needsUpdate = true;
  const fabric = new THREE.MeshPhysicalMaterial({ name: 'Nordvalla dark grey fine twill', color: '#767777', map: weave, bumpMap: bump, bumpScale: .00016, roughness: .92, metalness: 0, sheen: .24, sheenColor: '#b0b2b2', sheenRoughness: .9 });
  const welt = fabric.clone(); welt.name = 'Nordvalla fabric covered seam cord'; welt.color.set('#6e7273');
  const seam = new THREE.MeshStandardMaterial({ name: 'Recessed upholstery stitching', color: '#454b4d', roughness: 1 });
  const under = new THREE.MeshStandardMaterial({ name: 'Chair underside black dust cover', color: '#222529', roughness: 1 });
  const woodMap = canvas(256, c => { c.fillStyle = '#9e8a76'; c.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x++) { c.strokeStyle = `rgba(35,22,13,${.04 + random() * .11})`; c.lineWidth = .5 + random(); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 3, 70, x - 3, 170, x + 2, 256); c.stroke(); } });
  woodMap.colorSpace = THREE.SRGBColorSpace; woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  const wood = new THREE.MeshPhysicalMaterial({ name: 'Tinted brown solid wood tapered legs', color: '#2a211b', map: woodMap, roughness: .42, clearcoat: .2, clearcoatRoughness: .42 });
  const felt = new THREE.MeshStandardMaterial({ name: 'Dark felt foot pads', color: '#272727', roughness: 1 });
  const setPhysicalUV = (g: THREE.BufferGeometry, plane: 'xy' | 'xz' | 'zy' = 'xy') => {
    const p = g.getAttribute('position'), uv: number[] = [];
    for (let i = 0; i < p.count; i++) uv.push(plane === 'zy' ? p.getZ(i) : p.getX(i), plane === 'xz' ? p.getZ(i) : p.getY(i));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  };
  const subdividePanels = (geometry: THREE.BufferGeometry, level: number, axis: 'z' | 'all' = 'z') => {
    const input = geometry.index ? geometry.toNonIndexed() : geometry, p = input.getAttribute('position'), positions: number[] = [];
    const push = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, depth: number) => {
      if (!depth) { for (const point of [a, b, c]) positions.push(point.x, point.y, point.z); return; }
      const ab = a.clone().add(b).multiplyScalar(.5), bc = b.clone().add(c).multiplyScalar(.5), ca = c.clone().add(a).multiplyScalar(.5), next = depth - 1;
      push(a, ab, ca, next); push(ab, b, bc, next); push(ca, bc, c, next); push(ab, bc, ca, next);
    };
    for (let i = 0; i < p.count; i += 3) {
      const a = V(p.getX(i), p.getY(i), p.getZ(i)), b = V(p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)), c = V(p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      const flat = Math.abs(a.z - b.z) + Math.abs(a.z - c.z) < 1e-7 || (axis === 'all' && (Math.abs(a.x - b.x) + Math.abs(a.x - c.x) < 1e-7 || Math.abs(a.y - b.y) + Math.abs(a.y - c.y) < 1e-7));
      push(a, b, c, flat ? level : 0);
    }
    if (input !== geometry) input.dispose();
    geometry.dispose();
    const raw = new THREE.BufferGeometry(); raw.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const result = mergeVertices(raw, 1e-6); raw.dispose(); return result;
  };
  // Rounded profiles need only a few segments; broad panels retain subdivisions for their deformations.
  const rounded = (name: string, size: P, radius: number, material: THREE.Material, position: P) => add(name, setPhysicalUV(new RoundedBoxGeometry(...size, 3, radius)), material, position);
  const cord = (name: string, points: THREE.Vector3[], radius = .0012, material: THREE.Material = welt, closed = false) => {
    const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
    // Seam tessellation follows physical length, rather than multiplying already sampled points.
    const g = new THREE.TubeGeometry(curve, Math.max(24, Math.min(128, Math.ceil(curve.getLength() / .015))), radius, 4, closed); setPhysicalUV(g);
    return add(name, g, material);
  };
  const buttons = [-.216, -.108, 0, .108, .216];
  const backFront = (x: number, y: number) => {
    const t = THREE.MathUtils.clamp((y - .385) / .605, 0, 1), width = .255 + .035 * t;
    let z = -.063 - .435 * (y - .39) + .022 * Math.sin(Math.PI * t) * Math.max(0, 1 - (x / width) ** 2);
    for (const bx of buttons) {
      const dx = x - bx, dy = y - .655;
      z -= .018 * Math.exp(-((dx / .022) ** 2) - (dy / .024) ** 2);
      // Soft, long tension folds above and below each pulled-in button.
      z -= .0055 * Math.exp(-((dx / (.006 + .07 * Math.abs(dy))) ** 2) - (dy / .075) ** 2);
      z += .0020 * Math.exp(-(((Math.abs(dx) - .022) / .013) ** 2) - (dy / .058) ** 2);
    } return z;
  };
  // The back is one closed, reclining upholstered volume. Its dimples deform
  // the cloth itself rather than placing five black circles on a flat panel.
  // A conforming panel grid is dense near the buttons and coarser over gently curved cloth.
  // The boundary remains straight, joining the rounded edges without gaps after deformation.
  const backBase = new RoundedBoxGeometry(.58, .605, .142, 6, .032);
  const backInput = backBase.index ? backBase.toNonIndexed() : backBase, backPoints = backInput.getAttribute('position'), backPositions: number[] = [];
  for (let i = 0; i < backPoints.count; i += 3) {
    if ([0, 1, 2].every(offset => Math.abs(backPoints.getZ(i + offset) - .071) < 1e-6)) continue;
    for (let offset = 0; offset < 3; offset++) backPositions.push(backPoints.getX(i + offset), backPoints.getY(i + offset), backPoints.getZ(i + offset));
  }
  const gridLines = (half: number, extra: number[]) => [...new Set([
    ...Array.from({ length: 21 }, (_, i) => -half + i / 20 * half * 2), ...extra.filter(value => value > -half && value < half),
  ])].sort((a, b) => a - b);
  const tuftY = .655 - .6875, tuftScale = .89 + .11 * ((.655 - .385) / .605);
  const backX = gridLines(.258, buttons.flatMap(x => [-.04, -.025, -.012, 0, .012, .025, .04].map(offset => (x + offset) / tuftScale)));
  const backY = gridLines(.2705, [-.075, -.055, -.035, -.02, -.01, 0, .01, .02, .035, .055, .075].map(offset => tuftY + offset));
  for (let row = 0; row < backY.length - 1; row++) for (let column = 0; column < backX.length - 1; column++) {
    const a = [backX[column], backY[row], .071], b = [backX[column + 1], backY[row], .071];
    const c = [backX[column], backY[row + 1], .071], d = [backX[column + 1], backY[row + 1], .071];
    backPositions.push(...a, ...b, ...d, ...a, ...d, ...c);
  }
  if (backInput !== backBase) backInput.dispose();
  backBase.dispose();
  const backRaw = new THREE.BufferGeometry(); backRaw.setAttribute('position', new THREE.Float32BufferAttribute(backPositions, 3));
  const backGeo = mergeVertices(backRaw, 1e-6); backRaw.dispose();
  const bp = backGeo.getAttribute('position');
  for (let i = 0; i < bp.count; i++) {
    const ox = bp.getX(i), oy = bp.getY(i), oz = bp.getZ(i), y = oy + .6875, t = (y - .385) / .605;
    const x = ox * (.89 + .11 * t), front = backFront(x, y), face = THREE.MathUtils.smoothstep(oz, -.04, .065);
    const edgeFade=THREE.MathUtils.smoothstep(.258-Math.abs(ox),0,.018)*THREE.MathUtils.smoothstep(.2705-Math.abs(oy),0,.018);
    const z = -.063 - .435 * (y - .39) - .071 + oz + face * edgeFade * (front - (-.063 - .435 * (y - .39)));
    bp.setXYZ(i, x, y, z);
  }
  backGeo.computeVertexNormals(); setPhysicalUV(backGeo); add('Reclining back upholstery with five pulled tufts', backGeo, fabric);
  for (const x of buttons) {
    const y = .655, z = backFront(x, y) + .004;
    const g = new THREE.SphereGeometry(.0097, 12, 8); g.scale(1, 1, .24); setPhysicalUV(g);
    add('Fabric covered recessed back button', g, fabric, [x, y, z]);
  }
  // Lower apron stays visibly separate from the removable seat cushion.
  const apron = add('Soft rounded upholstered lower apron',subdividePanels(new RoundedBoxGeometry(.684,.235,.696,4,.056),3,'all'),fabric,[0,.2675,.116]);setPhysicalUV(apron.geometry);
  const ap = apron.geometry.getAttribute('position');
  for(let i=0;i<ap.count;i++){const x=ap.getX(i),y=ap.getY(i),z=ap.getZ(i),front=THREE.MathUtils.smoothstep(z,.24,.33),puff=.012*Math.max(0,1-(x/.286)**2)**2*Math.max(0,1-(y/.0615)**2)**2*front;ap.setXYZ(i,x*(.94+.06*(y/.235+.5)),y,z+puff);} apron.geometry.computeVertexNormals();
  rounded('Recessed underside dust cover', [.61, .012, .59], .005, under, [0, .145, .102]);
  const seatPositions: number[] = [], seatUV: number[] = [], seatIndices: number[] = [], ringSegments=64;
  const outlines=new Map<number,THREE.Vector2[]>();
  const seatOutline=(a:number,inset:number)=>{let outline=outlines.get(inset);if(!outline){const w=.682-2*inset,d=.540-2*inset,r=.058-inset*.25,path=new THREE.Shape();path.moveTo(w/2-r,d/2);path.lineTo(-w/2+r,d/2);path.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);path.lineTo(-w/2,-d/2+r);path.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);path.lineTo(w/2-r,-d/2);path.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);path.lineTo(w/2,d/2-r);path.quadraticCurveTo(w/2,d/2,w/2-r,d/2);path.closePath();outline=path.getSpacedPoints(ringSegments);outline[ringSegments].copy(outline[0]);outlines.set(inset,outline);}const q=outline[Math.min(ringSegments,Math.round(a/(Math.PI*2)*ringSegments))],x=q.x*(.80+.20*(q.y+.27)/.54);return [x,q.y+.210];};
  const seatRings=[[.372,.025],[.375,.012],[.383,.002],[.425,0],[.439,.007],[.446,.024]];
  for(const [y,inset] of seatRings)for(let j=0;j<=ringSegments;j++){const [x,z]=seatOutline(j/ringSegments*Math.PI*2,inset);seatPositions.push(x,y,z);seatUV.push(x,z);}
  for(let r=0;r<seatRings.length-1;r++)for(let j=0;j<ringSegments;j++){const a=r*(ringSegments+1)+j;seatIndices.push(a,a+1,a+ringSegments+1,a+1,a+ringSegments+2,a+ringSegments+1);}
  // Soft, almost flat cushion crown, with a rounded plan outline independent
  // of its shallow thickness. This avoids a sharp rectangular seat slab.
  let previous=(seatRings.length-1)*(ringSegments+1);
  for(const fraction of [.8,.6,.4,.2,0]){const start=seatPositions.length/3;for(let j=0;j<=ringSegments;j++){const [x,z]=seatOutline(j/ringSegments*Math.PI*2,.024);seatPositions.push(x*fraction,.446+.004*(1-fraction*fraction),.210+(z-.210)*fraction);seatUV.push(x*fraction,.210+(z-.210)*fraction);}for(let j=0;j<ringSegments;j++){seatIndices.push(previous+j,previous+j+1,start+j,previous+j+1,start+j+1,start+j);}previous=start;}
  const bottom=seatPositions.length/3;seatPositions.push(0,.372,.210);seatUV.push(0,.210);for(let j=0;j<ringSegments;j++)seatIndices.push(bottom,j+1,j);
  const seatGeo=new THREE.BufferGeometry();seatGeo.setAttribute('position',new THREE.Float32BufferAttribute(seatPositions,3));seatGeo.setAttribute('uv',new THREE.Float32BufferAttribute(seatUV,2));for(let i=0;i<seatIndices.length;i+=3){const a=seatIndices[i];seatIndices[i]=seatIndices[i+2];seatIndices[i+2]=a;}seatGeo.setIndex(seatIndices);seatGeo.computeVertexNormals();add('Removable softly crowned seat cushion',seatGeo,fabric);
  const seatLoop=(y:number,inset:number)=>Array.from({length:ringSegments},(_,j)=>{const [x,z]=seatOutline(j/ringSegments*Math.PI*2,inset);return V(x,y,z);});
  cord('Seat cushion upper sewn welt',seatLoop(.439,.007),.0013,welt,true);
  cord('Seat cushion lower sewn welt',seatLoop(.375,.012),.0012,welt,true);

  // Each side is a continuous upholstered silhouette: broad protective wing,
  // narrow waist, low sloping arm and a deep enclosing side below the seat.
  const profile = new THREE.Shape();
  profile.moveTo(-.365, .177);
  profile.bezierCurveTo(-.370, .270, -.373, .425, -.385, .588);
  profile.bezierCurveTo(-.382, .619, -.353, .632, -.331, .621);
  profile.bezierCurveTo(-.245, .587, -.096, .572, .086, .626);
  profile.bezierCurveTo(.153, .647, .169, .747, .170, .807);
  profile.bezierCurveTo(.178, .889, .150, .957, .206, .984);
  profile.bezierCurveTo(.260, 1.020, .347, .999, .402, .976);
  profile.bezierCurveTo(.455, .952, .463, .877, .449, .808);
  profile.bezierCurveTo(.428, .648, .352, .355, .302, .177);
  profile.bezierCurveTo(.142, .163, -.225, .158, -.365, .177);
  profile.closePath();
  // Shape coordinates are (-Z,Y); the extrusion is the padded side thickness.
  for (const side of [-1, 1]) {
    const original = new THREE.ExtrudeGeometry(profile, { depth: .073, steps: 1, bevelEnabled: true, bevelSize: .020, bevelThickness: .020, bevelSegments: 4, curveSegments: 16 });
    // Subdivide the large upholstered side faces before gently swelling them.
    // Bending only an extrusion's boundary leaves visible triangular facets.
    const source = original.getAttribute('position'), expanded: number[] = [];
    const triangle = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, level: number) => {
      if (!level) { for (const q of [a,b,c]) expanded.push(q.x,q.y,q.z); return; }
      const ab=a.clone().add(b).multiplyScalar(.5),bc=b.clone().add(c).multiplyScalar(.5),ca=c.clone().add(a).multiplyScalar(.5);
      triangle(a,ab,ca,level-1);triangle(ab,b,bc,level-1);triangle(ca,bc,c,level-1);triangle(ab,bc,ca,level-1);
    };
    for(let i=0;i<source.count;i+=3){const a=V(source.getX(i),source.getY(i),source.getZ(i)),b=V(source.getX(i+1),source.getY(i+1),source.getZ(i+1)),c=V(source.getX(i+2),source.getY(i+2),source.getZ(i+2));triangle(a,b,c,Math.abs(a.z-b.z)+Math.abs(a.z-c.z)<1e-7?2:0);}
    original.dispose();const raw=new THREE.BufferGeometry();raw.setAttribute('position',new THREE.Float32BufferAttribute(expanded,3));const g=mergeVertices(raw,1e-6);raw.dispose();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const z = -p.getX(i), y = p.getY(i), e = p.getZ(i) - .0365;
      const center = .313 + .023 * THREE.MathUtils.smoothstep(y, .39, .65) + .014 * THREE.MathUtils.smoothstep(y, .80, 1.0);
      const fullness = .008 * Math.sin(Math.PI * THREE.MathUtils.clamp((y - .17) / .84, 0, 1));
      const innerFlare=e<0?-.035*THREE.MathUtils.smoothstep(z,-.39,-.15)*THREE.MathUtils.smoothstep(y,.61,.80):0;
      const baseTaper=-.028*(1-THREE.MathUtils.smoothstep(y,.17,.65)),hem=y+.030*(1-THREE.MathUtils.smoothstep(y,.17,.29));
      p.setXYZ(i,side*(center+e+innerFlare+baseTaper+Math.sign(e)*fullness*(1-(e/.060)**2)),hem,z);
    }
    if(side<0){const index=g.index!;for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+2));index.setX(i+2,a);}}
    g.computeVertexNormals(); setPhysicalUV(g, 'zy'); const sideMesh=add(side < 0 ? 'Left continuous wing and arm side upholstery' : 'Right continuous wing and arm side upholstery', g, fabric);sideMesh.updateMatrixWorld(true);
    // The inner wing is the continuously flared inner face of this same
    // padded side volume, rather than a separate narrow ear or attached tube.
    // The front of each arm curls outwards into a fabric-covered scroll.
    const scrollFace=new THREE.Shape();
    scrollFace.moveTo(.282,.375);
    scrollFace.bezierCurveTo(.277,.447,.279,.533,.284,.576);
    scrollFace.bezierCurveTo(.273,.600,.287,.626,.315,.635);
    scrollFace.bezierCurveTo(.345,.648,.379,.636,.390,.615);
    scrollFace.bezierCurveTo(.403,.590,.387,.574,.365,.576);
    scrollFace.bezierCurveTo(.372,.523,.376,.448,.371,.375);
    scrollFace.quadraticCurveTo(.326,.370,.282,.375);scrollFace.closePath();
    const scrollGeo=subdividePanels(new THREE.ExtrudeGeometry(scrollFace,{depth:.047,bevelEnabled:true,bevelSize:.017,bevelThickness:.017,bevelSegments:5,curveSegments:16}),2),sgp=scrollGeo.getAttribute('position'),boundary=scrollFace.getSpacedPoints(64);
    const edgeDistance=(x:number,y:number)=>{let distance=Infinity;for(let j=0;j<boundary.length-1;j++){const a=boundary[j],b=boundary[j+1],dx=b.x-a.x,dy=b.y-a.y,t=THREE.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);distance=Math.min(distance,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));}return distance;};
    for(let i=0;i<sgp.count;i++){
      const x=sgp.getX(i),y=sgp.getY(i),z=sgp.getZ(i),edge=THREE.MathUtils.smoothstep(edgeDistance(x,y),0,.018),front=1-THREE.MathUtils.smoothstep(z,-.011,.005);
      let crown=.004*edge*front;
      // Cloth gathers are shallow deformations in the padded scroll itself.
      const radius=Math.hypot(x-.333,y-.598),angle=Math.atan2(y-.598,x-.333);
      for(const a of [.45,.95,1.48,2.0,2.5])crown-=.0008*Math.exp(-(((angle-a)/.045)**2))*THREE.MathUtils.smoothstep(radius,.025,.041)*edge*front;
      const buried=THREE.MathUtils.smoothstep(z,.010,.045),softX=.333+(x-.333)*(1-.40*buried);
      sgp.setXYZ(i,side*softX,y,.430-z+crown);
    }
    const si=scrollGeo.index!;if(side>0)for(let i=0;i<si.count;i+=3){const a=si.getX(i);si.setX(i,si.getX(i+2));si.setX(i+2,a);}
    scrollGeo.computeVertexNormals();setPhysicalUV(scrollGeo);const scrollMesh=add('Soft convex rolled arm front upholstery',scrollGeo,fabric);scrollMesh.updateMatrixWorld(true);
    const scrollSeam=new THREE.CatmullRomCurve3([
      V(side*.295,.379,.44),V(side*.294,.490,.44),V(side*.294,.566,.44),V(side*.297,.589,.44),
      V(side*.316,.612,.44),V(side*.346,.617,.44),V(side*.370,.604,.44),V(side*.370,.585,.44),V(side*.352,.579,.44),
    ],false,'centripetal'),frontRay=new THREE.Raycaster(),frontPoints:THREE.Vector3[]=[];
    for(const q of scrollSeam.getPoints(48)){frontRay.set(V(q.x,q.y,2),V(0,0,-1));const hit=frontRay.intersectObject(scrollMesh,false)[0];if(hit)frontPoints.push(hit.point.clone().add(V(0,0,.0006)));}
    const scrollWelt=cord('Surface fitted rolled arm scroll welt',frontPoints,.0007);scrollWelt.castShadow=false;
    // A broad, softly elliptical arm crown blends into the scroll and waist.
    const armCurve=new THREE.CatmullRomCurve3([V(side*.342,.609,.398),V(side*.346,.605,.310),V(side*.339,.594,.190),V(side*.326,.590,.045),V(side*.313,.610,-.055)]),armP:number[]=[],armUV:number[]=[],armI:number[]=[],ar=12,an=32;
    for(let row=0;row<=an;row++){const t=row/an,q=armCurve.getPoint(t),rx=.036+.013*THREE.MathUtils.smoothstep(t,0,.28),ry=.026;for(let j=0;j<=ar;j++){const a=j/ar*Math.PI*2;armP.push(q.x+Math.cos(a)*rx,q.y+Math.sin(a)*ry,q.z);armUV.push(q.z,j/ar*.2);}}
    for(let row=0;row<an;row++)for(let j=0;j<ar;j++){const a=row*(ar+1)+j;armI.push(a,a+ar+1,a+1,a+1,a+ar+1,a+ar+2);}
    for(const end of [0,1]){const q=armCurve.getPoint(end),center=armP.length/3;armP.push(q.x,q.y,q.z);armUV.push(q.z,.1);const ring=end*an*(ar+1);for(let j=0;j<ar;j++)end?armI.push(center,ring+j+1,ring+j):armI.push(center,ring+j,ring+j+1);}
    const armRaw=new THREE.BufferGeometry();armRaw.setAttribute('position',new THREE.Float32BufferAttribute(armP,3));armRaw.setAttribute('uv',new THREE.Float32BufferAttribute(armUV,2));armRaw.setIndex(armI);const armGeo=mergeVertices(armRaw,1e-6);armRaw.dispose();armGeo.computeVertexNormals();add('Broad softly rounded arm crown',armGeo,fabric);
    // Outer side panel welt follows the arm scroll, waist and wing crown.
    const seamPoints = [V(side * .385, .181, .426), V(side * .396, .351, .446), V(side * .396, .540, .420), V(side * .400, .602, .408), V(side * .378, .623, .370), V(side * .370, .592, .210), V(side * .360, .582, .053), V(side * .358, .635, -.105), V(side * .377, .786, -.166), V(side * .392, .931, -.185), V(side * .390, .984, -.250), V(side * .390, .974, -.372), V(side * .386, .860, -.449), V(side * .350, .460, -.363), V(side * .324, .178, -.277)];
    const seamRay=new THREE.Raycaster(),segments:THREE.Vector3[][]=[];let run:THREE.Vector3[]=[];
    // Only the arm/wing border is sewn; the old bottom outline had unsupported
    // segments. Project each sampled point onto the real padded side face.
    const seamCurve=new THREE.CatmullRomCurve3(seamPoints.slice(2,14));
    for(const q of seamCurve.getPoints(72)){seamRay.set(V(side*2,q.y,q.z),V(-side,0,0));const hit=seamRay.intersectObject(sideMesh,false)[0];if(hit){run.push(hit.point.clone().add(V(side*.0007,0,0)));}else if(run.length){if(run.length>3)segments.push(run);run=[];}}if(run.length>3)segments.push(run);
    for(const points of segments)cord('Surface fitted continuous wing and arm welt',points,.0009);

    // The scroll welt and deformed gathers above replace the old floating
    // vertical cord and exposed little black cuts on the arm front.

  }
  // An uninterrupted upholstered rear envelope joins the reclined back to
  // the lower chassis; it is not a floating rectangular cushion on the back.
  const rearGeo=subdividePanels(new RoundedBoxGeometry(.586,.816,.045,6,.018),3),rp=rearGeo.getAttribute('position');
  for(let i=0;i<rp.count;i++){const y=rp.getY(i)+.582,t=(y-.174)/.816,x=rp.getX(i)*(.90+.10*t),oz=rp.getZ(i),rear=-.247-.275*(y-.174),edgeFade=THREE.MathUtils.smoothstep(.275-Math.abs(rp.getX(i)),0,.018)*THREE.MathUtils.smoothstep(.390-Math.abs(rp.getY(i)),0,.018),bulge=.009*Math.sin(Math.PI*t)*Math.max(0,1-(x/.293)**2)*edgeFade*(1-THREE.MathUtils.smoothstep(oz,-.02,.02));rp.setXYZ(i,x,y,rear+.0225+oz-bulge);}
  rearGeo.computeVertexNormals();setPhysicalUV(rearGeo);add('Continuous upholstered rear back and lower envelope',rearGeo,fabric);
  const rearMesh=chair.getObjectByName('Continuous upholstered rear back and lower envelope') as THREE.Mesh;rearMesh.updateMatrixWorld(true);
  const onRear=(points:THREE.Vector3[],name:string)=>{const ray=new THREE.Raycaster(),projected:THREE.Vector3[]=[];for(const q of points){ray.set(V(q.x,q.y,-2),V(0,0,1));const hit=ray.intersectObject(rearMesh,false)[0];if(hit)projected.push(hit.point.clone().add(V(0,0,-.0005)));}if(projected.length>3)cord(name,projected,.0008);};
  const rearTop:THREE.Vector3[]=[];for(let i=0;i<=32;i++){const x=-.270+i/32*.540;rearTop.push(V(x,.975,-.470));}onRear(rearTop,'Surface fitted rear top stitched seam');
  for(const side of [-1,1]){const points:THREE.Vector3[]=[];for(let j=0;j<=80;j++){const y=.205+j/80*.752,x=side*(.243+.022*j/80);points.push(V(x,y,-.4));}onRear(points,'Surface fitted rear vertical upholstery seam');}


  // Four tapered, dark lacquered solid-wood feet. Rings are horizontal so
  // every sole lies exactly on the floor even though the leg centerline splays.
  for (const x of [-1, 1]) for (const front of [false, true]) {
    const z = front ? .384 : -.317, bottomX = x * .307, topX = x * .286, bottomZ = z + (front ? .012 : -.014), topZ = z;
    // Both the taper and the splay are linear, so intermediate rings add no shape detail.
    const points: number[] = [], uv: number[] = [], indices: number[] = [], radial = 12, rows = 1;
    for (let row = 0; row <= rows; row++) {
      const t = row / rows, radius = .014 + .010 * t, height=front?.154:.184;
      for (let j = 0; j <= radial; j++) { const a = j / radial * Math.PI * 2; points.push(THREE.MathUtils.lerp(bottomX, topX, t) + radius * Math.cos(a), .001 + height * t, THREE.MathUtils.lerp(bottomZ, topZ, t) + radius * Math.sin(a)); uv.push(j / radial, t); }
    }
    for (let r = 0; r < rows; r++) for (let j = 0; j < radial; j++) { const a = r * (radial + 1) + j; indices.push(a, a + radial + 1, a + 1, a + 1, a + radial + 1, a + radial + 2); }
    for (let j = 1; j < radial - 1; j++) { indices.push(0, j, j + 1); const a = rows * (radial + 1); indices.push(a, a + j + 1, a + j); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); add(front ? 'Tapered front solid wood foot' : 'Tapered rear solid wood foot', g, wood);
    add('Floor contact felt foot pad', new THREE.CylinderGeometry(.0135, .0135, .001, 12), felt, [bottomX, .0005, bottomZ]);
  }
  // Account for millimetres of bevel/piping in the manufacturer's overall
  // measurements without leaving a transformed/nonuniform root in the editor.
  chair.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(chair,true),extent=bounds.getSize(new THREE.Vector3()),calibration=V(.82/extent.x,1,.96/extent.z),height=(y:number)=>y<=.45?y:.45+(y-.45)*(.56/(bounds.max.y-.45));
  chair.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const oldY=node.position.y,newY=height(oldY),p=node.geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*calibration.x,height(p.getY(i)+oldY)-newY,p.getZ(i)*calibration.z);node.position.set(node.position.x*calibration.x,newY,node.position.z*calibration.z);node.geometry.computeVertexNormals();});
  // Omit collapsed fan/pole triangles, keeping the surrounding smooth normals.
  chair.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const g=node.geometry,p=g.getAttribute('position'),index=g.index,count=index?.count??p.count,kept:number[]=[];let removed=0;const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();for(let i=0;i<count;i+=3){const ia=index?index.getX(i):i,ib=index?index.getX(i+1):i+1,ic=index?index.getX(i+2):i+2;a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic);if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-22){removed++;continue;}kept.push(ia,ib,ic);}if(removed)g.setIndex(kept);});
  chair.userData.knolling = { rotation: [0, 0, 0] };
  chair.userData.model = { manufacturer: 'IKEA', product: 'STRANDMON', upholstery: 'Nordvalla dark grey twill', dimensions: [.82, 1.01, .96], seat: { width: .49, depth: .54, height: .45 }, source: 'https://www.ikea.com/gb/en/p/strandmon-wing-chair-nordvalla-dark-grey-70359830/' };
  return chair;
}
