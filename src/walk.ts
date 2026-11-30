import * as THREE from 'three';
import type { BuiltRoom } from './runtime/types';

const RADIUS = .18;
const STANDING = 1.72;
const CROUCHING = .70;
const EPSILON = .0001;

/** Conservative mesh bounds, captured before batching or camera cutaways.
 * Separate desktop, legs and shelves keep the space underneath furniture usable.
 * A floor grid keeps detailed collectibles out of most movement queries.
 */
export class WalkWorld {
  private cells = new Map<string, Set<THREE.Box3>>();
  private cellSize = .4;
  constructor(readonly bounds: THREE.Box3, readonly ceiling: number, boxes: THREE.Box3[]) {
    for (const box of boxes) {
      if (box.isEmpty() || box.max.y <= 0 || box.min.y >= ceiling) continue;
      for (const key of this.keys(box.min.x, box.max.x, box.min.z, box.max.z)) {
        let cell = this.cells.get(key);
        if (!cell) this.cells.set(key, cell = new Set());
        cell.add(box);
      }
    }
  }
  private *keys(x0: number, x1: number, z0: number, z1: number) {
    for (let x = Math.floor(x0 / this.cellSize); x <= Math.floor(x1 / this.cellSize); x++)
      for (let z = Math.floor(z0 / this.cellSize); z <= Math.floor(z1 / this.cellSize); z++) yield `${x},${z}`;
  }
  private nearby(position: THREE.Vector3, delta = new THREE.Vector3()) {
    const boxes = new Set<THREE.Box3>();
    for (const key of this.keys(Math.min(position.x, position.x + delta.x) - RADIUS, Math.max(position.x, position.x + delta.x) + RADIUS,
      Math.min(position.z, position.z + delta.z) - RADIUS, Math.max(position.z, position.z + delta.z) + RADIUS)) {
      for (const box of this.cells.get(key) ?? []) boxes.add(box);
    }
    return boxes;
  }
  isFree(position: THREE.Vector3, height: number) {
    if (position.y < -EPSILON || position.y + height > this.ceiling + EPSILON ||
      position.x - RADIUS < this.bounds.min.x || position.x + RADIUS > this.bounds.max.x ||
      position.z - RADIUS < this.bounds.min.z || position.z + RADIUS > this.bounds.max.z) return false;
    for (const box of this.nearby(position)) {
      if (position.x + RADIUS > box.min.x + EPSILON && position.x - RADIUS < box.max.x - EPSILON &&
        position.z + RADIUS > box.min.z + EPSILON && position.z - RADIUS < box.max.z - EPSILON &&
        position.y + height > box.min.y + EPSILON && position.y < box.max.y - EPSILON) return false;
    }
    return true;
  }
  findSpawn(preferred: THREE.Vector3) {
    const candidates: THREE.Vector3[] = [];
    for (let x = this.bounds.min.x + RADIUS + .01; x < this.bounds.max.x - RADIUS; x += .08)
      for (let z = this.bounds.min.z + RADIUS + .01; z < this.bounds.max.z - RADIUS; z += .08) candidates.push(new THREE.Vector3(x, 0, z));
    candidates.sort((a, b) => a.distanceToSquared(preferred) - b.distanceToSquared(preferred));
    return candidates.find(point => this.isFree(point, STANDING));
  }
  /** Swept, axis-separated movement stops at thin surfaces and slides along them. */
  move(position: THREE.Vector3, delta: THREE.Vector3, height: number) {
    const boxes = this.nearby(position, delta);
    for (const axis of ['x', 'z', 'y'] as const) {
      const change = delta[axis];
      if (!change) continue;
      const low = axis === 'y' ? 0 : RADIUS;
      const high = axis === 'y' ? height : RADIUS;
      let next = THREE.MathUtils.clamp(position[axis] + change,
        axis === 'y' ? 0 : this.bounds.min[axis] + RADIUS,
        axis === 'y' ? this.ceiling - height : this.bounds.max[axis] - RADIUS);
      for (const box of boxes) {
        const overlaps = (['x', 'y', 'z'] as const).every(other => other === axis || (
          position[other] + (other === 'y' ? height : RADIUS) > box.min[other] + EPSILON &&
          position[other] - (other === 'y' ? 0 : RADIUS) < box.max[other] - EPSILON));
        if (!overlaps) continue;
        if (change > 0 && position[axis] + high <= box.min[axis] + EPSILON && next + high > box.min[axis]) next = Math.min(next, box.min[axis] - high);
        if (change < 0 && position[axis] - low >= box.max[axis] - EPSILON && next - low < box.max[axis]) next = Math.max(next, box.max[axis] + low);
      }
      position[axis] = next;
    }
  }
}

export function createWalkWorld(room: BuiltRoom) {
  room.group.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  for (const wall of room.walls) {
    bounds.expandByPoint(wall.def.origin);
    bounds.expandByPoint(wall.def.origin.clone().addScaledVector(wall.def.u, wall.def.length));
  }
  const boxes: THREE.Box3[] = [];
  const matrix = new THREE.Matrix4(), instance = new THREE.Matrix4();
  function visit(object: THREE.Object3D) {
    if (!object.visible || object.userData.physics?.type === 'none') return;
    if (object instanceof THREE.Mesh) {
      object.geometry.computeBoundingBox();
      const local = object.geometry.boundingBox;
      if (local) {
        if (object instanceof THREE.InstancedMesh) {
          for (let i = 0; i < object.count; i++) {
            object.getMatrixAt(i, instance); matrix.multiplyMatrices(object.matrixWorld, instance);
            boxes.push(local.clone().applyMatrix4(matrix));
          }
        } else boxes.push(local.clone().applyMatrix4(object.matrixWorld));
      }
    }
    object.children.forEach(visit);
  }
  visit(room.group);
  return new WalkWorld(bounds, room.wallTop, boxes);
}

export class Walker {
  readonly position = new THREE.Vector3(); // Feet, in metres.
  height = STANDING;
  velocityY = 0;
  grounded = true;
  constructor(readonly world: WalkWorld) {}
  spawn(preferred: THREE.Vector3) {
    const spawn = this.world.findSpawn(preferred);
    if (!spawn) return false;
    this.position.copy(spawn); this.height = STANDING; this.velocityY = 0; this.grounded = true;
    return true;
  }
  jump() { if (this.grounded) { this.velocityY = 4; this.grounded = false; } }
  update(seconds: number, forward: number, right: number, yaw: number, crouch: boolean) {
    if (seconds <= 0) return;
    // Small fixed-size steps keep diagonal and vertical corner contacts stable.
    const steps = Math.max(1, Math.ceil(Math.min(seconds, .1) / (1 / 120)));
    const dt = Math.min(seconds, .1) / steps;
    const movement = new THREE.Vector3(right, 0, -forward);
    if (movement.lengthSq() > 1) movement.normalize();
    movement.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    for (let i = 0; i < steps; i++) {
      // Lower and raise the body over 240 ms. Only begin standing when the
      // complete standing body has clearance, including while in mid-air.
      const targetHeight = crouch ? CROUCHING : this.world.isFree(this.position, STANDING) ? STANDING : this.height;
      const heightStep = (STANDING - CROUCHING) / .24 * dt;
      this.height += THREE.MathUtils.clamp(targetHeight - this.height, -heightStep, heightStep);
      if (Math.abs(this.height - targetHeight) < 1e-6) this.height = targetHeight;
      const speed = this.height < STANDING ? .65 : 1.35;
      this.velocityY -= 12 * dt;
      const delta = movement.clone().multiplyScalar(speed * dt); delta.y = this.velocityY * dt;
      const y = this.position.y;
      this.world.move(this.position, delta, this.height);
      const blocked = Math.abs(this.position.y - y - delta.y) > 1e-9;
      this.grounded = blocked && this.velocityY < 0;
      if (blocked) this.velocityY = 0;
    }
  }
}

/** Drag-to-look works without pointer-lock permissions, including on touchscreens. */
export function createWalkControls(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera, world: WalkWorld, invalidate: () => void) {
  const player = new Walker(world), keys = new Set<string>();
  let active = false, yaw = 0, pitch = 0, crouch = false;
  let drag: { id: number; x: number; y: number } | undefined;
  let previousTime: number | undefined;
  const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyC', 'ControlLeft', 'ControlRight', 'Space']);
  function resetInput() { keys.clear(); drag = undefined; previousTime = undefined; }
  function editable(target: EventTarget | null) { return target instanceof HTMLElement && (target.matches('input,textarea,select') || target.isContentEditable); }
  function keydown(event: KeyboardEvent) {
    if (!active || editable(event.target) || document.querySelector('dialog[open]') || event.metaKey || event.altKey || !movementKeys.has(event.code)) return;
    event.preventDefault(); keys.add(event.code);
    if (event.code === 'Space' && !event.repeat) player.jump();
    if (event.code === 'KeyC' && !event.repeat) crouch = !crouch;
    invalidate();
  }
  function keyup(event: KeyboardEvent) { keys.delete(event.code); }
  function down(event: PointerEvent) {
    if (!active || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId); canvas.focus({ preventScroll: true });
  }
  function move(event: PointerEvent) {
    if (!active || !drag || drag.id !== event.pointerId) return;
    yaw -= (event.clientX - drag.x) * .004;
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - drag.y) * .004, -Math.PI / 2 + .05, Math.PI / 2 - .05);
    drag.x = event.clientX; drag.y = event.clientY; invalidate();
  }
  function up(event: PointerEvent) { if (drag?.id === event.pointerId) { drag = undefined; if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId); } }
  function visibility() { if (document.hidden) resetInput(); }
  window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', resetInput);
  document.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  return {
    player,
    get active() { return active; },
    get crouched() { return player.height < STANDING; },
    start() {
      if (!player.spawn(new THREE.Vector3(-.35, 0, 1.05))) return false;
      active = true; yaw = 0; pitch = -.08; crouch = false; resetInput();
      canvas.focus({ preventScroll: true }); invalidate(); return true;
    },
    stop() { active = false; crouch = false; resetInput(); },
    pause: resetInput,
    jump() { player.jump(); invalidate(); },
    toggleCrouch() { crouch = !crouch; invalidate(); },
    setKey(code: string, pressed: boolean) { if (pressed) keys.add(code); else keys.delete(code); invalidate(); },
    update(time: number) {
      if (!active) return false;
      const dt = previousTime === undefined ? 0 : (time - previousTime) / 1000; previousTime = time;
      const before = camera.position.clone(), rotation = camera.quaternion.clone();
      player.update(dt, Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')),
        Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')), yaw,
        crouch || keys.has('ControlLeft') || keys.has('ControlRight'));
      camera.position.copy(player.position); camera.position.y += player.height - .10;
      camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(true);
      return before.distanceToSquared(camera.position) > 1e-10 || 1 - Math.abs(rotation.dot(camera.quaternion)) > 1e-10;
    },
    dispose() {
      active = false; resetInput();
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', resetInput);
      document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
    },
  };
}
