import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bindOptionDrag } from './option-drag';
import { office } from './office';
import { configureRenderer } from './runtime/lighting';
import { applyRoomRendering, configureRoomRendering, createPipeline, precompileRoomRendering } from './runtime/render';
import { updateCameraDepth } from './runtime/camera-depth';
import type { BuiltRoom } from './runtime/types';
import { collectInventory, showKnolling, stopKnolling, setKnollingLabels, invalidateKnolling } from './knolling';
import { bindBrowserClock } from './office/browser-clock';
import { getItemLink } from './catalog';
import { officeBooks } from './book-catalog';
import { createGearPreview } from './gear-preview';
import { createItemLights, type ItemLight } from './item-lights';
import { createOfficeEnvironment } from './environment';
import { snapshotItems, createItemLabels, type RoomItem } from './labels';
import { mountGear, gearForItem, gearItems } from './gear';
import { showLayout } from './layout';
import { createWalkWorld, createWalkControls } from './walk';

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = element<HTMLCanvasElement>('room-canvas');
const knollingHost = element<HTMLElement>('knolling');
const gearHost = element<HTMLElement>('gear');
const layoutHost = element<HTMLElement>('layout');
const walkButton = element<HTMLButtonElement>('walk-toggle');
const walkActions = element<HTMLElement>('walk-actions');
const settings = element<HTMLElement>('settings');
const settingsButton = element<HTMLButtonElement>('settings-toggle');
const colophon = element<HTMLDialogElement>('colophon');
const colophonButton = element<HTMLButtonElement>('colophon-toggle');
const labelsButton = element<HTMLButtonElement>('labels-toggle');
const detail = element<HTMLElement>('item-detail');
const loading = element<HTMLElement>('loading');
const mainNav = document.querySelector<HTMLElement>('.main-nav')!;
const cameraNav = element<HTMLElement>('room-camera-nav');
function positionKnollingControls() {
  document.documentElement.style.setProperty('--navigation-bottom', `${mainNav.getBoundingClientRect().bottom}px`);
  document.documentElement.style.setProperty('--room-footer-height', `${element<HTMLElement>('room-footer').getBoundingClientRect().height}px`);
}
const navObserver = new ResizeObserver(() => { positionKnollingControls(); if (document.body.dataset.ready === '1') resizeCamera(); });
navObserver.observe(mainNav); navObserver.observe(element<HTMLElement>('room-footer')); positionKnollingControls();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
// Neutral tone mapping compresses the dark toe; this yields the CSS #121314 backdrop.
scene.background = new THREE.Color().setRGB(.031112, .031573, .032054);
configureRenderer(renderer, scene);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .05, 50);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = !reduceMotion;
controls.dampingFactor = .22;
controls.rotateSpeed = .7;
const stopOptionDrag = bindOptionDrag(controls, canvas);
controls.zoomToCursor = true;
controls.screenSpacePanning = true;
controls.minDistance = .12;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI / 2 + .06;
controls.listenToKeyEvents(canvas);
const pipeline = createPipeline(renderer, scene, camera);

type View = 'room' | 'layout' | 'knolling' | 'wireframe' | 'gear';
let view: View = 'room';
let room: BuiltRoom;
let items: RoomItem[] = [];
let labels: ReturnType<typeof createItemLabels> | undefined;
let environment: ReturnType<typeof createOfficeEnvironment> | undefined;
let clock: ReturnType<typeof bindBrowserClock> | undefined;
let gearGallery: ReturnType<typeof mountGear> | undefined;
let itemLights: ReturnType<typeof createItemLights> | undefined;
let walk: ReturnType<typeof createWalkControls> | undefined;
let orbitPose: { position: THREE.Vector3; target: THREE.Vector3; preset?: CameraPreset } | undefined;
let selectedLight: ItemLight | undefined;
let ready = false;
let roomComplete = false;
const buildController = new AbortController();
let dirty = true;
let frame = 0;
let disposed = false;
type CameraPreset = 'default' | 'top' | 'north' | 'east' | 'south' | 'west';
let activeCamera: CameraPreset | undefined = 'default';
let presetPose: { position: THREE.Vector3; target: THREE.Vector3 } | undefined;
let labelsOn = true;
let settledTimer = 0;
let renderCount = 0;
let wireScene: THREE.Scene;
const wireCopies = new Map<THREE.Object3D, THREE.Object3D>();
const wireMaterial = new THREE.MeshBasicMaterial({ color: '#9daeb8', wireframe: true, side: THREE.DoubleSide, toneMapped: false });
let transition: { start: number; duration: number; fromTarget: THREE.Vector3; toTarget: THREE.Vector3; fromOrbit: THREE.Spherical; toOrbit: THREE.Spherical } | undefined;
const roomBounds = new THREE.Box3(new THREE.Vector3(-1.24, -.06, -1.83), new THREE.Vector3(1.24, 2.45, 1.83));
async function setLoadingMessage(message: string) {
  if (disposed) return;
  element<HTMLElement>('loading-message').textContent = message;
  // Return to the browser after a frame, allowing a paint and input before more model work.
  await new Promise<void>(resolve => {
    if (document.hidden) setTimeout(resolve, 0);
    else requestAnimationFrame(() => setTimeout(resolve, 0));
  });
}

function requestFrame() {
  if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(render);
}
function invalidate() { dirty = true; requestFrame(); }
function setResolution(moving: boolean) {
  if (view !== 'room' && view !== 'wireframe') return;
  const ratio = Math.min(devicePixelRatio, moving || !roomComplete ? 1 : 2);
  if (renderer.getPixelRatio() === ratio) return;
  renderer.setPixelRatio(ratio); pipeline.setPixelRatio(ratio); invalidate();
}
controls.addEventListener('change', invalidate);
controls.addEventListener('start', () => { transition = undefined; labels?.hide(); clearTimeout(settledTimer); setResolution(true); });
controls.addEventListener('end', () => { settledTimer = window.setTimeout(() => setResolution(false), 220); });
THREE.DefaultLoadingManager.onLoad = invalidate;

const mid = new THREE.Vector3(), toCamera = new THREE.Vector3();
function updateCutaway() {
  const inside = walk?.active || camera.position.x > -1.09 && camera.position.x < 1.09 && camera.position.z > -1.65 && camera.position.z < 1.65 && camera.position.y < room.wallTop;
  for (const wall of room.walls) {
    mid.copy(wall.def.origin).addScaledVector(wall.def.u, wall.def.length / 2);
    wall.group.visible = inside || toCamera.copy(camera.position).sub(mid).dot(wall.def.n) > 0;
  }
  for (const ceiling of room.ceiling) ceiling.visible = inside || camera.position.y < room.wallTop;
  for (const [source, copy] of wireCopies) copy.visible = source.visible;
}
function render(time: number) {
  frame = 0;
  if (!ready || !room || disposed || view === 'knolling' || view === 'gear' || view === 'layout') return;
  if (transition) {
    const fraction = THREE.MathUtils.clamp((time - transition.start) / transition.duration, 0, 1);
    const smooth = fraction * fraction * (3 - 2 * fraction);
    controls.target.lerpVectors(transition.fromTarget, transition.toTarget, smooth);
    const { fromOrbit, toOrbit } = transition;
    camera.position.setFromSphericalCoords(
      THREE.MathUtils.lerp(fromOrbit.radius, toOrbit.radius, smooth),
      THREE.MathUtils.lerp(fromOrbit.phi, toOrbit.phi, smooth),
      THREE.MathUtils.lerp(fromOrbit.theta, toOrbit.theta, smooth),
    ).add(controls.target);
    if (fraction === 1) transition = undefined;
    dirty = true;
  }
  const changed = walk?.active ? walk.update(time) : controls.update();
  if (walk?.active) element<HTMLButtonElement>('walk-crouch').setAttribute('aria-pressed', String(walk.crouched));
  if (!transition && activeCamera && presetPose && (camera.position.distanceToSquared(presetPose.position) > .000001 || controls.target.distanceToSquared(presetPose.target) > .000001)) setActiveCamera(undefined);
  if (!dirty && !changed) { if (walk?.active) requestFrame(); return; }
  updateCameraDepth(camera, roomBounds, !walk?.active);
  updateCutaway();
  if (view === 'room') { pipeline.render(); renderCount++; }
  else if (view === 'wireframe') { renderer.render(wireScene, camera); renderCount++; }
  dirty = false;
  if (changed || transition || walk?.active) requestFrame();
}

function fittedPosition(bounds: THREE.Box3, target: THREE.Vector3, direction: THREE.Vector3, padding: number) {
  const forward = direction.clone().normalize();
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();
  if (right.lengthSq() < .000001) right.set(1, 0, 0);
  const up = new THREE.Vector3().crossVectors(forward, right).normalize();
  const vertical = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const horizontal = vertical * camera.aspect;
  let distance = 0;
  for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
    const point = new THREE.Vector3(x, y, z).sub(target);
    distance = Math.max(distance, Math.abs(point.dot(up)) * padding / vertical + point.dot(forward), Math.abs(point.dot(right)) * padding / horizontal + point.dot(forward));
  }
  return target.clone().addScaledVector(forward, Math.max(.25, distance));
}
function moveCamera(position: THREE.Vector3, target: THREE.Vector3, animate = true, duration = 520) {
  const from = camera.position.clone(), fromTarget = controls.target.clone();
  const damping = controls.enableDamping;
  // Clear residual drag inertia without moving away from the displayed pose.
  controls.enableDamping = false; controls.update();
  camera.position.copy(from); controls.target.copy(fromTarget); controls.update(); controls.enableDamping = damping;
  if (animate && !reduceMotion) {
    const fromOrbit = new THREE.Spherical().setFromVector3(from.clone().sub(fromTarget));
    const toOrbit = new THREE.Spherical().setFromVector3(position.clone().sub(target));
    // Follow the shortest heading arc, including across the +/-PI boundary.
    // Cartesian paths make heading jump when leaving the almost-vertical Top view.
    toOrbit.theta = fromOrbit.theta + THREE.MathUtils.euclideanModulo(toOrbit.theta - fromOrbit.theta + Math.PI, Math.PI * 2) - Math.PI;
    transition = { start: performance.now(), duration, fromTarget, toTarget: target, fromOrbit, toOrbit };
  }
  else { transition = undefined; camera.position.copy(position); controls.target.copy(target); controls.update(); }
  invalidate();
}
function setActiveCamera(preset: CameraPreset | undefined) {
  activeCamera = preset; document.body.dataset.cameraPreset = preset ?? 'custom';
  cameraNav.querySelectorAll<HTMLButtonElement>('[data-camera]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.camera === preset)));
}
function frameCamera() {
  const top = cameraNav.getBoundingClientRect().bottom + 16;
  const footer = element<HTMLElement>('room-footer');
  const bottom = Math.max(24, innerHeight - footer.getBoundingClientRect().top + 16);
  const side = innerWidth < 620 ? 16 : 24;
  // Expand the projection around a fitted safe area, leaving the canvas and
  // pointer coordinates intact while keeping complete views clear of the UI.
  camera.setViewOffset(Math.max(1, innerWidth - side * 2), Math.max(1, innerHeight - top - bottom), -side, -top, innerWidth, innerHeight);
}
function selectCamera(preset: CameraPreset, animate = true) {
  if (!room) return;
  stopWalking();
  detail.hidden = true; labels?.hide(); frameCamera();
  const target = preset === 'top' ? controls.target.clone() : new THREE.Vector3(0, preset === 'default' ? .98 : 1.05, 0);
  const directions: Record<Exclude<CameraPreset, 'default' | 'top'>, THREE.Vector3> = {
    north: new THREE.Vector3(0, .34, 1),
    east: new THREE.Vector3(-1, .34, 0), south: new THREE.Vector3(0, .34, -1), west: new THREE.Vector3(1, .34, 0),
  };
  let position: THREE.Vector3;
  if (preset === 'top') {
    const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
    // Retain azimuth just off the pole so lookAt never switches to north-up.
    orbit.phi = .00001;
    position = new THREE.Vector3().setFromSpherical(orbit).add(target);
  } else {
    const direction = preset === 'default' ? new THREE.Vector3(...room.camera.orbit).sub(new THREE.Vector3(...room.camera.target)) : directions[preset];
    position = fittedPosition(roomBounds, target, direction, innerWidth < 620 ? 1.10 : 1.08);
  }
  setActiveCamera(preset); presetPose = { position: position.clone(), target: target.clone() };
  moveCamera(position, target, animate);
}
function home(animate = true) { selectCamera('default', animate); }
function zoomIn() {
  if (view !== 'room' || walk?.active) return;
  const target = controls.target.clone();
  const offset = camera.position.clone().sub(target);
  offset.setLength(Math.max(controls.minDistance, offset.length() * .6));
  setActiveCamera(undefined); labels?.hide();
  moveCamera(target.clone().add(offset), target, true, 200);
}
function resizeCamera() {
  if (!room || view === 'gear' || view === 'knolling' || view === 'layout') return;
  if (walk?.active) { camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); invalidate(); return; }
  frameCamera();
  if (activeCamera && activeCamera !== 'top') selectCamera(activeCamera, false); else invalidate();
}
function focusSource(sourceName: string) {
  const item = items.find(candidate => candidate.sourceName === sourceName || candidate.sources?.some(source => source.name === sourceName));
  if (item?.labelVisible) focusItem(item);
}
function focusItem(item: RoomItem, product = gearForItem(item)) {
  if (view !== 'room' && view !== 'wireframe') void setView('room');
  stopWalking();
  setActiveCamera(undefined);
  const bounds = item.bounds.clone();
  if (product) gearItems(item, product, items).forEach(part => bounds.union(part.bounds));
  const center = bounds.getCenter(new THREE.Vector3());
  const wall = room.walls.find(candidate => candidate.group === item.wall);
  const direction = product?.view ? new THREE.Vector3(...product.view)
    : item.sourceName === 'Silver iPod and white dock' ? new THREE.Vector3(1, .25, 0)
    : wall ? wall.def.n.clone().add(new THREE.Vector3(0, .15, 0)) : new THREE.Vector3(-center.x, .55, -center.z);
  if (direction.x * direction.x + direction.z * direction.z < .001) direction.set(-1, .7, 1);
  moveCamera(fittedPosition(bounds, center, direction, 1.45), center);
  element<HTMLElement>('item-title').textContent = item.name;
  const book = officeBooks[item.sourceName];
  const cover = element<HTMLImageElement>('item-cover');
  cover.hidden = !book;
  if (book) { cover.src = book.cover; cover.alt = `Cover of ${book.title}`; }
  else { cover.removeAttribute('src'); cover.alt = ''; }
  const link = element<HTMLAnchorElement>('item-link');
  const url = getItemLink(item.sourceName) ?? product?.link;
  link.hidden = !url;
  if (url) link.href = url; else link.removeAttribute('href');
  selectedLight = itemLights?.get(item.sourceName);
  element<HTMLElement>('item-light-control').hidden = !selectedLight;
  if (selectedLight) {
    const toggle = element<HTMLButtonElement>('item-light');
    toggle.setAttribute('aria-label', `${selectedLight.name} light`);
    toggle.setAttribute('aria-checked', String(selectedLight.enabled));
  }
  detail.hidden = false;
  canvas.focus({ preventScroll: true });
  labels?.hide();
}

function closeSettings() { settings.hidden = true; settingsButton.setAttribute('aria-expanded', 'false'); }
const viewNames = new Set<View>(['room', 'layout', 'knolling', 'wireframe', 'gear']);
function hashView(): View { const value = location.hash.slice(1) as View; return viewNames.has(value) ? value : 'room'; }
async function setView(next: View, historyMode: 'push' | 'none' = 'push') {
  if (!roomComplete) return;
  if (next === view) { stopWalking(); return; }
  stopWalking();
  if (view === 'knolling') stopKnolling();
  view = next; document.body.dataset.view = view;
  if (historyMode === 'push') history.pushState(null, '', view === 'room' ? location.pathname + location.search : `#${view}`);
  closeSettings(); detail.hidden = true; labels?.hide();
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
  gearHost.hidden = view !== 'gear'; knollingHost.hidden = view !== 'knolling'; layoutHost.hidden = view !== 'layout';
  canvas.hidden = view === 'gear' || view === 'layout';
  controls.enabled = view === 'room' || view === 'wireframe';
  element<HTMLElement>('room-footer').hidden = view !== 'room' && view !== 'wireframe';
  cameraNav.hidden = view !== 'room' && view !== 'wireframe';
  labelsButton.disabled = view === 'gear' || view === 'layout';
  labels?.setEnabled(view === 'room' || view === 'wireframe');
  // Resizing releases the inactive post-processing targets before knolling
  // uploads its arrangement. Recreate full-size buffers only for the room.
  pipeline.setSize(controls.enabled ? innerWidth : 1, controls.enabled ? innerHeight : 1);
  if (view === 'knolling') { await showKnolling(knollingHost, room, 'My Office', renderer, { labels: labelsOn, onSelect: focusSource }); if (view !== 'knolling') stopKnolling(); }
  else if (view === 'gear') { void gearGallery?.load(); }
  else if (view === 'layout') { /* The measured plan is mounted once after the model loads. */ }
  else { renderer.setSize(innerWidth, innerHeight); setResolution(false); resizeCamera(); }
}

function updateRoomHint() {
  const hint = element<HTMLElement>('hint');
  hint.classList.toggle('pill', !!walk?.active);
  if (walk?.active) hint.innerHTML = '<span class="walk-key-hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move</span> · Drag to look · <span class="walk-key-hint"><kbd>C</kbd> / <kbd>Ctrl</kbd> crouch</span> · <span class="walk-key-hint"><kbd>Space</kbd> jump</span> · <span class="walk-key-hint"><kbd>Esc</kbd> exit</span>';
  else hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to orbit · Pinch to zoom · Tap an object for details' : 'Drag to orbit · Scroll to zoom · Click an object for details · Double-click to zoom';
}
function stopWalking() {
  if (!walk?.active) return;
  walk.stop(); document.body.dataset.walking = '0';
  walkButton.setAttribute('aria-pressed', 'false'); walkActions.hidden = true;
  controls.enabled = view === 'room' || view === 'wireframe';
  labels?.setEnabled(controls.enabled);
  if (orbitPose) {
    frameCamera(); moveCamera(orbitPose.position, orbitPose.target, false); setActiveCamera(orbitPose.preset);
    orbitPose = undefined;
  }
  canvas.setAttribute('aria-label', 'Interactive office. Drag to orbit, scroll to zoom, and select an object to inspect it. Home resets the view.');
  element<HTMLElement>('reset-view').querySelector('span')!.textContent = 'Reset view';
  element<HTMLElement>('reset-view').title = 'Reset view (Home)';
  updateRoomHint(); invalidate();
}
function startWalking() {
  if (!walk || !ready) return;
  if (walk.active) { stopWalking(); return; }
  if (view !== 'room') void setView('room');
  const pose = { position: camera.position.clone(), target: controls.target.clone(), preset: activeCamera };
  if (!walk.start()) { element<HTMLElement>('hint').textContent = 'There is no clear space to stand in this room.'; return; }
  orbitPose = pose; transition = undefined; controls.enabled = false; setActiveCamera(undefined);
  detail.hidden = true; closeSettings(); labels?.setEnabled(false);
  camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  document.body.dataset.walking = '1'; walkButton.setAttribute('aria-pressed', 'true'); walkActions.hidden = false;
  canvas.setAttribute('aria-label', 'Walk around the office. WASD to move, drag to look, C or Control to crouch, Space to jump, Escape to exit.');
  element<HTMLElement>('reset-view').querySelector('span')!.textContent = 'Exit Look';
  element<HTMLElement>('reset-view').title = 'Exit Look (Escape)';
  updateRoomHint(); invalidate();
}
walkButton.addEventListener('click', startWalking);
element<HTMLButtonElement>('walk-crouch').addEventListener('click', () => walk?.toggleCrouch());
element<HTMLButtonElement>('walk-jump').addEventListener('click', () => walk?.jump());
document.querySelectorAll<HTMLButtonElement>('[data-walk-key]').forEach(button => {
  button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); walk?.setKey(button.dataset.walkKey!, true); });
  const release = () => walk?.setKey(button.dataset.walkKey!, false);
  button.addEventListener('pointerup', release); button.addEventListener('pointercancel', release); button.addEventListener('lostpointercapture', release);
});

function bindSettings() {
  if (!environment) return;
  const sun = element<HTMLButtonElement>('sunlight'), azimuth = element<HTMLInputElement>('azimuth'), elevation = element<HTMLInputElement>('elevation');
  const backdrop = element<HTMLSelectElement>('backdrop');
  sun.setAttribute('aria-checked', String(environment.state.sunEnabled));
  azimuth.value = String(Math.round(environment.state.azimuth)); elevation.value = String(Math.round(environment.state.elevation)); backdrop.value = environment.state.backdrop;
  const refreshValues = () => { element<HTMLOutputElement>('azimuth-value').value = `${azimuth.value}°`; element<HTMLOutputElement>('elevation-value').value = `${elevation.value}°`; };
  refreshValues();
  sun.addEventListener('click', () => { const on = sun.getAttribute('aria-checked') !== 'true'; sun.setAttribute('aria-checked', String(on)); environment!.setSunEnabled(on); });
  const changeSun = () => { refreshValues(); environment!.setSunPosition(Number(azimuth.value), Number(elevation.value)); };
  azimuth.addEventListener('input', changeSun); elevation.addEventListener('input', changeSun);
  backdrop.addEventListener('change', () => environment!.setBackdrop(backdrop.value));
}

element<HTMLButtonElement>('item-light').addEventListener('click', () => {
  if (!selectedLight) return;
  selectedLight.setEnabled(!selectedLight.enabled);
  element<HTMLButtonElement>('item-light').setAttribute('aria-checked', String(selectedLight.enabled));
});

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => button.addEventListener('click', () => { void setView(button.dataset.view as View); }));
cameraNav.querySelectorAll<HTMLButtonElement>('[data-camera]').forEach(button => button.addEventListener('click', () => selectCamera(button.dataset.camera as CameraPreset)));
window.addEventListener('hashchange', () => { if (ready) void setView(hashView(), 'none'); });
document.querySelector<HTMLAnchorElement>('.brand')!.addEventListener('click', event => { if (!ready || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); void setView('room'); home(); });
labelsButton.addEventListener('click', () => { labelsOn = !labelsOn; labelsButton.setAttribute('aria-pressed', String(labelsOn)); labels?.setLabels(labelsOn); setKnollingLabels(labelsOn); });
settingsButton.addEventListener('click', () => { const open = settings.hidden; settings.hidden = !open; settingsButton.setAttribute('aria-expanded', String(open)); });
element<HTMLButtonElement>('settings-close').addEventListener('click', closeSettings);
colophonButton.addEventListener('click', () => {
  walk?.pause();
  closeSettings(); labels?.hide();
  colophon.showModal(); colophon.focus(); colophonButton.setAttribute('aria-expanded', 'true'); // the dialog, not its close button
});
element<HTMLButtonElement>('colophon-close').addEventListener('click', () => colophon.close());
colophon.addEventListener('close', () => {
  colophonButton.setAttribute('aria-expanded', 'false');
  colophonButton.focus({ preventScroll: true });
});
colophon.addEventListener('click', event => {
  if (event.target !== colophon) return;
  const bounds = colophon.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) colophon.close();
});
element<HTMLButtonElement>('item-close').addEventListener('click', () => { detail.hidden = true; });
element<HTMLButtonElement>('reset-view').addEventListener('click', () => { if (walk?.active) stopWalking(); else home(); });
document.addEventListener('pointerdown', event => { if (!settings.hidden && !settings.contains(event.target as Node) && !settingsButton.contains(event.target as Node)) closeSettings(); });
document.addEventListener('keydown', event => {
  if (colophon.open) return;
  if (event.key === 'Escape') {
    if (walk?.active) { stopWalking(); walkButton.focus(); }
    else if (!settings.hidden) { closeSettings(); settingsButton.focus(); }
    else if (!detail.hidden) detail.hidden = true;
    else if (view !== 'room') void setView('room');
  }
  if (event.code === 'Home' && !(event.target instanceof HTMLElement && event.target.matches('input,select,textarea'))) { event.preventDefault(); if (view !== 'room') void setView('room'); home(); }
});
window.addEventListener('resize', () => {
  positionKnollingControls();
  if (view === 'room' || view === 'wireframe') {
    renderer.setSize(innerWidth, innerHeight); pipeline.setSize(innerWidth, innerHeight);
    resizeCamera();
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) invalidate(); });

async function start() {
  const deferredControls = document.querySelectorAll<HTMLButtonElement>('[data-view], #walk-toggle, #settings-toggle, #labels-toggle');
  deferredControls.forEach(button => { button.disabled = true; });
  canvas.setAttribute('aria-busy', 'true');
  document.body.dataset.loading = '1';
  // Use the direct renderer while assemblies arrive; AO, bloom and room reflections follow later.
  pipeline.ao = false;
  setResolution(true);
  room = await office.build({ signal: buildController.signal, onProgress: async (partial, message) => {
    if (disposed) return;
    if (!ready) {
      room = partial;
      scene.add(room.group, room.lights);
      configureRoomRendering(renderer, scene, room);
      camera.position.fromArray(room.camera.orbit); controls.target.fromArray(room.camera.target); controls.update();
      ready = true; home(false);
      document.documentElement.dataset.loaded = 'true'; // lifts the web-app loading screen
      document.body.dataset.ready = '1'; document.body.dataset.view = view;
      loading.classList.add('progressive');
    }
    invalidate();
    await setLoadingMessage(message);
  } });
  await setLoadingMessage('Finishing the lighting…');
  if (disposed) return;
  // Freeze the last preview while all walls are restored for batching and reflection capture.
  ready = false;
  for (const wall of room.walls) wall.group.visible = true;
  for (const ceiling of room.ceiling) ceiling.visible = true;
  items = snapshotItems(room); collectInventory(room);
  walk = createWalkControls(canvas, camera, createWalkWorld(room), invalidate);
  showLayout(layoutHost, items, focusItem);
  clock = bindBrowserClock(room.group, () => { if (view === 'knolling') invalidateKnolling(); else if (view === 'room') invalidate(); });
  itemLights = createItemLights(room, invalidate);
  // The window controller needs the authored meshes before they are batched.
  environment = createOfficeEnvironment(room, scene, renderer, () => { invalidate(); if (view === 'gear') gearGallery?.refresh(); });
  const previewGeometry = new Set<THREE.BufferGeometry>();
  room.group.traverse(object => { if (object instanceof THREE.Mesh) previewGeometry.add(object.geometry); });
  room.optimize?.({ static: true });
  room.group.traverse(object => { if (object instanceof THREE.Mesh) previewGeometry.delete(object.geometry); });
  // The snapshots retain CPU geometry for labels and other views; release obsolete preview GPU buffers.
  previewGeometry.forEach(geometry => geometry.dispose());
  wireScene = new THREE.Scene(); wireScene.background = new THREE.Color('#121314'); wireScene.overrideMaterial = wireMaterial;
  const copyForWire = (source: THREE.Object3D): THREE.Object3D => { const copy = source.clone(false); wireCopies.set(source, copy); for (const child of source.children) copy.add(copyForWire(child)); return copy; };
  wireScene.add(copyForWire(room.group));
  await precompileRoomRendering(renderer, scene, room, camera);
  if (disposed) return;
  applyRoomRendering(renderer, scene, room, pipeline);
  labels = createItemLabels(canvas, camera, items, element<HTMLElement>('hover-label'), item => focusItem(item), event => {
    if (view === 'wireframe') { const item = labels?.pick(event.clientX, event.clientY); if (item) focusItem(item); }
    else zoomIn();
  });
  gearGallery = mountGear(element<HTMLElement>('gear-grid'), items, (item, product) => createGearPreview(renderer, scene, item, product, items), focusItem);
  roomComplete = true; ready = true; pipeline.ao = true; setResolution(false);
  deferredControls.forEach(button => { button.disabled = false; });
  bindSettings(); updateCutaway();
  pipeline.render(); renderCount++;
  const initialView = hashView();
  // The room lives at the bare URL, so the home-screen web app starts at "/".
  if (location.hash && initialView === 'room') history.replaceState(null, '', location.pathname + location.search);
  await setView(initialView, 'none');
  if (disposed) return;
  document.body.dataset.ready = '1'; document.body.dataset.items = String(items.length); document.body.dataset.view = view;
  delete document.body.dataset.loading; canvas.setAttribute('aria-busy', 'false');
  updateRoomHint();
  loading.classList.add('done'); setTimeout(() => { loading.hidden = true; }, 400);
  if (import.meta.env.DEV) Object.assign(window, { __office: { room, items, camera, controls, renderer, scene, pipeline, environment, walk, startWalking, stopWalking, setView, focusItem, home, selectCamera, invalidate, pickItem: labels.pick, get renderCount() { return renderCount; } } });
  invalidate();
}
start().catch(error => {
  if (disposed) return;
  document.documentElement.dataset.loaded = 'true';
  console.error('My Office could not load', error);
  loading.hidden = false; loading.classList.remove('progressive', 'done');
  element<HTMLElement>('loading-message').textContent = 'The office could not be opened.';
  loading.querySelector('.loading-spinner')?.remove();
  const retry = document.createElement('button'); retry.className = 'pill'; retry.textContent = 'Try again'; retry.addEventListener('click', () => location.reload()); loading.append(retry);
});
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js');

import.meta.hot?.dispose(() => {
  disposed = true; buildController.abort(); navObserver.disconnect(); cancelAnimationFrame(frame); clearTimeout(settledTimer); stopOptionDrag(); controls.dispose(); labels?.dispose();
  walk?.dispose(); gearGallery?.dispose(); itemLights?.dispose(); clock?.dispose(); environment?.dispose(); stopKnolling(); pipeline.composer.dispose(); renderer.dispose(); wireMaterial.dispose();
});
