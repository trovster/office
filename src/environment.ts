import * as THREE from 'three';
import type { BuiltRoom } from './runtime/types';
import { bakeEnvironment } from './runtime/lighting';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const OFFICE_BACKDROPS = [
  { id: 'reality', label: 'Reality' },
  { id: 'garden', label: 'Garden' },
  { id: 'countryside', label: 'Countryside' },
  { id: 'sky', label: 'Sky' },
] as const;
export type OfficeBackdrop = typeof OFFICE_BACKDROPS[number]['id'];
type GeneratedBackdrop = Exclude<OfficeBackdrop, 'reality'>;
export interface OfficeEnvironmentState {
  sunEnabled: boolean;
  /** Degrees clockwise from north (-Z); east (+X) is 90 degrees. */
  azimuth: number;
  /** Degrees above the horizon. */
  elevation: number;
  backdrop: string;
}
export interface OfficeEnvironment {
  state: OfficeEnvironmentState;
  setSunEnabled(enabled: boolean): void;
  setSunPosition(azimuth: number, elevation: number): void;
  setBackdrop(name: string): void;
  dispose(): void;
}

const PANE_NAME = /^window-glass-(left|right)-(upper|lower)$/;
const rad = Math.PI / 180;
const degrees = 180 / Math.PI;
const wrap = (angle: number) => ((angle % 360) + 360) % 360;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const seedRandom = (seed: number) => () => {
  seed |= 0; seed = seed + 0x6d2b79f5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

/** Original code-native alternatives to the measured Reality window view. */
export function createOfficeBackdropTexture(name: GeneratedBackdrop = 'garden'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048; canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;
  const random = seedRandom(name === 'garden' ? 6182 : name === 'countryside' ? 951 : 177);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, name === 'sky' ? '#6fa9ce' : '#9bc6da');
  sky.addColorStop(.58, '#d4e3e1'); sky.addColorStop(1, '#eceddf');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const cloud = (cx: number, cy: number, width: number, height: number) => {
    ctx.save(); ctx.filter = 'blur(22px)';
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 4 ? 'rgba(255,255,249,.17)' : 'rgba(174,197,207,.09)';
      ctx.beginPath(); ctx.ellipse(cx + (random() - .5) * width, cy + (random() - .5) * height * .5, width * (.07 + random() * .15), height * (.2 + random() * .4), 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };
  cloud(W * .27, H * .21, W * .70, H * .14);
  cloud(W * .80, H * .39, W * .55, H * .10);
  if (name === 'sky') {
    cloud(W * .32, H * .68, W * .75, H * .15);
    cloud(W * .82, H * .87, W * .59, H * .10);
  } else if (name === 'countryside') {
    const hill = (y: number, color: string, amplitude: number, phase: number) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(x / W * 5 + phase) * amplitude + Math.cos(x / W * 10 + phase) * amplitude * .25);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    hill(H * .48, '#99afa6', H * .028, 1.8);
    hill(H * .55, '#88a18c', H * .034, -.8);
    hill(H * .65, '#85a16b', H * .047, 1.1);
    hill(H * .78, '#6e8b53', H * .065, -1.3);
    const fields = [
      [[0, .62], [.43, .67], [.27, .81], [0, .78], '#b7b77a'],
      [[.43, .67], [1, .58], [1, .78], [.27, .81], '#8ba164'],
      [[0, .80], [.27, .83], [.48, 1], [0, 1], '#a0ab6a'],
      [[.30, .82], [1, .80], [1, 1], [.50, 1], '#728e50'],
    ] as const;
    for (const field of fields) {
      ctx.fillStyle = field[4]; ctx.beginPath(); field.slice(0, 4).forEach((point, i) => { const p = point as readonly number[]; if (i) ctx.lineTo(p[0] * W, p[1] * H); else ctx.moveTo(p[0] * W, p[1] * H); }); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 2800; i++) {
      const x = random() * W, y = H * (.79 + random() * .21);
      ctx.strokeStyle = i % 3 ? 'rgba(44,73,37,.15)' : 'rgba(220,220,160,.16)';
      ctx.lineWidth = .8 + random(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (random() - .5) * 4, y - 4 - random() * 20); ctx.stroke();
    }
    ctx.strokeStyle = '#596e43'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, H * .79); ctx.bezierCurveTo(W * .3, H * .84, W * .7, H * .75, W, H * .79); ctx.stroke();
  } else {
    const lawn = ctx.createLinearGradient(0, H * .48, 0, H);
    lawn.addColorStop(0, '#8d9f73'); lawn.addColorStop(1, '#71894b');
    ctx.fillStyle = lawn; ctx.fillRect(0, H * .49, W, H * .51);
    // Quiet distant hedge, warm timber fence and a curving pale garden path.
    ctx.fillStyle = '#6e845d'; ctx.fillRect(0, H * .48, W, H * .15);
    for (let i = 0; i < 1200; i++) {
      const x = random() * W, y = H * (.46 + random() * .18), size = 8 + random() * 28;
      ctx.fillStyle = ['#708560', '#82936b', '#637c57', '#8c9b75'][i % 4];
      ctx.beginPath(); ctx.ellipse(x, y, size, size * .72, random(), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#9a977c'; ctx.lineWidth = 12;
    for (let x = 0; x < W; x += 105) { ctx.beginPath(); ctx.moveTo(x, H * .58); ctx.lineTo(x, H * .70); ctx.stroke(); }
    ctx.lineWidth = 9; for (const y of [.62, .68]) { ctx.beginPath(); ctx.moveTo(0, H * y); ctx.lineTo(W, H * y); ctx.stroke(); }
    ctx.fillStyle = '#c6c1a5'; ctx.beginPath(); ctx.moveTo(W * .48, H * .64); ctx.bezierCurveTo(W * .46, H * .80, W * .55, H * .89, W * .67, H); ctx.lineTo(W * .88, H); ctx.bezierCurveTo(W * .61, H * .85, W * .52, H * .75, W * .51, H * .64); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5200; i++) {
      const x = random() * W, y = H * (.69 + random() * .31);
      if (x > W * .45 && x < W * .83 && y > H * .75) continue;
      ctx.strokeStyle = i % 3 ? 'rgba(46,80,40,.15)' : 'rgba(211,211,147,.18)';
      ctx.lineWidth = .7 + random(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + random() * 3 - 1.5, y - 3 - random() * 14); ctx.stroke();
    }
    const tree = (cx: number, cy: number, scale: number, seed: number) => {
      const r = seedRandom(seed);
      ctx.strokeStyle = '#716b52'; ctx.lineWidth = 28 * scale; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + 410 * scale); ctx.bezierCurveTo(cx - 5 * scale, cy + 230 * scale, cx + 35 * scale, cy + 100 * scale, cx, cy); ctx.stroke();
      ctx.lineWidth = 11 * scale;
      for (let j = 0; j < 12; j++) { ctx.beginPath(); ctx.moveTo(cx + 8 * scale, cy + 150 * scale); ctx.lineTo(cx + (r() - .5) * 400 * scale, cy - r() * 150 * scale); ctx.stroke(); }
      for (let j = 0; j < 2100; j++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * 320 * scale, y = cy + Math.sin(a) * d * 220 * scale;
        ctx.fillStyle = ['#4c704e', '#5e8058', '#739062', '#8c9f6d', '#547a55'][j % 5];
        ctx.globalAlpha = .55 + r() * .30; ctx.beginPath(); ctx.ellipse(x, y, (7 + r() * 17) * scale, (4 + r() * 10) * scale, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    tree(W * .14, H * .36, 1.25, 182); tree(W * .94, H * .37, 1.0, 761);
    for (let j = 0; j < 350; j++) {
      const side = j % 2 ? .05 : .94, x = W * side + (random() - .5) * W * .18, y = H * (.83 + random() * .17);
      ctx.fillStyle = ['#ece4c7', '#9c8cac', '#b4a0ad', '#cdb475'][j % 4];
      ctx.beginPath(); ctx.arc(x, y, 2 + random() * 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  texture.name = `office-backdrop-${name}`; texture.userData.officeBackdrop = name;
  return texture;
}

type Pane = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
function windowPanes(root: THREE.Object3D): Pane[] {
  const panes: Pane[] = [];
  root.traverse(object => { if (object instanceof THREE.Mesh && PANE_NAME.test(object.name) && object.material instanceof THREE.MeshBasicMaterial) panes.push(object as Pane); });
  return panes;
}

/** One image spans the entire opening, including the space hidden by mullions. */
export function prepareOfficeWindowPanes(root: THREE.Object3D, texture: THREE.Texture): Pane[] {
  root.updateMatrixWorld(true);
  const panes = windowPanes(root), bounds = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const pane of panes) bounds.union(new THREE.Box3().setFromObject(pane, true));
  const width = bounds.max.x - bounds.min.x, height = bounds.max.y - bounds.min.y;
  if (!panes.length || width <= 0 || height <= 0) return panes;
  for (const pane of panes) {
    const positions = pane.geometry.getAttribute('position'), uv = new Float32Array(positions.count * 2);
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(pane.matrixWorld);
      uv[i * 2] = (point.x - bounds.min.x) / width;
      uv[i * 2 + 1] = (point.y - bounds.min.y) / height;
    }
    pane.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    pane.material.map = texture; pane.material.color.set('#ffffff'); pane.material.toneMapped = false;
    pane.material.needsUpdate = true; pane.castShadow = pane.receiveShadow = false; pane.userData.noMerge = true;
  }
  const source = texture.image as { width?: number; height?: number } | undefined;
  const imageAspect = source?.width && source?.height ? source.width / source.height : width / height;
  const openingAspect = width / height;
  const cropX = imageAspect > openingAspect ? openingAspect / imageAspect : 1;
  const cropY = imageAspect < openingAspect ? imageAspect / openingAspect : 1;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(cropX, cropY); texture.offset.set((1 - cropX) / 2, (1 - cropY) / 2);
  texture.needsUpdate = true;
  return panes;
}

/** Restore the four glass-only, rectified runtime crops to their original panes. */
export function prepareOfficeRealityPanes(root: THREE.Object3D, textures: ReadonlyMap<string, THREE.Texture>): Pane[] {
  const panes = windowPanes(root);
  for (const pane of panes) {
    const texture = textures.get(pane.name);
    if (!texture) throw new Error(`Missing Reality window pane: ${pane.name}`);
    const positions = pane.geometry.getAttribute('position');
    pane.geometry.computeBoundingBox();
    const bounds = pane.geometry.boundingBox!;
    const uv = new Float32Array(positions.count * 2);
    for (let i = 0; i < positions.count; i++) {
      uv[i * 2] = (positions.getX(i) - bounds.min.x) / (bounds.max.x - bounds.min.x);
      uv[i * 2 + 1] = (positions.getY(i) - bounds.min.y) / (bounds.max.y - bounds.min.y);
    }
    pane.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1); texture.offset.set(0, 0);
    texture.userData.officeBackdrop = 'reality';
    pane.material.map = texture; pane.material.color.set('#ffffff'); pane.material.toneMapped = false;
    pane.material.needsUpdate = true; pane.castShadow = pane.receiveShadow = false; pane.userData.noMerge = true;
  }
  return panes;
}

/** Cutaways are a viewing aid, not holes through which the sun can enter.
 * Bake just the architecture into one independent shadow caster. The mesh is
 * outside room.group, so it never enters the inventory or wireframe clone. */
function createArchitecturalShadows(room: BuiltRoom, scene: THREE.Scene) {
  room.group.updateMatrixWorld(true);
  const sources = new Set<THREE.Mesh>();
  room.group.traverse(root => {
    if (!root.userData.sunOccluder) return;
    root.traverse(object => {
      if (object instanceof THREE.Mesh && object.castShadow && !PANE_NAME.test(object.name)) sources.add(object);
    });
  });
  const parts: THREE.BufferGeometry[] = [];
  for (const source of sources) {
    const original = source.geometry;
    const positions = original.getAttribute('position');
    const index = original.index;
    const matrices: THREE.Matrix4[] = [];
    if (source instanceof THREE.InstancedMesh) {
      for (let i = 0; i < source.count; i++) { const matrix = new THREE.Matrix4(); source.getMatrixAt(i, matrix); matrices.push(matrix.premultiply(source.matrixWorld)); }
    } else matrices.push(source.matrixWorld);
    for (const matrix of matrices) {
      const array = new Float32Array((index?.count ?? positions.count) * 3), point = new THREE.Vector3();
      for (let i = 0; i < array.length / 3; i++) {
        point.fromBufferAttribute(positions, index ? index.getX(i) : i).applyMatrix4(matrix);
        point.toArray(array, i * 3);
      }
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(array, 3)); parts.push(geometry);
    }
    source.castShadow = false; source.userData.sunOccluderSource = true;
  }
  const geometry = mergeGeometries(parts, false);
  parts.forEach(part => part.dispose());
  if (!geometry) throw new Error('The office architectural shadows could not be built.');
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  material.name = 'office-shadow-only-architecture'; material.shadowSide = THREE.DoubleSide;
  const caster = new THREE.Mesh(geometry, material);
  caster.name = 'office-architecture-shadows'; caster.castShadow = true; caster.receiveShadow = false;
  caster.frustumCulled = false; caster.renderOrder = -1000;
  caster.userData.physics = { type: 'none' }; caster.userData.noMerge = true;
  // AO normal/depth passes use an override material. Suppress their writes too;
  // shadow rendering has separate onBeforeShadow callbacks and remains intact.
  const suppressed: { material: THREE.Material; color: boolean; depth: boolean }[] = [];
  caster.onBeforeRender = (_renderer, _scene, _camera, _geometry, activeMaterial) => {
    suppressed.push({ material: activeMaterial, color: activeMaterial.colorWrite, depth: activeMaterial.depthWrite });
    activeMaterial.colorWrite = false; activeMaterial.depthWrite = false;
  };
  caster.onAfterRender = () => {
    const saved = suppressed.pop();
    if (saved) { saved.material.colorWrite = saved.color; saved.material.depthWrite = saved.depth; }
  };
  scene.add(caster);
  const bounds = geometry.boundingBox!.clone();
  return {
    bounds,
    dispose() { caster.removeFromParent(); geometry.dispose(); material.dispose(); for (const source of sources) { source.castShadow = true; delete source.userData.sunOccluderSource; } },
  };
}

export function createOfficeEnvironment(room: BuiltRoom, scene: THREE.Scene, renderer: THREE.WebGLRenderer, invalidate: () => void): OfficeEnvironment {
  let sun = room.lights.getObjectByName('office-sun') as THREE.DirectionalLight | undefined;
  if (!(sun instanceof THREE.DirectionalLight)) room.lights.traverse(object => { if (!sun && object instanceof THREE.DirectionalLight) sun = object; });
  if (!(sun instanceof THREE.DirectionalLight)) throw new Error('The office sunlight is unavailable.');
  const directSun = sun;
  const sunIntensity = directSun.intensity || 2.8;
  const target = directSun.target.position.clone();
  const direction = directSun.position.clone().sub(target);
  const distance = direction.length();
  const panes = windowPanes(room.group);
  if (panes.length !== 4) throw new Error('The office window needs four glass panes.');
  const state: OfficeEnvironmentState = {
    sunEnabled: directSun.visible && directSun.intensity > 0,
    azimuth: wrap(Math.atan2(direction.x, -direction.z) * degrees),
    elevation: Math.asin(direction.y / distance) * degrees,
    backdrop: 'reality',
  };
  const textures = new Map<string, THREE.Texture>();
  const realityTextures = new Map(panes.map(pane => {
    if (!pane.material.map) throw new Error(`The Reality window texture is unavailable: ${pane.name}`);
    return [pane.name, pane.material.map] as const;
  }));
  prepareOfficeRealityPanes(room.group, realityTextures);
  const architecture = createArchitecturalShadows(room, scene);
  let disposed = false, refreshTimer: ReturnType<typeof setTimeout> | undefined;

  // Fit all eight room corners, including the roof, for every sun direction.
  // The old fixed +/-2.5 m frustum clipped casters at some rotated angles.
  const fitSunShadow = () => {
    directSun.updateMatrixWorld(true); directSun.target.updateMatrixWorld(true);
    const camera = directSun.shadow.camera;
    camera.position.setFromMatrixPosition(directSun.matrixWorld);
    camera.lookAt(new THREE.Vector3().setFromMatrixPosition(directSun.target.matrixWorld));
    camera.updateMatrixWorld(true);
    const viewBounds = new THREE.Box3(), point = new THREE.Vector3();
    for (const x of [architecture.bounds.min.x, architecture.bounds.max.x])
      for (const y of [architecture.bounds.min.y, architecture.bounds.max.y])
        for (const z of [architecture.bounds.min.z, architecture.bounds.max.z]) viewBounds.expandByPoint(point.set(x, y, z).applyMatrix4(camera.matrixWorldInverse));
    const margin = .12;
    camera.left = viewBounds.min.x - margin; camera.right = viewBounds.max.x + margin;
    camera.bottom = viewBounds.min.y - margin; camera.top = viewBounds.max.y + margin;
    camera.near = Math.max(.05, -viewBounds.max.z - margin); camera.far = -viewBounds.min.z + margin;
    camera.updateProjectionMatrix();
  };
  fitSunShadow();

  const refreshShadows = () => {
    fitSunShadow();
    directSun.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
    invalidate();
  };
  const refreshEnvironment = () => {
    refreshTimer = undefined;
    if (disposed) return;
    const show = [room.group, room.lights, ...room.walls.map(wall => wall.group), ...room.ceiling];
    const visibility = show.map(object => object.visible);
    const overrideMaterial = scene.overrideMaterial;
    try {
      scene.overrideMaterial = null;
      show.forEach(object => { object.visible = true; });
      const environment = room.environment;
      bakeEnvironment(renderer, scene, environment.mirror, new THREE.Vector3(...environment.center), environment.mirrorAt && new THREE.Vector3(...environment.mirrorAt), environment.intensity, room.render?.envSize ?? 256, room.render?.envBounces ?? 1, environment.probes);
    } finally {
      scene.overrideMaterial = overrideMaterial;
      show.forEach((object, index) => { object.visible = visibility[index]; });
      refreshShadows();
    }
  };
  const queueEnvironment = () => {
    if (refreshTimer !== undefined) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshEnvironment, 450);
  };
  const setSunEnabled = (enabled: boolean) => {
    if (disposed || state.sunEnabled === Boolean(enabled)) return;
    state.sunEnabled = Boolean(enabled);
    // Keep the shader light count stable: zero direct energy, without recompiling
    // every room material when the user toggles sunlight. Ambient lights stay intact.
    directSun.visible = true; directSun.intensity = state.sunEnabled ? sunIntensity : 0;
    refreshShadows(); queueEnvironment();
  };
  const setSunPosition = (azimuth: number, elevation: number) => {
    if (disposed) return;
    if (!Number.isFinite(azimuth) || !Number.isFinite(elevation)) throw new RangeError('Sun angles must be finite numbers.');
    const nextAzimuth = wrap(azimuth), nextElevation = clamp(elevation, 0, 89);
    if (nextAzimuth === state.azimuth && nextElevation === state.elevation) return;
    state.azimuth = nextAzimuth; state.elevation = nextElevation;
    const a = state.azimuth * rad, e = state.elevation * rad;
    directSun.position.copy(target).add(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(distance));
    refreshShadows(); queueEnvironment();
  };
  const setBackdrop = (name: string) => {
    if (disposed) return;
    const key = name.toLowerCase();
    const preset = OFFICE_BACKDROPS.find(preset => preset.id === key || preset.label.toLowerCase() === key);
    if (!preset) throw new RangeError('Choose Reality, Garden, Countryside or Sky.');
    if (state.backdrop === preset.id) return;
    if (preset.id === 'reality') prepareOfficeRealityPanes(room.group, realityTextures);
    else {
      let texture = textures.get(preset.id);
      if (!texture) { texture = createOfficeBackdropTexture(preset.id); texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); textures.set(preset.id, texture); }
      prepareOfficeWindowPanes(room.group, texture);
    }
    state.backdrop = preset.id;
    renderer.shadowMap.needsUpdate = true; invalidate(); queueEnvironment();
  };
  return {
    state, setSunEnabled, setSunPosition, setBackdrop,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (refreshTimer !== undefined) clearTimeout(refreshTimer);
      for (const texture of textures.values()) texture.dispose();
      for (const texture of realityTextures.values()) texture.dispose();
      textures.clear(); realityTextures.clear(); architecture.dispose();
    },
  };
}
