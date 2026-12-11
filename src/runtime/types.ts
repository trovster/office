import * as THREE from 'three';
import type { WallDef } from './walls';

export type V3 = [number, number, number];

/** Optional presentation metadata on an object's userData.knolling. */
export interface KnollingOptions {
  rotation?: V3;
  category?: string;
  /** A flexible cable's laid-out path in mesh-local metres. The room keeps its original route. */
  cable?: { points: V3[]; radius: number; floorY?: number };
}

/** The office scene and its renderer settings. */
export interface BuiltRoom {
  group: THREE.Group;
  lights: THREE.Group;
  /** walls with everything mounted on them, for the dollhouse cutaway */
  walls: { def: WallDef; group: THREE.Object3D }[];
  /** hidden when the camera is above this height */
  ceiling: THREE.Object3D[];
  wallTop: number;
  /** tone-mapping exposure for this room (default 1.1) */
  exposure?: number;
  /** optional glow on emissive surfaces */
  bloom?: { strength: number; radius: number; threshold: number };
  /** renderer settings (defaults: AgX tone mapping, PCF shadows, the pipeline's default AO, 256 px env capture) */
  render?: {
    toneMapping?: THREE.ToneMapping;
    shadowType?: THREE.ShadowMapType;
    ao?: AOSettings;
    /** cube size of the room's own environment capture */
    envSize?: number;
    /** re-capture the environment this many times (each adds a bounce of indirect light) */
    envBounces?: number;
    /** leave saturated (RGB/colored) lights out of the environment capture */
    envNeutral?: boolean;
  };
  camera: { orbit: V3; target: V3 };
  /** where to capture the room's own environment map from, and an optional mirror */
  environment: { center: V3; intensity: number; mirror?: THREE.MeshStandardMaterial; mirrorAt?: V3; probes?: { material: THREE.MeshStandardMaterial; at: V3; excludeMaterials?: THREE.Material[]; intensity?: number }[] };
  /**
   * Viewer-only draw-call reduction (merge static meshes by material). Called once before the
   * final render, after progressive construction. `{ static: true }` also merges the dynamic
   * bodies; without it they stay separate objects.
   */
  optimize?(opts?: { static?: boolean }): { meshesBefore: number; meshesAfter: number; batches: number } | void;
}

/** GTAO tuning (see GTAOPass.updateGtaoMaterial); intensity = blend strength */
export interface AOSettings {
  radius?: number;
  distanceExponent?: number;
  thickness?: number;
  scale?: number;
  samples?: number;
  intensity?: number;
  /** compute AO at half resolution (cheaper, slightly softer edges) */
  halfRes?: boolean;
}

export interface RoomModule {
  id: string;
  label: string;
  build(options?: RoomBuildOptions): Promise<BuiltRoom>;
}

export interface RoomBuildOptions {
  /** Awaited between assemblies so the viewer can display the partially built room. */
  onProgress?(room: BuiltRoom, message: string): void | Promise<void>;
  signal?: AbortSignal;
}
