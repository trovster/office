import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type P = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Original MX Master 3. Nose −Z, thumb −X; meters, sole contact Y=0. */
export function createMxMaster3(): THREE.Group {
  const mouse = new THREE.Group();
  mouse.name = 'MX Master 3 editable construction';
  const mat = (name: string, color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ name, color, roughness, metalness });
  const rubber = mat('MX graphite soft-touch palm', '#42494a', .68);
  const paddle = mat('MX molded click paddles', '#434b4d', .49);
  const dark = mat('MX recessed control openings', '#131a1d', .72);
  const skirt = mat('MX thin graphite silver base', '#626b6f', .47, .24);
  const feetMat = mat('MX PTFE glides', '#272e31', .42);
  const metal = mat('MX machined MagSpeed steel', '#b6bec1', .27, .92);
  const blackMetal = mat('MX wheel end hubs', '#4a5559', .32, .65);
  const add = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material, p: P = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.position.set(...p); mesh.castShadow = mesh.receiveShadow = true; mouse.add(mesh); return mesh;
  };
  const rounded = (name: string, size: P, radius: number, material: THREE.Material, p: P) => add(name, new RoundedBoxGeometry(...size, 6, Math.min(radius, ...size.map(v => v / 2 - .00001))), material, p);
  const canvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const grain = canvas(128, 128, c => { let seed = 419; const d = c.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const n = 124 + (seed >>> 24) / 24; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); });
  grain.colorSpace = THREE.NoColorSpace; grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(5, 7);
  rubber.bumpMap = paddle.bumpMap = grain; rubber.bumpScale = .000025; paddle.bumpScale = .000012;

  // Monotone cubic interpolation keeps the compound shell smooth without bulges
  // between measured silhouette stations. z, left, right, crown, lower edge, crown x.
  const stations = [
    [-.06245, 0, 0, .0128, .0128, 0], [-.0617, -.0135, .0155, .022, .0060, -.003],
    [-.0590, -.0245, .0260, .025, .0045, -.005], [-.0520, -.0290, .0310, .030, .0037, -.007],
    [-.0380, -.0310, .0330, .038, .0037, -.0085], [-.0180, -.0320, .0340, .0475, .0037, -.0095],
    [.0030, -.0315, .0340, .0510, .0037, -.0085], [.0210, -.0295, .0325, .0490, .0037, -.0065],
    [.0380, -.0260, .0290, .041, .0037, -.002], [.0520, -.0190, .0230, .029, .0037, .002],
    [.0600, -.0090, .0130, .016, .0050, .003], [.06245, .003, .003, .008, .008, .003],
  ];
  const interpolate = (points: number[][], x: number, column: number) => {
    let k = 0; while (k < points.length - 2 && x > points[k + 1][0]) k++;
    const slope = (i: number) => (points[i + 1][column] - points[i][column]) / (points[i + 1][0] - points[i][0]);
    const tangent = (i: number) => { if (i === 0) return slope(0); if (i === points.length - 1) return slope(i - 1); const a = slope(i - 1), b = slope(i); if (a * b <= 0) return 0; const h0 = points[i][0] - points[i - 1][0], h1 = points[i + 1][0] - points[i][0], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; return (w0 + w1) / (w0 / a + w1 / b); };
    const h = points[k + 1][0] - points[k][0], t = THREE.MathUtils.clamp((x - points[k][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * points[k][column] + (t3 - 2 * t2 + t) * tangent(k) * h + (-2 * t3 + 3 * t2) * points[k + 1][column] + (t3 - t2) * tangent(k + 1) * h;
  };
  const profile = (z: number) => [1, 2, 3, 4, 5].map(column => interpolate(stations, z, column));
  const top = (x: number, z: number) => {
    const [l, r, h, base, peak] = profile(z), span = x < peak ? peak - l : r - peak;
    if (span < 1e-8) return h; const t = THREE.MathUtils.clamp((x - peak) / span, -1, 1), exponent = x < peak ? .65 : .86;
    return base + (h - base) * Math.pow(Math.max(0, 1 - t * t), exponent / 2);
  };
  const outerStations = [[-.033, -.0315], [-.022, -.040], [-.005, -.048], [.012, -.0503], [.027, -.0475], [.045, -.038], [.055, -.022], [.060, -.008], [.06245, .003]];
  const gripPoint = (z: number, s: number) => {
    const [l, , , base, peak] = profile(z), fraction=.20+.64*THREE.MathUtils.smoothstep(z,-.006,.045), join=THREE.MathUtils.lerp(l,peak,fraction), outer=interpolate(outerStations,z,1), h=top(join,z)+.000035;
    const controls=[[0,outer,.0048],[.18,THREE.MathUtils.lerp(outer,join,.08),Math.min(.0085,h*.68)],[.40,THREE.MathUtils.lerp(outer,join,.30),Math.min(.0095,h*.76)],[.66,THREE.MathUtils.lerp(outer,join,.68),.0048+(h-.0048)*.57],[.86,THREE.MathUtils.lerp(outer,join,.91),.0048+(h-.0048)*.93],[1,join,h]];
    const x=interpolate(controls,s,1), y=THREE.MathUtils.lerp(interpolate(controls,s,2),top(x,z)+.000035,THREE.MathUtils.smoothstep(s,.84,1)), fade=THREE.MathUtils.smoothstep(z,-.033,-.030)*(1-THREE.MathUtils.smoothstep(z,.054,.06245)), originalX=THREE.MathUtils.lerp(l,join,s);
    return V(THREE.MathUtils.lerp(originalX,x,fade),THREE.MathUtils.lerp(top(originalX,z),y,fade),z);
  };
  const smoothNormals=(geometry:THREE.BufferGeometry)=>{geometry.computeVertexNormals();const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),sums=new Map<string,THREE.Vector3>();const key=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v/1e-7)).join(',');for(let i=0;i<p.count;i++){const k=key(i),sum=sums.get(k)??new THREE.Vector3();sum.add(new THREE.Vector3().fromBufferAttribute(n,i));sums.set(k,sum);}for(let i=0;i<p.count;i++){const a=sums.get(key(i))!.normalize();n.setXYZ(i,a.x,a.y,a.z);}return geometry;};
  const rows: number[] = []; for (let i = 0; i < stations.length - 1; i++) for (let j = 0; j < 12; j++) rows.push(THREE.MathUtils.lerp(stations[i][0], stations[i + 1][0], j / 12)); rows.push(stations.at(-1)![0]);
  const points: number[] = [], uvs: number[] = [], indices: number[] = [], palmIndices:number[]=[], gripIndices:number[]=[], sides = 128;
  for (let row = 0; row < rows.length; row++) {
    const z = rows[row], [l, r, h, base, peak] = profile(z);
    for (let i = 0; i <= sides; i++) {
      const theta = i / sides * Math.PI * 2, c = Math.cos(theta), s = Math.sin(theta);let x = peak + (c < 0 ? peak - l : r - peak) * c;
      let y = s >= 0 ? base + (h - base) * Math.pow(s, c < 0 ? .65 : .86) : base - Math.min(.0022, Math.max(0, h - base)) * Math.pow(-s, .55);
      if(z>=-.033&&z<=.06245&&peak-l>1e-7&&c<0){const join=gripPoint(z,1).x,thetaJoin=Math.acos(THREE.MathUtils.clamp((join-peak)/(peak-l),-1,1));if(s>=0&&theta>thetaJoin){const q=gripPoint(z,(Math.PI-theta)/(Math.PI-thetaJoin));x=q.x;y=q.y-.000035;}else if(s<0){const edge=gripPoint(z,0);x=peak+(peak-edge.x)*c;y+=(edge.y-base)*c*c;}}
      points.push(x,y,z);let u=i/sides,w=(z+.06245)/.1249;if(z>=-.033&&peak-l>1e-7&&c<0&&s>=0){const join=gripPoint(z,1).x,angle=Math.acos(THREE.MathUtils.clamp((join-peak)/(peak-l),-1,1));u=THREE.MathUtils.clamp((Math.PI-theta)/(Math.PI-angle),0,1);w=(z+.033)/.09545;}uvs.push(u,w);
    }
  }
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<sides;i++){const a=j*(sides+1)+i,face=[a,a+1,a+sides+1,a+1,a+sides+2,a+sides+1],z=(rows[j]+rows[j+1])/2,theta=(i+.5)/sides*Math.PI*2;let grip=false;if(z>=-.033&&theta>Math.PI/2&&theta<Math.PI){const[l,,,,peak]=profile(z);if(peak-l>1e-7){const angle=Math.acos(THREE.MathUtils.clamp((gripPoint(z,1).x-peak)/(peak-l),-1,1));grip=theta>angle;}}indices.push(...face);(grip?gripIndices:palmIndices).push(...face);}
  const bodyGeo=new THREE.BufferGeometry();bodyGeo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));bodyGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));bodyGeo.setIndex(indices);smoothNormals(bodyGeo);
  const gripBodyGeo=bodyGeo.clone();gripBodyGeo.setIndex(gripIndices);bodyGeo.setIndex(palmIndices);
  add('MX continuous ergonomic palm and rounded heel',bodyGeo,rubber);


  // The thin base follows the whole heel and thumb wing, without a second toe.
  const outline=new THREE.Shape();outline.moveTo(0,-.0620);
  const baseRows=Array.from({length:160},(_,i)=>THREE.MathUtils.lerp(-.0617,.0618,i/159));
  for(const z of baseRows){const [,r]=profile(z);outline.lineTo(r-.00015,z);}outline.lineTo(.003,.06195);
  for(const z of [...baseRows].reverse()){const [l]=profile(z),x=z>=-.033?gripPoint(z,0).x:l;outline.lineTo(x+.00015,z);}outline.closePath();
  const baseGeo = new THREE.ExtrudeGeometry(outline, { depth: .0014, bevelEnabled: true, bevelSize: .00045, bevelThickness: .00035, bevelSegments: 5, curveSegments: 40 }); baseGeo.rotateX(Math.PI / 2); baseGeo.translate(0, .0033, 0); add('MX narrow wraparound base rim', baseGeo, skirt);

  // Concave rubber wall rolls into the low, wide thumb shelf. The upper join
  // meets the same analytic crown as the palm, avoiding the old diagonal cap.
  const gripBump = canvas(512, 1024, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 1024); for (let i = -5; i < 24; i++) { c.strokeStyle = '#5e5e5e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, i * 50 + 200); c.bezierCurveTo(170, i * 50 + 160, 360, i * 50 + 35, 512, i * 50); c.stroke(); c.strokeStyle = '#969696'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, i * 50 + 202); c.bezierCurveTo(170, i * 50 + 162, 360, i * 50 + 37, 512, i * 50 + 2); c.stroke(); } const fade=c.createLinearGradient(340,0,512,0);fade.addColorStop(0,'rgba(128,128,128,0)');fade.addColorStop(1,'rgba(128,128,128,1)');c.fillStyle=fade;c.fillRect(340,0,172,1024);});
  gripBump.colorSpace = THREE.NoColorSpace;
  const gripMat = mat('MX shallow sweeping rubber grip ribs', '#42494a', .68); gripMat.bumpMap = gripBump; gripMat.bumpScale = .00011;
  add('MX continuous concave thumb well and gesture shelf',gripBodyGeo,gripMat);

  // Project each switch onto the common crown, so its edges stay flush.
  const patch = (name: string, coords: [number, number][], material: THREE.Material, lift = .00032) => {
    const shape = new THREE.Shape(coords.map(([x, z]) => new THREE.Vector2(x, z))), g = new THREE.ShapeGeometry(shape, 24), p = g.getAttribute('position');
    // Subdivide triangles before projection; otherwise long button faces are flat.
    const input = g.index ? g.toNonIndexed() : g, source = input.getAttribute('position'), out: number[] = [], uv: number[] = [];
    const push = (x: number, z: number) => { out.push(x, top(x, z) + lift, z); uv.push((x + .05) / .085, (z + .063) / .126); };
    const subdivide = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2, level: number) => { if (level === 0) { push(a.x, a.y); push(c.x, c.y); push(b.x, b.y); return; } const ab = a.clone().add(b).multiplyScalar(.5), bc = b.clone().add(c).multiplyScalar(.5), ca = c.clone().add(a).multiplyScalar(.5); subdivide(a, ab, ca, level - 1); subdivide(ab, b, bc, level - 1); subdivide(ca, bc, c, level - 1); subdivide(ab, bc, ca, level - 1); };
    for (let i = 0; i < source.count; i += 3) subdivide(new THREE.Vector2(source.getX(i), source.getY(i)), new THREE.Vector2(source.getX(i + 1), source.getY(i + 1)), new THREE.Vector2(source.getX(i + 2), source.getY(i + 2)), 4);
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const smooth=mergeVertices(geometry,1e-7);smoothNormals(smooth);geometry.dispose();input.dispose();if(input!==g)g.dispose();return add(name,smooth,material);
  };
  const roundedCoords=(x:number,z:number,w:number,d:number,r:number)=>{const a: [number,number][]=[];for(let k=0;k<4;k++){const cx=x+(k===0||k===3?1:-1)*(w/2-r),cz=z+(k<2?1:-1)*(d/2-r);for(let j=0;j<=8;j++){const q=(k+j/8)*Math.PI/2;a.push([cx+Math.cos(q)*r,cz+Math.sin(q)*r]);}}return a;};
  patch('MX black wheel recess',roundedCoords(-.0045,-.0415,.0102,.019,.0025),dark,.00006);
  patch('MX left primary click paddle', [[-.025, -.0585], [-.007, -.0608], [-.0050, -.055], [-.0090, -.051], [-.0090, -.030], [-.0052, -.026], [-.0052, -.0085], [-.010, -.0065], [-.0245, -.0055], [-.0265, -.028], [-.0295, -.047]], paddle);
  patch('MX right primary click paddle', [[-.0037, -.0609], [.0255, -.0579], [.0312, -.047], [.032, -.014], [.0300, .0010], [.0020, -.0065], [-.0037, -.012], [-.0037, -.026], [.0001, -.030], [.0001, -.051], [-.0037, -.055]], paddle);
  // Subtle dark perimeter lines identify separate switches without widening gaps.
  const seam = (name: string, coords: [number, number][]) => { const curve = new THREE.CatmullRomCurve3(coords.map(([x, z]) => V(x, top(x, z) + .00036, z))); return add(name, new THREE.TubeGeometry(curve, 96, .00010, 5, false), dark); };
  seam('MX right paddle rear separation', [[.0300,.0010],[.020,-.001],[.011,-.004],[.0020,-.0065]]);
  seam('MX left paddle rear separation', [[-.0245,-.0055],[-.017,-.006],[-.010,-.0065],[-.0052,-.0085]]);

  seam('MX fine center nose separation',[[-.0044,-.0614],[-.0044,-.0577],[-.0044,-.0538]]);

  const wheel = (name: string, radius: number, length: number, center: P, axis: 'x' | 'z') => {
    const profile = [[0, -length / 2], [radius * .58, -length / 2], [radius * .90, -length / 2 + .00015], [radius, -length / 2 + .00065], [radius, length / 2 - .00065], [radius * .90, length / 2 - .00015], [radius * .58, length / 2], [0, length / 2]];
    const geometry = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p as [number, number])), 128), p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z); if (r > radius * .94) { const scale = (r + .000045 * Math.cos(a * 64)) / r; p.setX(i, x * scale); p.setZ(i, z * scale); } } geometry.computeVertexNormals();
    const m = add(name, geometry, metal, center); if (axis === 'x') m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2; return m;
  };
  wheel('MX MagSpeed fine-knurled steel scroll wheel', .0076, .0068, [-.0045, .0350, -.0415], 'x');
  rounded('MX thumb-wheel recessed cradle', [.0065, .015, .026], .0040, dark, [-.0277, .0335, -.0145]);
  wheel('MX integrated steel thumb scroll wheel', .0052, .0178, [-.0295, .0340, -.0145], 'z');
  for (const z of [-.0235, -.0055]) { const hub = add('MX thumb-wheel dark end collar', new THREE.CylinderGeometry(.00455, .00455, .0008, 48), blackMetal, [-.0295, .034, z]); hub.rotation.x = Math.PI / 2; }
  patch('MX wheel-mode switch',roundedCoords(-.0045,-.021,.0046,.0082,.0015),dark,.00045);
  for (const z of [-.0018, .0110]) {
    rounded('MX thumb button recessed socket', [.0037, .0052, .0125], .002, dark, [-.0315, .0237, z]);
    const button = rounded(z < 0 ? 'MX forward thumb button' : 'MX back thumb button', [.0025, .0034, .0105], .0015, paddle, [-.0333, .0238, z]); button.rotation.z = -.12;
  }
  rounded('MX subtle battery status lens', [.00065, .0010, .0033], .0003, mat('MX dim green battery lens', '#7a9d61', .4), [-.0308, .0350, .0030]);

  const port = new THREE.Shape(); port.moveTo(-.0030, -.00125); port.lineTo(.0030, -.00125); port.absarc(.0030, 0, .00125, -Math.PI / 2, Math.PI / 2, false); port.lineTo(-.0030, .00125); port.absarc(-.0030, 0, .00125, Math.PI / 2, Math.PI * 1.5, false); port.closePath();
  const opening = add('MX nose USB-C charging socket', new THREE.ShapeGeometry(port, 12), dark, [0, .0128, -.06245]); opening.rotation.y = Math.PI;

  const logo = canvas(256, 128, c => { c.clearRect(0, 0, 256, 128); c.fillStyle = '#8d9799'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 115px Arial'; c.fillText('logi', 128, 64); });
  const labelGeometry = new THREE.PlaneGeometry(.010, .0038, 8, 4); labelGeometry.rotateX(-Math.PI / 2); const lp = labelGeometry.getAttribute('position');
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i) - .0178, z = lp.getZ(i) - .0130; lp.setXYZ(i, x, top(x, z) + .00039, z); } labelGeometry.computeVertexNormals();
  const ink = add('MX small Logi paddle mark', labelGeometry, new THREE.MeshBasicMaterial({ map: logo, alphaTest: .12, toneMapped: false })); ink.castShadow = false;

  // Sole details remain inside the external body and determine exact Y=0 support.
  rounded('MX front PTFE skate', [.037, .0008, .009], .0038, feetMat, [.002, .0004, -.048]);
  for (const x of [-.027, .025]) rounded('MX long side PTFE skate', [.009, .0008, .049], .004, feetMat, [x, .0004, .013]);
  const sensor = add('MX Darkfield sensor surround', new THREE.CylinderGeometry(.0062, .0062, .0007, 48), dark, [.001, .0011, .003]);
  add('MX optical sensor window', new THREE.CylinderGeometry(.0025, .0025, .0008, 32), blackMetal, [.001, .0010, .003]);
  rounded('MX underside power slider', [.004, .0006, .008], .0016, dark, [0, .0012, -.027]);
  add('MX underside Easy-Switch button', new THREE.CylinderGeometry(.003, .003, .0006, 32), dark, [0, .0012, .031]);
  // Closed loft/lathe poles contain coincident samples; omit their zero-area
  // faces while preserving the already smooth neighboring vertex normals.
  mouse.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const g=node.geometry,p=g.getAttribute('position'),index=g.index,count=index?.count??p.count,kept:number[]=[];let removed=0;const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();for(let i=0;i<count;i+=3){const ia=index?index.getX(i):i,ib=index?index.getX(i+1):i+1,ic=index?index.getX(i+2):i+2;a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic);if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-22){removed++;continue;}kept.push(ia,ib,ic);}if(removed)g.setIndex(kept);});

  // Preserve nominal Logitech bounds while accounting for the small rim bevels.
  mouse.updateMatrixWorld(true); const bounds = new THREE.Box3().setFromObject(mouse, true), size = bounds.getSize(new THREE.Vector3());
  mouse.scale.set(.0843 / size.x, .051 / size.y, .1249 / size.z);
  const adjustment = new THREE.Group(); adjustment.position.y = -bounds.min.y; for (const child of [...mouse.children]) adjustment.add(child); mouse.add(adjustment);
  mouse.userData.knolling = { rotation: [0, 0, 0] };
  mouse.userData.model = { manufacturer: 'Logitech', model: 'MX Master 3', dimensions: [.0843, .051, .1249], nose: '-Z', thumbShelf: '-X' };
  return mouse;
}
