import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { setImmediate as nextFrame } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createServer } from 'vite';

// Exercise layout, batching, controls and cleanup without a GPU. Only the
// studio's PMREM bake is replaced; the shared renderer must remain owned by Room.
const studioPath = fileURLToPath(new URL('../src/knolling-studio.ts', import.meta.url));
let server, knolling;
class Element extends EventTarget {
  children = []; dataset = {}; attributes = new Map(); listeners = new Map();
  style = { touchAction: 'none', cursor: 'grab' };
  classList = { toggle() {}, remove() {} };
  clientWidth = 390; clientHeight = 844;
  constructor(tagName = 'div') { super(); this.tagName = tagName; }
  addEventListener(type, listener, options) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener); this.listeners.set(type, listeners);
    super.addEventListener(type, listener, options);
  }
  removeEventListener(type, listener, options) {
    this.listeners.get(type)?.delete(listener);
    super.removeEventListener(type, listener, options);
  }
  append(...children) { for (const child of children) { child.remove(); child.parent = this; this.children.push(child); } }
  replaceChildren(...children) { for (const child of [...this.children]) child.remove(); this.append(...children); }
  remove() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = undefined; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  getBoundingClientRect() { return { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 }; }
  getRootNode() { return document; }
  get ownerDocument() { return document; }
  getContext() { return { measureText: text => ({ width: text.length * 32 }), fillText() {} }; }
}

function fixture() {
  const host = new Element(), canvas = new Element('canvas');
  canvas.setAttribute('aria-label', 'Interactive office');
  let pixelRatio = 2;
  const renderer = {
    domElement: canvas, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.1,
    shadowMap: { enabled: true, type: THREE.PCFShadowMap, autoUpdate: false, needsUpdate: false },
    renderLists: { dispose() {} }, studioDisposals: 0, disposals: 0, contextLosses: 0, renders: 0,
    getPixelRatio: () => pixelRatio, setPixelRatio: value => { pixelRatio = value; },
    getSize: target => target.set(390, 844),
    getContext: () => ({ isContextLost: () => renderer.contextLost === true }),
    setSize() {}, dispose() { this.disposals++; }, forceContextLoss() { this.contextLosses++; },
    render(scene) { this.renders++; this.scene = scene; },
  };
  const group = new THREE.Group(), geometry = new THREE.BoxGeometry(.2, .3, .4);
  const material = new THREE.MeshStandardMaterial();
  for (let i = 0; i < 2; i++) {
    const item = new THREE.Mesh(geometry, material);
    item.name = `Test item ${i}`; item.userData.physics = { type: 'static' };
    item.userData.knolling = { category: 'Desk equipment' }; group.add(item);
  }
  return { host, renderer, canvas, geometry, room: { group, walls: [], ceiling: [] } };
}

async function settle() { for (let i = 0; i < 12; i++) await nextFrame(); }

before(async () => {
  globalThis.document = Object.assign(new Element(), { createElement: tag => new Element(tag) });
  globalThis.window = new Element();
  globalThis.devicePixelRatio = 3;
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.requestAnimationFrame = callback => setImmediate(() => callback(performance.now()));
  globalThis.cancelAnimationFrame = clearImmediate;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  server = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    plugins: [{
      name: 'stub-knolling-gpu-bake', enforce: 'pre',
      load(id) {
        if (id !== studioPath) return;
        return `import * as THREE from 'three';
          export function createKnollingStudio(renderer, scene, shadowMapSize) {
            renderer.toneMapping = THREE.NeutralToneMapping;
            renderer.toneMappingExposure = 1;
            renderer.shadowMap.autoUpdate = true;
            renderer.shadowSize = shadowMapSize;
            return { light: new THREE.DirectionalLight(), dispose() { renderer.studioDisposals++; } };
          }`;
      },
    }],
  });
  knolling = await server.ssrLoadModule('/src/knolling.ts');
});
afterEach(() => knolling.stopKnolling());
after(async () => { await server?.close(); });

test('touch knolling shares the room renderer and uses a smaller GPU budget', async () => {
  const { host, room, renderer, canvas } = fixture();
  await knolling.showKnolling(host, room, 'My Office', renderer);
  await settle();
  assert.equal(host.dataset.ready, '1');
  assert.equal(renderer.getPixelRatio(), 1);
  assert.equal(renderer.shadowSize, 1024);
  assert.equal(renderer.domElement, canvas);
  assert.equal(host.children.some(child => child.tagName === 'canvas'), false);
  assert.ok(renderer.renders > 0);
});

test('switching arrangements and reopening releases geometry without losing the shared context', async () => {
  const { host, room, renderer, canvas, geometry } = fixture();
  let sourceDisposals = 0, batchDisposals = 0;
  geometry.addEventListener('dispose', () => sourceDisposals++);
  for (let i = 0; i < 3; i++) {
    await knolling.showKnolling(host, room, 'My Office', renderer);
    await settle();
    renderer.scene.traverse(node => {
      if (node instanceof THREE.Mesh && node.geometry !== geometry) node.geometry.addEventListener('dispose', () => batchDisposals++);
    });
    const modeButtons = host.children.find(child => child.tagName === 'header').children[2].children[0].children;
    modeButtons[1].dispatchEvent(new Event('click'));
    await settle();
    assert.equal(host.dataset.grouped, '1');
    assert.equal(host.dataset.ready, '1');
    assert.equal(host.dataset.groups, '1');
    modeButtons[0].dispatchEvent(new Event('click'));
    await settle();
    assert.equal(host.dataset.grouped, '0');
    assert.equal(host.dataset.ready, '1');
    knolling.stopKnolling();
    assert.equal(renderer.getPixelRatio(), 2);
    assert.equal(renderer.toneMapping, THREE.AgXToneMapping);
    assert.equal(renderer.toneMappingExposure, 1.1);
    assert.equal(renderer.shadowMap.autoUpdate, false);
    assert.equal(canvas.getAttribute('aria-label'), 'Interactive office');
    assert.equal(canvas.style.touchAction, 'none');
    assert.equal(canvas.style.cursor, 'grab');
    assert.ok([...canvas.listeners.values()].every(listeners => listeners.size === 0));
  }
  assert.equal(sourceDisposals, 0);
  assert.equal(batchDisposals, 3);
  assert.equal(renderer.studioDisposals, 3);
  assert.equal(renderer.disposals, 0);
  assert.equal(renderer.contextLosses, 0);
});

test('leaving before the loading frame cancels setup without touching the renderer', async () => {
  const { host, room, renderer, canvas } = fixture();
  const opening = knolling.showKnolling(host, room, 'My Office', renderer);
  knolling.stopKnolling();
  await opening; await settle();
  assert.equal(renderer.renders, 0);
  assert.equal(renderer.studioDisposals, 0);
  assert.equal(renderer.getPixelRatio(), 2);
  assert.equal(canvas.listeners.size, 0);
});

test('desktop keeps its higher resolution and shadow quality', async () => {
  globalThis.matchMedia = () => ({ matches: false });
  try {
    const { host, room, renderer } = fixture();
    await knolling.showKnolling(host, room, 'My Office', renderer);
    await settle();
    assert.equal(host.dataset.ready, '1');
    assert.equal(renderer.getPixelRatio(), 1.5);
    assert.equal(renderer.shadowSize, 4096);
  } finally { globalThis.matchMedia = () => ({ matches: true }); }
});

test('a lost GPU context is reported and the view renders again after restoration', async context => {
  context.mock.method(console, 'error', () => {});
  const { host, room, renderer, canvas } = fixture();
  await knolling.showKnolling(host, room, 'My Office', renderer);
  await settle();
  renderer.contextLost = true;
  canvas.dispatchEvent(new Event('webglcontextlost'));
  knolling.invalidateKnolling();
  const renders = renderer.renders;
  await settle();
  assert.equal(host.dataset.ready, '0');
  assert.equal(renderer.renders, renders);
  renderer.contextLost = false;
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  await settle();
  assert.equal(host.dataset.ready, '1');
  assert.ok(renderer.renders > renders);
});

test('inactive room targets release their full-size buffers and resize correctly on return', async () => {
  const { createPipeline } = await server.ssrLoadModule('/src/runtime/render.ts');
  const { renderer } = fixture();
  const pipeline = createPipeline(renderer, new THREE.Scene(), new THREE.PerspectiveCamera());
  const [scenePass, bloom] = pipeline.composer.passes;
  const targets = [pipeline.composer.renderTarget1, pipeline.composer.renderTarget2,
    scenePass.target, scenePass.post, scenePass.ao.gtaoRenderTarget, scenePass.ao.pdRenderTarget,
    bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical];
  const released = new Set();
  targets.forEach(target => target.addEventListener('dispose', () => released.add(target)));
  try {
    pipeline.setSize(1, 1);
    assert.equal(released.size, targets.length);
    assert.ok(targets.every(target => target.width <= 2 && target.height <= 2));
    pipeline.setSize(844, 390);
    assert.equal(scenePass.target.width, 1688);
    assert.equal(scenePass.target.height, 780);
    assert.equal(pipeline.composer.renderTarget1.width, 1688);
    assert.equal(pipeline.composer.renderTarget1.height, 780);
  } finally {
    pipeline.composer.passes.forEach(pass => pass.dispose());
    pipeline.composer.dispose();
  }
});
