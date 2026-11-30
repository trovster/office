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

export function createItemLabels(canvas: HTMLCanvasElement, camera: THREE.Camera, items: RoomItem[], tooltip: HTMLElement, onSelect?: (item: RoomItem) => void, onDoubleClick?: (event: MouseEvent) => void) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const point = new THREE.Vector3();
  let enabled = true;
  let labels = true;
  let pointerDown: { id: number; x: number; y: number } | undefined;
  let dragged = false;
  let lastEvent: { x: number; y: number } | undefined;
  let hoverTimer = 0;
  let selectTimer = 0;
  let hovered: RoomItem | undefined;

  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    camera.updateMatrixWorld(true);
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
    if (pointerDown && Math.hypot(pointerDown.x - event.clientX, pointerDown.y - event.clientY) > 5) dragged = true;
    if (pointerDown || event.pointerType === 'touch') return hide();
    if (!hoverTimer) hoverTimer = window.setTimeout(hover, 65);
  }
  function down(event: PointerEvent) {
    if (event.button !== 0) return;
    clearTimeout(selectTimer);
    // A second finger is a camera gesture, never an item selection.
    if (pointerDown) { dragged = true; return; }
    pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY }; dragged = false;
    hide();
  }
  function trackDrag(event: PointerEvent) {
    if (pointerDown && Math.hypot(pointerDown.x - event.clientX, pointerDown.y - event.clientY) > 5) dragged = true;
  }
  function up(event: PointerEvent) {
    if (pointerDown?.id !== event.pointerId) return;
    if (Math.hypot(pointerDown.x - event.clientX, pointerDown.y - event.clientY) > 5) dragged = true;
    pointerDown = undefined;
  }
  function select(event: MouseEvent) {
    // Native clicks are dispatched after the orbit control releases pointer
    // capture. This also supports a direct double-click and touch-generated click.
    if (!enabled || dragged || event.button !== 0) return;
    clearTimeout(selectTimer);
    if (event.type === 'dblclick' && onDoubleClick) { onDoubleClick(event); return; }
    if (onDoubleClick && event.detail > 1) return;
    const selected = pick(event.clientX, event.clientY);
    if (!selected) return;
    const inspect = () => { if (enabled) { if (onSelect) onSelect(selected); else show(selected, event.clientX, event.clientY); } };
    // Wait briefly for a possible second click, so a small zoom never starts
    // an unrelated item-focus camera animation first. Touch stays immediate.
    if (onDoubleClick && (event as PointerEvent).pointerType !== 'touch') selectTimer = window.setTimeout(inspect, 350);
    else inspect();
  }
  function leave(event: PointerEvent) {
    lastEvent = undefined;
    // A touch pointer leaves as soon as the finger lifts. Keep its tap label
    // visible until the next interaction, rather than immediately dismissing it.
    if (event.pointerType !== 'touch') hide();
  }
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', down);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointermove', trackDrag);
  canvas.addEventListener('click', select);
  canvas.addEventListener('dblclick', select);
  canvas.addEventListener('pointerleave', leave);
  const cancel = () => { pointerDown = undefined; dragged = true; hide(); };
  canvas.addEventListener('pointercancel', cancel);
  return {
    pick,
    setEnabled(value: boolean) { enabled = value; if (!enabled) { clearTimeout(selectTimer); hide(); } },
    setLabels(value: boolean) { labels = value; if (!labels) hide(); },
    hide() { clearTimeout(selectTimer); hide(); },
    dispose() {
      clearTimeout(hoverTimer); clearTimeout(selectTimer);
      canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up); document.removeEventListener('pointermove', trackDrag);
      canvas.removeEventListener('click', select); canvas.removeEventListener('dblclick', select);
      canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointercancel', cancel);
      hide();
    },
  };
}
