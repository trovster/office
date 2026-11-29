import * as THREE from 'three';

const clockTextureName = 'Nest Hub browser-local clock';

function updateClock(texture: THREE.CanvasTexture, date: Date) {
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  if (texture.userData.clockTime === time) return false;
  const canvas = texture.image as HTMLCanvasElement, context = canvas.getContext('2d')!;
  context.fillStyle = '#121619'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#f1f2ed'; context.textAlign = 'center'; context.textBaseline = 'middle';
  context.font = '300 190px Arial'; context.fillText(time, 512, 316);
  texture.userData.clockTime = time;
  texture.needsUpdate = true;
  return true;
}

export function createBrowserClockTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 620;
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = clockTextureName; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  updateClock(texture, new Date());
  return texture;
}

/** Shared textures also update the item snapshots and the active Knolling renderer. */
export function bindBrowserClock(root: THREE.Object3D, invalidate: () => void) {
  const textures = new Set<THREE.CanvasTexture>();
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      const texture = (material as THREE.MeshBasicMaterial).map;
      if (texture instanceof THREE.CanvasTexture && texture.name === clockTextureName) textures.add(texture);
    }
  });
  let timer = 0;
  const refresh = () => {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date(); let changed = false;
    textures.forEach(texture => { if (updateClock(texture, now)) changed = true; });
    if (changed) invalidate();
    // Align to the browser's next local minute, allowing for timer precision.
    timer = window.setTimeout(refresh, 60_000 - Date.now() % 60_000 + 25);
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('focus', refresh);
  refresh();
  return {
    dispose() {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    },
  };
}
