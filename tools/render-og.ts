/** Dev-only artwork generator. Import in the local viewer and call renderOg(room). */
import * as THREE from 'three';
import { createKnollingLayout } from '../src/knolling';
import { createKnollingStudio } from '../src/knolling-studio';
import { batchStatic } from '../src/runtime/batch';
import type { BuiltRoom } from '../src/runtime/types';

export async function renderOg(room: BuiltRoom): Promise<Blob> {
  const width = 864, height = 598;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(width, height);
  const scene = new THREE.Scene(), studio = createKnollingStudio(renderer, scene), { light } = studio;
  const layout = createKnollingLayout(room);
  const { objects, packed, originalGeometries, generatedGeometries } = layout;
  scene.add(objects); batchStatic(objects, [], { mergeDynamic: true });
  const extent = Math.max(packed.width, packed.height);
  Object.assign(light.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: .1, far: 50 });
  light.shadow.camera.updateProjectionMatrix();
  const aspect = width / height, span = Math.max(packed.height + .35, (packed.width + .35) / aspect);
  const camera = new THREE.OrthographicCamera(-span * aspect / 2, span * aspect / 2, span / 2, -span / 2, .1, 100);
  camera.position.set(0, 30, .001); camera.lookAt(0, 0, 0);
  try {
    renderer.render(scene, camera);
    const output = document.createElement('canvas'); output.width = 1200; output.height = 630;
    const context = output.getContext('2d')!;
    context.fillStyle = '#121314'; context.fillRect(0, 0, 1200, 630);
    context.save(); context.beginPath(); context.roundRect(320, 16, width, height, 8); context.clip();
    context.drawImage(renderer.domElement, 320, 16, width, height); context.restore();
    // The cube and palette match the viewer's navigation.
    context.save(); context.translate(44, 194); context.scale(2.2, 2.2);
    context.strokeStyle = '#ffd166'; context.lineWidth = 1.2; context.lineJoin = 'round';
    const cube = new Path2D('M12 2 21 7V17L12 22 3 17V7L12 2ZM3 7 12 12 21 7M12 12V22M7.5 4.5 16.5 9.5V14.5');
    context.stroke(cube); context.restore();
    context.fillStyle = '#eef1f4'; context.font = '500 50px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
    context.fillText('My Office', 44, 310);
    context.fillStyle = '#ffd166'; context.fillRect(44, 339, 40, 2);
    context.fillStyle = '#8f99a7'; context.font = '14px ui-monospace, Menlo, monospace';
    context.fillText('office.trovster.com', 44, 383);
    return await new Promise<Blob>((resolve, reject) => output.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not export OG image')), 'image/png'));
  } finally {
    objects.traverse(node => { if (node instanceof THREE.Mesh && !originalGeometries.has(node.geometry)) generatedGeometries.add(node.geometry); });
    generatedGeometries.forEach(geometry => geometry.dispose());
    studio.dispose(); renderer.dispose(); renderer.forceContextLoss();
  }
}
