import * as THREE from 'three';
import data from './preview-models.json';
import type { BuiltRoom } from '../runtime/types';

const furniture = [
  'Gray wingback reading chair', 'Herman Miller Aeron Chair Polished Aluminium',
  'Secretlab MAGNUS Pro Desk', 'Oak-topped fluted credenza', 'Printer steel and rustic oak bookshelf',
];

/** Cached geometry is independent of item builders, procedural textures and image downloads. */
export function createOfficePreviews(room: BuiltRoom, selected: ReadonlySet<string>) {
  const colors = data.palette.map(hex => new THREE.Color(`#${hex}`));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85, side: THREE.DoubleSide });
  const active = new Map<string, THREE.Mesh>();
  const models = data.models.filter(model => model.module === 'shell' || selected.has(model.module)).sort((a, b) => {
    const first = furniture.indexOf(a.name), second = furniture.indexOf(b.name);
    if (first !== -1 || second !== -1) return (first === -1 ? Infinity : first) - (second === -1 ? Infinity : second);
    return Math.max(...b.size) - Math.max(...a.size);
  });
  const remove = (name: string) => {
    const mesh = active.get(name);
    if (!mesh) return;
    mesh.removeFromParent(); mesh.geometry.dispose(); active.delete(name);
  };
  return {
    /** Paint the main furniture individually, then fill in the smaller previews in short batches. */
    *show() {
      let pending = 0;
      for (const model of models) {
        const positions = new Float32Array(model.vertices.length / 4 * 3), vertexColors = new Float32Array(positions.length);
        for (let vertex = 0; vertex < model.vertices.length / 4; vertex++) {
          for (let axis = 0; axis < 3; axis++) positions[vertex * 3 + axis] = model.vertices[vertex * 4 + axis] / model.grid[axis] * model.size[axis];
          colors[model.vertices[vertex * 4 + 3]].toArray(vertexColors, vertex * 3);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(vertexColors, 3));
        geometry.setIndex(model.indices); geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = `preview:${model.name}`; mesh.userData.preview = true;
        mesh.position.fromArray(model.origin); mesh.castShadow = mesh.receiveShadow = true;
        const parent = model.wall === undefined ? room.group : room.walls[model.wall].group;
        parent.add(mesh); active.set(model.name, mesh);
        pending++;
        if (furniture.includes(model.name) || pending >= 12) { pending = 0; yield; }
      }
      if (pending) yield;
    },
    /** Swap at publication, so a preview stays visible until its authored assembly is ready. */
    replaceCompleted() {
      const completed: string[] = [];
      room.group.traverse(object => {
        if (active.has(object.name) && ['static', 'dynamic'].includes(object.userData.physics?.type)) completed.push(object.name);
      });
      completed.forEach(remove);
    },
    dispose() {
      for (const name of active.keys()) remove(name);
      material.dispose();
    },
  };
}
