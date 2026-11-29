import * as THREE from 'three';
import type { BuiltRoom } from './runtime/types';

export interface ItemLight {
  name: string;
  enabled: boolean;
  setEnabled(enabled: boolean): void;
}

/** Bind the authored materials before batching; snapshots retain these materials. */
export function createItemLights(room: BuiltRoom, invalidate: () => void) {
  const switches = new Map<string, ItemLight>();
  const lights: THREE.Light[] = [];
  const materials = (object: THREE.Object3D) => {
    const result = new Set<THREE.MeshStandardMaterial>();
    object.traverse(node => {
      if (node instanceof THREE.Mesh) for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material instanceof THREE.MeshStandardMaterial) result.add(material);
      }
    });
    return [...result];
  };
  const bind = (source: THREE.Object3D, name: string, light: THREE.Light, update: (enabled: boolean) => void) => {
    light.name = `${name} illumination`; light.intensity = 0;
    room.lights.add(light); lights.push(light);
    const control: ItemLight = { name, enabled: false, setEnabled(enabled) {
      control.enabled = enabled; update(enabled); invalidate();
    } };
    switches.set(source.name, control);
  };
  room.group.updateMatrixWorld(true);
  const panels = room.group.getObjectByName('Nanoleaf triangular light panels');
  if (panels) {
    const faces = materials(panels).filter(material => material.emissiveIntensity > 0);
    const area = new THREE.RectAreaLight('#fff1d9', 0, .21, 2.12);
    area.position.copy(panels.localToWorld(new THREE.Vector3(0, 1.115, .015)));
    area.lookAt(panels.localToWorld(new THREE.Vector3(0, 1.115, 1)));
    bind(panels, 'Nanoleaf Light Panels', area, on => {
      for (const material of faces) { material.emissive.set(on ? '#fff1d9' : '#ffffff'); material.emissiveIntensity = on ? 5 : .025; }
      area.intensity = on ? 3 : 0;
    });
  }
  const lamp = room.group.getObjectByName('Mathmos Telstar rocket lava lamp');
  if (lamp) {
    const wax = materials(lamp).filter(material => material.name === 'laceby-telstar-wax');
    const liquid = materials(lamp).filter(material => material.name === 'laceby-telstar-liquid');
    const glow = new THREE.PointLight('#a675d2', 0, .7, 2);
    glow.position.copy(lamp.localToWorld(new THREE.Vector3(0, .27, 0)));
    bind(lamp, 'Mathmos Telstar', glow, on => {
      wax.forEach(material => { material.emissive.set('#a52bbc'); material.emissiveIntensity = on ? 1.7 : 0; });
      liquid.forEach(material => { material.emissive.set('#76c7b5'); material.emissiveIntensity = on ? .65 : 0; });
      glow.intensity = on ? .055 : 0;
    });
  }
  return { get: (sourceName: string) => switches.get(sourceName), dispose() { lights.forEach(light => room.lights.remove(light)); } };
}
