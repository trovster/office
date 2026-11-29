import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bindOptionDrag } from './option-drag';
import { batchStatic } from './runtime/batch';
import { stripDisplayParts } from './catalog';
import { gearItems, type Gear } from './gear';
import type { RoomItem } from './labels';

export interface GearPreview {
  canvas: HTMLCanvasElement;
  rotate(horizontal: number, vertical: number): void;
  reset(): void;
  refresh(): void;
  dispose(): void;
}

const targets = new WeakMap<THREE.WebGLRenderer, { target: THREE.WebGLRenderTarget; pixels: Uint8Array; users: number }>();
function sharedTarget(renderer: THREE.WebGLRenderer, width: number, height: number) {
  let shared = targets.get(renderer);
  if (!shared) {
    const target = new THREE.WebGLRenderTarget(width, height, { samples: Math.min(4, renderer.capabilities.maxSamples) });
    target.texture.colorSpace = THREE.SRGBColorSpace;
    shared = { target, pixels: new Uint8Array(width * height * 4), users: 0 }; targets.set(renderer, shared);
  }
  shared.users++;
  return shared;
}

/** One shared WebGL renderer, with independent orbit controls on each 2D preview. */
export function createGearPreview(renderer: THREE.WebGLRenderer, environment: THREE.Scene, item: RoomItem, product: Gear, items: RoomItem[]): GearPreview {
  const width = 480, height = 336;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1b1d1f');
  scene.environment = environment.environment; scene.environmentIntensity = .7;
  scene.add(new THREE.HemisphereLight('#fffaf0', '#77818a', 2.4));
  const key = new THREE.DirectionalLight('#fff4df', 3.2); key.position.set(-3, 5, 4); scene.add(key);
  const fill = new THREE.DirectionalLight('#dfefff', 1.5); fill.position.set(3, 2, -3); scene.add(fill);
  const object = new THREE.Group();
  for (const part of gearItems(item, product, items)) object.add(part.snapshot.clone(true));
  object.visible = true; stripDisplayParts(object, 'gear'); object.updateMatrixWorld(true);
  object.position.sub(new THREE.Box3().setFromObject(object, true).getCenter(new THREE.Vector3()));
  object.updateMatrixWorld(true); scene.add(object);
  const original = new Set<THREE.BufferGeometry>();
  object.traverse(node => { if (node instanceof THREE.Mesh) original.add(node.geometry); });
  batchStatic(object, [], { mergeDynamic: true });
  const bounds = new THREE.Box3().setFromObject(object, true), target = bounds.getCenter(new THREE.Vector3());
  const camera = new THREE.PerspectiveCamera(36, width / height, .005, 30);
  const direction = new THREE.Vector3(...(product.view ?? [-1, .6, 1])).normalize();
  let radiusSquared = 0; const point = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const positions = node.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) radiusSquared = Math.max(radiusSquared, point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).distanceToSquared(target));
  });
  // Fit the real mesh rather than the empty corners of its box. This still
  // contains every rotation, including the AMS reels, without a tiny preview.
  const distance = Math.max(.1, Math.sqrt(radiusSquared) / Math.sin(THREE.MathUtils.degToRad(18)) * 1.06);
  camera.position.copy(target).addScaledVector(direction, distance); camera.lookAt(target);
  const home = camera.position.clone();
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d')!, image = context.createImageData(width, height);
  const shared = sharedTarget(renderer, width, height), { target: renderTarget, pixels } = shared;
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target); controls.enableDamping = false; controls.enablePan = false; controls.enableZoom = false;
  controls.rotateSpeed = .7; controls.minPolarAngle = .04; controls.maxPolarAngle = Math.PI - .04;
  const stopOptionDrag = bindOptionDrag(controls, canvas);
  let disposed = false, pending = 0;
  const draw = () => {
    pending = 0; if (disposed) return;
    // A sun/backdrop change can replace the room's PMREM between visits.
    scene.environment = environment.environment;
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(renderTarget); renderer.render(scene, camera);
      renderer.readRenderTargetPixels(renderTarget, 0, 0, width, height, pixels);
      for (let y = 0; y < height; y++) image.data.set(pixels.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
      context.putImageData(image, 0, 0);
    } finally { renderer.setRenderTarget(previous); }
  };
  const invalidate = () => { if (!disposed && !pending) pending = requestAnimationFrame(draw); };
  controls.addEventListener('change', invalidate); controls.update(); cancelAnimationFrame(pending); draw();
  return {
    canvas,
    rotate(horizontal, vertical) {
      const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
      orbit.theta += horizontal; orbit.phi = THREE.MathUtils.clamp(orbit.phi + vertical, .04, Math.PI - .04);
      camera.position.setFromSpherical(orbit).add(target); controls.update(); invalidate();
    },
    reset() { camera.position.copy(home); controls.target.copy(target); controls.update(); invalidate(); },
    refresh: invalidate,
    dispose() {
      disposed = true; cancelAnimationFrame(pending); stopOptionDrag(); controls.dispose();
      if (--shared.users === 0) { renderTarget.dispose(); targets.delete(renderer); }
      object.traverse(node => { if (node instanceof THREE.Mesh && !original.has(node.geometry)) node.geometry.dispose(); });
    },
  };
}
