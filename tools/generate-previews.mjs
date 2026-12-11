// Cache coarse, untextured versions of the authored geometry. Never reads capture data.
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
// Scale triangle capacity and clustering resolution together.
const detailScale = 4;
const noop = () => {};
// Geometry is real; procedural drawing and texture downloads are unnecessary for this cache.
const context = new Proxy({
  measureText: text => ({ width: text.length * 20 }),
  createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
}, { get: (target, key) => target[key] ?? noop });
globalThis.document = { createElement: () => ({ getContext: () => context }) };
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();

const server = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { buildRoomBox, buildShell } = await server.ssrLoadModule('/src/office/shell.ts');
  const shell = await buildShell(buildRoomBox()), room = new THREE.Group();
  room.add(shell.floor, shell.ceiling, shell.pendant, ...shell.walls.map(wall => wall.group));
  const modules = new Map();
  const tag = (object, module) => object.traverse(child => {
    if (['static', 'dynamic'].includes(child.userData.physics?.type)) modules.set(child, module);
  });
  tag(room, 'shell');
  const files = (await fs.readdir(new URL('../src/office/items/', import.meta.url))).filter(name => name.endsWith('.ts') && !name.startsWith('_')).sort();
  for (const file of files) {
    const name = file.slice(0, -3), module = await server.ssrLoadModule(`/src/office/items/${file}`);
    const ctx = {
      wallGroups: shell.walls.map(wall => wall.group),
      attachWall(index, object) { shell.walls[index].group.add(object); tag(object, name); return object; },
      addLight: light => shell.lights.add(light),
    };
    for (const build of [module.buildFurniture, module.build]) {
      if (!build) continue;
      const object = await build(ctx); room.add(object); tag(object, name);
    }
  }
  room.updateMatrixWorld(true);
  const sources = [...modules.keys()], named = new Set(sources), palette = [], paletteIndex = new Map();
  const colorIndex = material => {
    const color = material.color ?? new THREE.Color('#999999');
    const hex = color.getHexString();
    if (!paletteIndex.has(hex)) { paletteIndex.set(hex, palette.length); palette.push(hex); }
    return paletteIndex.get(hex);
  };
  let originalTriangles = 0;
  const models = sources.map(source => {
    const bounds = new THREE.Box3().setFromObject(source, true), size = bounds.getSize(new THREE.Vector3());
    const parts = [], point = new THREE.Vector3(), instance = new THREE.Matrix4();
    const visit = object => {
      if (object !== source && named.has(object)) return;
      if (object.isMesh) {
        const geometry = object.geometry, attribute = geometry.getAttribute('position');
        geometry.computeBoundingBox();
        const partSize = geometry.boundingBox.getSize(new THREE.Vector3()).multiply(object.getWorldScale(new THREE.Vector3()));
        // Leave stitches, screws and similarly tiny parts for the detailed model.
        if (partSize.length() >= size.length() * .012) {
          const count = object.isInstancedMesh ? object.count : 1;
          for (let index = 0; index < count; index++) {
            const matrix = object.matrixWorld.clone();
            if (object.isInstancedMesh) { object.getMatrixAt(index, instance); matrix.multiply(instance); }
            const positions = new Float32Array(attribute.count * 3);
            for (let vertex = 0; vertex < attribute.count; vertex++) {
              point.fromBufferAttribute(attribute, vertex).applyMatrix4(matrix).sub(bounds.min);
              positions.set(point.toArray(), vertex * 3);
            }
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            const groups = Array.isArray(object.material) ? geometry.groups : [{ start: 0, count: geometry.index?.count ?? attribute.count, materialIndex: 0 }];
            for (const group of groups) {
              const material = materials[group.materialIndex];
              if (!material || material.visible === false || material.opacity < .25) continue;
              parts.push({ positions, indices: geometry.index?.array, start: group.start, count: group.count, color: colorIndex(material) });
              originalTriangles += group.count / 3;
            }
          }
        }
      }
      for (const child of object.children) visit(child);
    };
    visit(source);
    const largest = Math.max(...size.toArray()), budget = Math.round((largest > .65 ? 1800 : 400) * detailScale);
    let mesh;
    for (const baseResolution of [24, 18, 14, 10, 7, 5, 3]) {
      const resolution = Math.ceil(baseResolution * Math.sqrt(detailScale));
      const grid = size.toArray().map(axis => Math.max(2, Math.round(axis / largest * resolution)));
      const vertices = [], triangles = [], cells = new Map(), faces = new Set();
      for (const part of parts) {
        const remap = new Uint32Array(part.positions.length / 3);
        for (let index = 0; index < remap.length; index++) {
          const coords = grid.map((steps, axis) => Math.round(part.positions[index * 3 + axis] / (size.getComponent(axis) || 1) * steps));
          const key = [...coords, part.color].join(',');
          if (!cells.has(key)) { cells.set(key, vertices.length / 4); vertices.push(...coords, part.color); }
          remap[index] = cells.get(key);
        }
        for (let index = part.start; index < part.start + part.count; index += 3) {
          const a = remap[part.indices?.[index] ?? index], b = remap[part.indices?.[index + 1] ?? index + 1], c = remap[part.indices?.[index + 2] ?? index + 2];
          if (a === b || b === c || c === a) continue;
          const ab = [0, 1, 2].map(axis => vertices[b * 4 + axis] - vertices[a * 4 + axis]);
          const ac = [0, 1, 2].map(axis => vertices[c * 4 + axis] - vertices[a * 4 + axis]);
          if (ab[1] * ac[2] === ab[2] * ac[1] && ab[2] * ac[0] === ab[0] * ac[2] && ab[0] * ac[1] === ab[1] * ac[0]) continue;
          const face = [a, b, c].sort((x, y) => x - y).join(',');
          if (faces.has(face)) continue;
          faces.add(face); triangles.push(a, b, c);
        }
      }
      // Compact away cells that no surviving triangle uses.
      const used = new Map(), packed = [], indices = triangles.map(index => {
        if (!used.has(index)) { used.set(index, used.size); packed.push(...vertices.slice(index * 4, index * 4 + 4)); }
        return used.get(index);
      });
      mesh = { grid, vertices: packed, indices };
      if (indices.length / 3 <= budget) break;
    }
    if (!mesh.indices.length) throw new Error(`No preview faces for ${source.name}`);
    let wall;
    for (let parent = source.parent; parent; parent = parent.parent) {
      const index = shell.walls.findIndex(candidate => candidate.group === parent);
      if (index !== -1) wall = index;
    }
    return {
      name: source.name, module: modules.get(source), ...(wall === undefined ? {} : { wall }),
      origin: bounds.min.toArray().map(value => +value.toFixed(5)), size: size.toArray().map(value => +value.toFixed(5)), ...mesh,
    };
  });
  const output = JSON.stringify({ palette, models }) + '\n';
  await fs.writeFile(new URL('../src/office/preview-models.json', import.meta.url), output);
  console.log(`Cached ${models.length} previews: ${models.reduce((sum, model) => sum + model.indices.length / 3, 0).toLocaleString()} triangles (from ${originalTriangles.toLocaleString()}), ${(Buffer.byteLength(output) / 1024).toFixed(0)} KB.`);
} finally {
  await server.close();
}
