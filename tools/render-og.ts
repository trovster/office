/** Dev-only social artwork. Import in the local viewer and call renderSocialImage(room, format). */
import * as THREE from 'three';
import { createKnollingLayout } from '../src/knolling';
import { createKnollingStudio } from '../src/knolling-studio';
import { batchStatic } from '../src/runtime/batch';
import type { BuiltRoom } from '../src/runtime/types';

export type SocialImageFormat = 'og' | 'story' | 'square';

const layouts = {
  og: {
    // Match Laceby's 76px left text boundary; inset the knolling panel on every side.
    width: 1200, height: 630, panel: [440, 56, 704, 518],
    icon: [76, 194, 2.2], title: [76, 310, 50], rule: [76, 339, 40, 2], url: [76, 383, 14], portrait: false,
  },
  story: {
    width: 1080, height: 1920, panel: [56, 392, 968, 1472],
    icon: [56, 170, 3], title: [156, 232, 76], rule: [56, 280, 72, 3], url: [56, 332, 24], portrait: true,
  },
  square: {
    width: 1200, height: 1200, panel: [56, 280, 1088, 864],
    icon: [56, 74, 2.6], title: [144, 136, 64], rule: [56, 174, 64, 3], url: [56, 226, 22], portrait: false,
  },
} as const;

export const renderOg = (room: BuiltRoom) => renderSocialImage(room, 'og');
export const renderStory = (room: BuiltRoom) => renderSocialImage(room, 'story');
export const renderSquare = (room: BuiltRoom) => renderSocialImage(room, 'square');

export async function renderSocialImage(room: BuiltRoom, format: SocialImageFormat): Promise<Blob> {
  const { width, height, panel: [x, y, panelWidth, panelHeight], icon, title, rule, url, portrait } = layouts[format];
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(panelWidth, panelHeight);
  const scene = new THREE.Scene(), studio = createKnollingStudio(renderer, scene), { light } = studio;
  const layout = createKnollingLayout(room);
  const { objects, packed, originalGeometries, generatedGeometries } = layout;
  // Turn the complete arrangement to fill a tall Story without cropping any items.
  if (portrait) objects.rotation.y = Math.PI / 2;
  scene.add(objects); batchStatic(objects, [], { mergeDynamic: true });
  const extent = Math.max(packed.width, packed.height);
  Object.assign(light.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: .1, far: 50 });
  light.shadow.camera.updateProjectionMatrix();
  const modelWidth = portrait ? packed.height : packed.width, modelHeight = portrait ? packed.width : packed.height;
  const aspect = panelWidth / panelHeight, span = Math.max(modelHeight + .35, (modelWidth + .35) / aspect);
  const camera = new THREE.OrthographicCamera(-span * aspect / 2, span * aspect / 2, span / 2, -span / 2, .1, 100);
  camera.position.set(0, 30, .001); camera.lookAt(0, 0, 0);
  try {
    renderer.render(scene, camera);
    const output = document.createElement('canvas'); output.width = width; output.height = height;
    const context = output.getContext('2d')!;
    context.fillStyle = '#121314'; context.fillRect(0, 0, width, height);
    context.save(); context.beginPath(); context.roundRect(x, y, panelWidth, panelHeight, 8); context.clip();
    context.drawImage(renderer.domElement, x, y, panelWidth, panelHeight); context.restore();
    // The cube and palette match the viewer's navigation.
    context.save(); context.translate(icon[0], icon[1]); context.scale(icon[2], icon[2]);
    context.strokeStyle = '#ffd166'; context.lineWidth = 1.2; context.lineJoin = 'round';
    const cube = new Path2D('M12 2 21 7V17L12 22 3 17V7L12 2ZM3 7 12 12 21 7M12 12V22M7.5 4.5 16.5 9.5V14.5');
    context.stroke(cube); context.restore();
    context.fillStyle = '#eef1f4'; context.font = `500 ${title[2]}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
    context.fillText('My Office', title[0], title[1]);
    context.fillStyle = '#ffd166'; context.fillRect(rule[0], rule[1], rule[2], rule[3]);
    context.fillStyle = '#8f99a7'; context.font = `${url[2]}px ui-monospace, Menlo, monospace`;
    context.fillText('office.trovster.com', url[0], url[1]);
    return await new Promise<Blob>((resolve, reject) => output.toBlob(blob => blob ? resolve(blob) : reject(new Error(`Could not export ${format} image`)), 'image/png'));
  } finally {
    objects.traverse(node => { if (node instanceof THREE.Mesh && !originalGeometries.has(node.geometry)) generatedGeometries.add(node.geometry); });
    generatedGeometries.forEach(geometry => geometry.dispose());
    studio.dispose(); renderer.dispose(); renderer.forceContextLoss();
  }
}
