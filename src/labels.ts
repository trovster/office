import * as THREE from 'three';
import type { BuiltRoom } from './runtime/types';
import { groupSources } from './catalog';

export interface RoomItem {
  name: string;
  sourceName: string;
  labelVisible: boolean;
  sources?: THREE.Object3D[];
  category: string;
  source: THREE.Object3D;
  snapshot: THREE.Object3D;
  bounds: THREE.Box3;
  center: THREE.Vector3;
  size: THREE.Vector3;
  wall?: THREE.Object3D;
}

/** Retain the real item geometry before batching removes its scene boundaries. */
export function snapshotItems(room: BuiltRoom): RoomItem[] {
  room.group.updateMatrixWorld(true);
  const candidates: THREE.Object3D[] = [];
  room.group.traverse(object => {
    if (object.name && ['static', 'dynamic'].includes(object.userData.physics?.type)) candidates.push(object);
  });
  const named = new Set(candidates);
  const walls = new Set(room.walls.map(wall => wall.group));
  return groupSources(candidates).flatMap(group => {
    const copy = (node: THREE.Object3D): THREE.Object3D => {
      const clone = node.clone(false);
      for (const child of node.children) if (!named.has(child)) clone.add(copy(child));
      return clone;
    };
    const snapshot = new THREE.Group();
    for (const source of group.sources) {
      const object = copy(source);
      source.matrixWorld.decompose(object.position, object.quaternion, object.scale);
      object.visible = true;
      snapshot.add(object);
    }
    snapshot.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(snapshot, true);
    if (bounds.isEmpty()) return [];
    const source = group.sources[0];
    let wall: THREE.Object3D | undefined;
    for (let parent = source.parent; parent; parent = parent.parent) if (walls.has(parent)) wall = parent;
    return [{ name: group.name, sourceName: source.name, labelVisible: group.labelVisible, sources: group.sources,
      category: source.userData.knolling?.category ?? 'In the room', source, snapshot, bounds,
      center: bounds.getCenter(new THREE.Vector3()), size: bounds.getSize(new THREE.Vector3()), wall }];
  });
}

export function createItemLabels(canvas: HTMLCanvasElement, camera: THREE.Camera, items: RoomItem[], tooltip: HTMLElement, onSelect?: (item: RoomItem) => void) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const point = new THREE.Vector3();
  let enabled = true;
  let labels = true;
  let pointerDown: { x: number; y: number } | undefined;
  let lastEvent: { x: number; y: number } | undefined;
  let hoverTimer = 0;
  let hovered: RoomItem | undefined;

  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    // Most of the room is discarded by these inexpensive bounds tests. Only
    // candidate item geometry is raycast, so labels follow the actual meshes.
    const candidates = items.flatMap(item => {
      if (item.wall && !item.wall.visible || !item.source.visible) return [];
      const intersection = raycaster.ray.intersectBox(item.bounds, point);
      return intersection ? [{ item, distance: item.bounds.containsPoint(raycaster.ray.origin) ? 0 : raycaster.ray.origin.distanceTo(intersection) }] : [];
    }).sort((a, b) => a.distance - b.distance);
    let selected: RoomItem | undefined;
    let distance = Infinity;
    for (const candidate of candidates) {
      if (candidate.distance > distance) break;
      const hit = raycaster.intersectObject(candidate.item.snapshot, true)[0];
      if (hit && hit.distance < distance) { selected = candidate.item; distance = hit.distance; }
    }
    return selected?.labelVisible === false ? undefined : selected;
  }

  function hide() {
    hovered = undefined;
    tooltip.hidden = true;
    canvas.classList.remove('over-item');
  }
  function hover() {
    hoverTimer = 0;
    if (!enabled || !labels || pointerDown || !lastEvent) return hide();
    hovered = pick(lastEvent.x, lastEvent.y);
    canvas.classList.toggle('over-item', !!hovered);
    if (!hovered) { tooltip.hidden = true; return; }
    show(hovered, lastEvent.x, lastEvent.y);
  }
  function show(item: RoomItem, x: number, y: number) {
    if (!enabled || !labels || !item.labelVisible) return hide();
    tooltip.textContent = item.name;
    tooltip.hidden = false;
    const width = tooltip.offsetWidth;
    tooltip.style.left = `${Math.max(12, Math.min(innerWidth - width - 12, x + 16))}px`;
    tooltip.style.top = `${Math.max(80, Math.min(innerHeight - 60, y + 18))}px`;
  }
  function move(event: PointerEvent) {
    lastEvent = { x: event.clientX, y: event.clientY };
    if (pointerDown || event.pointerType === 'touch') return hide();
    if (!hoverTimer) hoverTimer = window.setTimeout(hover, 65);
  }
  function down(event: PointerEvent) {
    if (event.button !== 0) return;
    pointerDown = { x: event.clientX, y: event.clientY };
    hide();
  }
  function up(event: PointerEvent) {
    const start = pointerDown;
    pointerDown = undefined;
    if (!enabled || !start || Math.hypot(start.x - event.clientX, start.y - event.clientY) > 5) return;
    const selected = pick(event.clientX, event.clientY);
    if (selected) { if (onSelect) onSelect(selected); else show(selected, event.clientX, event.clientY); }
  }
  function leave(event: PointerEvent) {
    lastEvent = undefined;
    // A touch pointer leaves as soon as the finger lifts. Keep its tap label
    // visible until the next interaction, rather than immediately dismissing it.
    if (event.pointerType !== 'touch') hide();
  }
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointerleave', leave);
  const cancel = () => { pointerDown = undefined; hide(); };
  canvas.addEventListener('pointercancel', cancel);
  return {
    pick,
    setEnabled(value: boolean) { enabled = value; if (!enabled) hide(); },
    setLabels(value: boolean) { labels = value; if (!labels) hide(); },
    hide,
    dispose() {
      clearTimeout(hoverTimer);
      canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointercancel', cancel);
      hide();
    },
  };
}
