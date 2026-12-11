import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import * as THREE from 'three';
import { createServer } from 'vite';

let server, WalkWorld, Walker, createWalkWorld, createWalkControls, snapshotItems, createItemLabels, batchStatic, layoutMeasurements, layoutFurniture;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  ({ WalkWorld, Walker, createWalkWorld, createWalkControls } = await server.ssrLoadModule('/src/walk.ts'));
  ({ snapshotItems, createItemLabels } = await server.ssrLoadModule('/src/labels.ts'));
  ({ batchStatic } = await server.ssrLoadModule('/src/runtime/batch.ts'));
  ({ layoutMeasurements, layoutFurniture } = await server.ssrLoadModule('/src/layout.ts'));
});
after(async () => { await server?.close(); });

const box = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const world = (boxes = [], ceiling = 2.385) => new WalkWorld(box(-2, 0, -2, 2, ceiling, 2), ceiling, boxes);
function playerIn(space = world()) { const player = new Walker(space); player.position.set(0, 0, 0); return player; }
function tick(player, frames, forward = 0, right = 0, crouch = false) {
  for (let i = 0; i < frames; i++) player.update(1 / 60, forward, right, 0, crouch);
}
function assertClear(player) { assert.ok(player.world.isFree(player.position, player.height), `Player intersects geometry at ${player.position.toArray()}`); }

test('WASD moves relative to heading, with equal straight and diagonal speeds', () => {
  const a = playerIn(), b = playerIn(), c = playerIn();
  tick(a, 30, 1); tick(b, 30, 1, 1);
  assert.ok(a.position.z < 0);
  assert.ok(Math.abs(a.position.length() - b.position.length()) < 1e-6);
  for (let i = 0; i < 30; i++) c.update(1 / 60, 1, 0, Math.PI / 2, false);
  assert.ok(c.position.x < 0 && Math.abs(c.position.z) < 1e-6);
});

test('all four room boundaries remain solid while walking and jumping', () => {
  for (const [forward, right] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const player = playerIn(); player.jump(); tick(player, 240, forward, right); assertClear(player);
    assert.ok(Math.abs(player.position.x) <= 1.82 && Math.abs(player.position.z) <= 1.82);
    assert.equal(player.position.y, 0);
  }
});

test('thin objects stop fast sweeps, and diagonal motion slides along furniture', () => {
  const space = world([box(.4, 0, -1.5, .405, 2, 1.5)]), player = playerIn(space);
  space.move(player.position, new THREE.Vector3(10, 0, 0), player.height);
  assert.ok(Math.abs(player.position.x - .22) < 1e-6); assertClear(player);
  tick(player, 60, 1, 1);
  assert.ok(player.position.z < -.8); assert.ok(player.position.x <= .22 + 1e-6); assertClear(player);
});

test('crouch fits below a desktop and cannot stand inside it', () => {
  const player = playerIn(world([box(-.7, .8, -.9, .7, .9, -.4)]));
  tick(player, 60, 1); assert.ok(player.position.z > -.3); assertClear(player);
  tick(player, 40, 1, 0, true); assert.ok(player.position.z < -.4); assert.equal(player.height, .7); assertClear(player);
  tick(player, 1); assert.equal(player.height, .7); assertClear(player);
  tick(player, 100, -1); assert.equal(player.height, 1.72); assertClear(player);
});

test('crouching and standing animate over time while preserving head clearance', () => {
  const player = playerIn();
  tick(player, 1, 0, 0, true); assert.ok(player.height > .7 && player.height < 1.72); assertClear(player);
  const initialHeight = player.height;
  tick(player, 6, 0, 0, true); assert.ok(player.height < initialHeight && player.height > .7); assertClear(player);
  tick(player, 12, 0, 0, true); assert.equal(player.height, .7);
  tick(player, 1); assert.ok(player.height > .7 && player.height < 1.72); assertClear(player);
  tick(player, 20); assert.equal(player.height, 1.72);
  const underDesk = playerIn(world([box(-.7, .8, -.7, .7, .9, .7)]));
  underDesk.height = .7;
  tick(underDesk, 60); assert.equal(underDesk.height, .7); assertClear(underDesk);
});

test('jump has gravity, cannot repeat in mid-air, hits the ceiling and lands on objects', () => {
  const player = playerIn(world([], 1.95));
  player.jump(); tick(player, 6); assert.ok(player.position.y > 0);
  const speed = player.velocityY; player.jump(); assert.equal(player.velocityY, speed);
  let highest = 0;
  for (let i = 0; i < 120; i++) { tick(player, 1); highest = Math.max(highest, player.position.y); assertClear(player); }
  assert.ok(highest <= 1.95 - 1.72 + 1e-6); assert.equal(player.position.y, 0); assert.ok(player.grounded);
  const platform = playerIn(world([box(-.6, 0, -.6, .6, .3, .6)]));
  platform.position.y = .5; platform.grounded = false; tick(platform, 120);
  assert.equal(platform.position.y, .3); assert.ok(platform.grounded); assertClear(platform);
});

test('jump passes over a low obstacle without passing through it', () => {
  const player = playerIn(world([box(-.5, 0, -.55, .5, .16, -.4)]));
  player.jump(); tick(player, 40, 1); assert.ok(player.position.z < -.7); assertClear(player);
  tick(player, 120); assert.equal(player.position.y, 0);
});

test('collision is captured before batching and survives cutaway visibility changes', () => {
  const group = new THREE.Group(), wall = new THREE.Group();
  const material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(.04, 2, 1), material); mesh.position.set(.5, 1, 0);
  const other = mesh.clone(); other.position.x = -.5; wall.add(mesh, other); group.add(wall);
  const room = { group, walls: [{ group: wall, def: { origin: new THREE.Vector3(-2, 0, -2), u: new THREE.Vector3(1, 0, 0), length: 4 } },
    { group: new THREE.Group(), def: { origin: new THREE.Vector3(2, 0, 2), u: new THREE.Vector3(-1, 0, 0), length: 4 } }], wallTop: 2.385 };
  const space = createWalkWorld(room); batchStatic(group, [wall]); wall.visible = false;
  const player = playerIn(space); tick(player, 120, 0, 1); assert.ok(player.position.x <= .3 + 1e-6); assertClear(player);
});

test('instanced obstacles, transformed meshes and clearance-aware spawning are included', () => {
  const group = new THREE.Group(), furniture = new THREE.Group(); furniture.position.set(.3, 0, 0);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 2, .2), new THREE.MeshBasicMaterial(), 1);
  mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(.2, 1, 0)); furniture.add(mesh); group.add(furniture);
  const room = { group, walls: [{ def: { origin: new THREE.Vector3(-2, 0, -2), u: new THREE.Vector3(1, 0, 0), length: 4 } },
    { def: { origin: new THREE.Vector3(2, 0, 2), u: new THREE.Vector3(-1, 0, 0), length: 4 } }], wallTop: 2.385 };
  const player = playerIn(createWalkWorld(room)); tick(player, 100, 0, 1);
  assert.ok(player.position.x <= .22 + 1e-6); assertClear(player);
  const spawn = player.world.findSpawn(new THREE.Vector3(.5, 0, 0)); assert.ok(spawn); assert.ok(player.world.isFree(spawn, 1.72));
  assert.equal(world([box(-2, 0, -2, 2, 2, 2)]).findSpawn(new THREE.Vector3()), undefined);
});

class Element extends EventTarget {
  hidden = true; style = {}; classList = { remove() {}, toggle() {} }; offsetWidth = 120;
  getBoundingClientRect() { return { left: 0, top: 0, width: 600, height: 600 }; }
  matches() { return false; } focus() {} setPointerCapture() {} hasPointerCapture() { return false; }
}
function dispatch(target, type, values = {}) { const event = new Event(type, { cancelable: true }); Object.assign(event, { button: 0, pointerId: 1, pointerType: 'mouse', clientX: 300, clientY: 300, ...values }); target.dispatchEvent(event); return event; }
function dom() {
  globalThis.HTMLElement = Element; globalThis.window = Object.assign(new Element(), { setTimeout });
  globalThis.document = Object.assign(new Element(), { hidden: false, querySelector: () => null });
  globalThis.innerWidth = 600; globalThis.innerHeight = 600;
  return { canvas: new Element(), tooltip: new Element() };
}

test('walk controls respond to keys and drag, and clear held movement on blur and exit', () => {
  const { canvas } = dom(), camera = new THREE.PerspectiveCamera(), controls = createWalkControls(canvas, camera, world(), () => {});
  assert.ok(controls.start()); controls.update(0); const start = camera.position.clone();
  dispatch(window, 'keydown', { code: 'KeyW' }); for (let i = 1; i <= 30; i++) controls.update(i * 1000 / 60);
  assert.ok(camera.position.z < start.z);
  dispatch(canvas, 'pointerdown'); dispatch(canvas, 'pointermove', { clientX: 350 }); dispatch(canvas, 'pointerup'); controls.update(520);
  assert.notEqual(camera.rotation.y, 0);
  dispatch(window, 'blur'); const stopped = camera.position.clone(); controls.update(600); controls.update(700); assert.equal(camera.position.z, stopped.z);
  dispatch(window, 'keydown', { code: 'KeyC' }); controls.update(720); assert.ok(controls.crouched);
  controls.stop(); dispatch(window, 'keydown', { code: 'KeyW' }); assert.equal(controls.update(800), false); controls.dispose();
});

test('native click, double-click and touch clicks select batched, transformed room objects', () => {
  const { canvas, tooltip } = dom(), group = new THREE.Group(), parent = new THREE.Group(); group.add(parent); parent.position.x = .3;
  const item = new THREE.Group(); item.name = 'Test chair'; item.userData.physics = { type: 'static' }; parent.add(item);
  item.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), new THREE.MeshBasicMaterial()));
  const other = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1), item.children[0].material); other.position.x = .1; item.add(other);
  const room = { group, walls: [] }, items = snapshotItems(room), camera = new THREE.PerspectiveCamera(42, 1, .05, 50);
  camera.position.set(.3, 0, 3); camera.lookAt(.3, 0, 0); batchStatic(group);
  let selections = 0; const labels = createItemLabels(canvas, camera, items, tooltip, () => selections++);
  dispatch(canvas, 'pointerdown'); dispatch(document, 'pointerup'); dispatch(canvas, 'click'); assert.equal(selections, 1);
  dispatch(canvas, 'dblclick'); assert.equal(selections, 2);
  dispatch(canvas, 'pointerdown', { pointerType: 'touch' }); dispatch(document, 'pointerup', { pointerType: 'touch' }); dispatch(canvas, 'click'); assert.equal(selections, 3);
  dispatch(canvas, 'pointerdown'); dispatch(document, 'pointermove', { clientX: 350 }); dispatch(document, 'pointermove'); dispatch(document, 'pointerup'); dispatch(canvas, 'click'); assert.equal(selections, 3);
  labels.setEnabled(false); dispatch(canvas, 'dblclick'); assert.equal(selections, 3); labels.dispose();
  dispatch(canvas, 'click'); assert.equal(selections, 3);
});

test('double-click zoom cancels pending object focus and also works over empty space', async () => {
  const { canvas, tooltip } = dom(), group = new THREE.Group();
  const item = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), new THREE.MeshBasicMaterial());
  item.name = 'Test chair'; item.userData.physics = { type: 'static' }; group.add(item);
  const camera = new THREE.PerspectiveCamera(42, 1, .05, 50); camera.position.z = 3;
  let selections = 0, zooms = 0;
  const labels = createItemLabels(canvas, camera, snapshotItems({ group, walls: [] }), tooltip, () => selections++, () => zooms++);
  dispatch(canvas, 'click', { detail: 1 }); dispatch(canvas, 'click', { detail: 2 }); dispatch(canvas, 'dblclick');
  assert.equal(zooms, 1);
  await new Promise(resolve => setTimeout(resolve, 380)); assert.equal(selections, 0);
  dispatch(canvas, 'dblclick', { clientX: 10, clientY: 10 }); assert.equal(zooms, 2);
  dispatch(canvas, 'click', { detail: 1 });
  await new Promise(resolve => setTimeout(resolve, 380)); assert.equal(selections, 1);
  dispatch(canvas, 'click', { detail: 1 }); labels.setEnabled(false);
  await new Promise(resolve => setTimeout(resolve, 380)); assert.equal(selections, 1);
  dispatch(canvas, 'dblclick'); assert.equal(zooms, 2); labels.dispose();
});

test('layout area comes from the measured polygon, with square-foot conversion', () => {
  const m = layoutMeasurements([[1.0898, -1.6457], [-1.0898, -1.6457], [-1.0898, 1.6457], [1.0898, 1.6457]]);
  assert.equal(m.width.toFixed(2), '2.18'); assert.equal(m.depth.toFixed(2), '3.29');
  assert.equal(m.area.toFixed(1), '7.2'); assert.equal(Math.round(m.squareFeet), 77);
  assert.equal(layoutMeasurements([[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]).area, 3);
});

test('cached previews respect module filters and replace only completed items, releasing their GPU resources', async () => {
  const { createOfficePreviews } = await server.ssrLoadModule('/src/office/previews.ts');
  const group = new THREE.Group(), walls = Array.from({ length: 4 }, () => ({ group: new THREE.Group() }));
  group.add(...walls.map(wall => wall.group));
  const room = { group, walls }, previews = createOfficePreviews(room, new Set(['workstation']));
  const frames = previews.show(); frames.next();
  assert.ok(group.getObjectByName('preview:Secretlab MAGNUS Pro Desk'), 'large furniture appears in the first batch');
  for (const _ of frames) { /* Complete the remaining preview batches. */ }
  const meshes = []; group.traverse(object => { if (object.userData.preview) meshes.push(object); });
  assert.ok(meshes.length > 10);
  assert.ok(group.getObjectByName('preview:LG 27UK850 Monitor and Articulated Arm'));
  assert.ok(!group.getObjectByName('preview:Gray wingback reading chair'));
  assert.ok(!group.getObjectByName('preview:Oak-topped fluted credenza'));
  assert.equal(snapshotItems({ group, walls: [] }).length, 0, 'previews never enter the real inventory');
  const disposed = new Map(); let materialsDisposed = 0;
  for (const mesh of meshes) {
    disposed.set(mesh.geometry, 0);
    mesh.geometry.addEventListener('dispose', () => disposed.set(mesh.geometry, disposed.get(mesh.geometry) + 1));
    assert.ok(mesh.geometry.index.count > 0);
  }
  meshes[0].material.addEventListener('dispose', () => materialsDisposed++);
  const real = new THREE.Mesh(new THREE.BoxGeometry(.7, .89, 1.5), new THREE.MeshBasicMaterial());
  real.name = 'Secretlab MAGNUS Pro Desk'; real.userData.physics = { type: 'static' }; group.add(real);
  previews.replaceCompleted();
  assert.ok(!group.getObjectByName('preview:Secretlab MAGNUS Pro Desk'));
  assert.equal(group.getObjectByName(real.name), real);
  assert.ok(group.getObjectByName('preview:LG 27UK850 Monitor and Articulated Arm'), 'other previews remain until their full model arrives');
  assert.equal([...disposed.values()].reduce((sum, value) => sum + value, 0), 1);
  assert.equal(materialsDisposed, 0, 'other previews still share the material');
  previews.dispose();
  assert.ok([...disposed.values()].every(count => count === 1));
  assert.equal(materialsDisposed, 1);
  assert.equal(group.getObjectByName(real.name), real);
});

test('the office shows low-poly items before fidelity upgrades, then stays collision-free across 32 routes', async () => {
  // Only texture loading and 2D drawing are replaced. All authored room geometry,
  // transforms, instancing, floor bounds and collision queries run unchanged.
  const noop = () => {};
  const context = new Proxy({
    measureText: text => ({ width: Math.max(1, text.length * 20), actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 5 }),
    createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
  }, { get: (target, key) => key in target ? target[key] : noop });
  const originalDocument = globalThis.document, originalLoader = THREE.TextureLoader.prototype.loadAsync;
  globalThis.document = { createElement: () => ({ width: 256, height: 256, getContext: () => context }) };
  const textureRequests = [];
  THREE.TextureLoader.prototype.loadAsync = async url => { textureRequests.push(url); const texture = new THREE.Texture(); texture.image = { width: 512, height: 512 }; return texture; };
  try {
    const { office } = await server.ssrLoadModule('/src/office/index.ts');
    const first = Promise.withResolvers(), resume = Promise.withResolvers();
    const stages = [], additions = [], seen = new Set(), previewGeometry = new Set(), disposedPreviews = new Set();
    const build = office.build({ onProgress(room, message) {
      const names = [], previews = []; let books = 0, previewTriangles = 0;
      room.group.traverse(object => {
        if (['static', 'dynamic'].includes(object.userData.physics?.type)) names.push(object.name);
        if (object.userData.knolling?.category === 'Books') books++;
        if (object.userData.preview) {
          previews.push(object.name.slice('preview:'.length));
          previewTriangles += object.geometry.index.count / 3;
          if (!previewGeometry.has(object.geometry)) {
            previewGeometry.add(object.geometry);
            object.geometry.addEventListener('dispose', () => disposedPreviews.add(object.geometry));
          }
        }
      });
      assert.ok(previews.every(name => !names.includes(name)), 'previews and detailed models never overlap at publication');
      for (const name of names) if (!seen.has(name)) { additions.push(name); seen.add(name); }
      stages.push({ room, message, names, previews, previewTriangles, books, textures: textureRequests.length });
      if (stages.length === 1) { first.resolve(room); return resume.promise; }
    } });
    const boxRoom = await first.promise;
    assert.equal(boxRoom.walls.length, 4);
    assert.ok(boxRoom.group.getObjectByName('floor'));
    assert.ok(boxRoom.group.getObjectByName('ceiling'));
    assert.deepEqual(stages[0].names, []);
    assert.equal(textureRequests.length, 0, 'the box never waits for a texture');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(stages.length, 1, 'construction waits for the viewer to paint');
    assert.equal(textureRequests.length, 0);
    resume.resolve();
    const room = await build, player = new Walker(createWalkWorld(room));
    assert.ok(stages.every(stage => stage.room === room), 'assemblies extend the already displayed room');
    const coarse = stages.find(stage => stage.previews.length === 110);
    assert.ok(coarse, 'every authored assembly has a low-poly preview');
    assert.equal(coarse.names.length, 0, 'all previews appear before building any detailed items');
    assert.equal(coarse.textures, 0, 'the complete low-poly scene needs no textures');
    assert.ok(coarse.previewTriangles >= 58500 && coarse.previewTriangles <= 67500, 'richer previews stay within the loading budget');
    assert.equal(stages.at(-1).previews.length, 0, 'no placeholders remain in the final scene');
    assert.equal(disposedPreviews.size, previewGeometry.size, 'replaced preview buffers are released');
    assert.deepEqual(additions.slice(0, 4), [
      'Gray wingback reading chair', 'Herman Miller Aeron Chair Polished Aluminium',
      'Secretlab MAGNUS Pro Desk', 'Oak-topped fluted credenza',
    ]);
    assert.equal(stages.find(stage => stage.names.includes('Oak-topped fluted credenza')).textures, 0);
    assert.deepEqual(stages.filter(stage => stage.message === 'Adding the books…').slice(0, 19).map(stage => stage.books),
      Array.from({ length: 19 }, (_, index) => index + 1), 'books arrive individually');
    assert.equal(stages.at(-1).names.length, 110, 'all authored assemblies survive staged construction');
    const controller = new AbortController(), requestsBeforeAbort = textureRequests.length;
    await assert.rejects(office.build({ signal: controller.signal, onProgress() { controller.abort(); } }), { name: 'AbortError' });
    assert.equal(textureRequests.length, requestsBeforeAbort, 'a cancelled build stops before loading more assets');
    const previewController = new AbortController(); let cancelledRoom, cancelledBuffers = 0, disposedBuffers = 0;
    await assert.rejects(office.build({ signal: previewController.signal, onProgress(partial) {
      partial.group.traverse(object => {
        if (object.userData.preview) {
          cancelledBuffers++;
          object.geometry.addEventListener('dispose', () => disposedBuffers++);
        }
      });
      if (cancelledBuffers) { cancelledRoom = partial; previewController.abort(); }
    } }), { name: 'AbortError' });
    assert.ok(cancelledBuffers > 0);
    assert.equal(disposedBuffers, cancelledBuffers, 'cancelling a partially displayed preview releases its buffers');
    cancelledRoom.group.traverse(object => assert.ok(!object.userData.preview, 'cancelled previews are detached'));
    assert.equal(textureRequests.length, requestsBeforeAbort);
    const chair = room.group.getObjectByName('Gray wingback reading chair').clone();
    chair.position.set(0, 0, 0); chair.rotation.set(0, 0, 0); chair.updateMatrixWorld(true);
    let chairTriangles = 0;
    chair.traverse(object => { if (object.isMesh) chairTriangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3; });
    assert.ok(chairTriangles < 50000, 'the reading chair stays below 50,000 triangles');
    const chairBounds = new THREE.Box3().setFromObject(chair, true), chairSize = chairBounds.getSize(new THREE.Vector3());
    [.82, 1.01, .96].forEach((dimension, axis) => assert.ok(Math.abs(chairSize.getComponent(axis) - dimension) < .00001));
    assert.ok(Math.abs(chairBounds.min.y) < .00001, 'the four feet retain floor contact');
    const seatBounds = new THREE.Box3().setFromObject(chair.getObjectByName('Removable softly crowned seat cushion'), true);
    assert.ok(Math.abs(seatBounds.max.y - .45) < .00001, 'the seat keeps its measured height');
    const back = chair.getObjectByName('Reclining back upholstery with five pulled tufts'), tuftRay = new THREE.Raycaster();
    const buttons = chair.children.filter(object => object.name === 'Fabric covered recessed back button');
    assert.equal(buttons.length, 5);
    for (const button of buttons) {
      const depth = [-.035, 0, .035].map(offset => {
        tuftRay.set(new THREE.Vector3(button.position.x + offset, button.position.y, 2), new THREE.Vector3(0, 0, -1));
        const hit = tuftRay.intersectObject(back, false)[0]; assert.ok(hit); return hit.point.z;
      });
      assert.ok((depth[0] + depth[2]) / 2 - depth[1] > .015, 'cloth still pulls inward around every back button');
    }
    assert.ok(player.spawn(new THREE.Vector3(-.35, 0, 1.05))); assertClear(player);
    for (const crouch of [false, true]) for (let heading = 0; heading < 16; heading++) {
      assert.ok(player.spawn(new THREE.Vector3(-.35, 0, 1.05))); player.jump();
      for (let frame = 0; frame < 180; frame++) { player.update(1 / 60, 1, 0, heading * Math.PI / 8, crouch); assertClear(player); }
    }
    const items = snapshotItems(room), furniture = layoutFurniture(items);
    assert.equal(items.length, 104);
    assert.equal(furniture.length, 6);
    assert.ok(furniture.some(entry => entry.name === 'Sideboard'));
    assert.ok(furniture.some(entry => entry.name === 'Bambu Labs 3D Printer'));
    assert.ok(furniture.every(entry => !/dog bed|radiator|thermostatic/i.test(entry.name)));
    assert.ok(furniture.some(entry => /Aeron Chair/.test(entry.name)));
    assert.ok(furniture.some(entry => /STRANDMON Chair/.test(entry.name)));
    const dyson = items.find(item => item.sourceName === 'Dyson Pure Cool white silver purifier');
    assert.ok(dyson);
    for (const wall of room.walls) {
      for (const x of [dyson.bounds.min.x, dyson.bounds.max.x]) for (const z of [dyson.bounds.min.z, dyson.bounds.max.z]) {
        const clearance = new THREE.Vector3(x, 0, z).sub(wall.def.origin).dot(wall.def.n);
        assert.ok(clearance >= .04, `Dyson assembly clips or crowds ${wall.def.name}: ${clearance} m`);
      }
    }
  } finally { globalThis.document = originalDocument; THREE.TextureLoader.prototype.loadAsync = originalLoader; }
});
