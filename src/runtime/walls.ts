import * as THREE from 'three';

const WALL_TOP = 2.385;

export type Opening =
  | { kind: 'rect'; u0: number; u1: number; v0: number; v1: number; casing?: boolean }
  | { kind: 'arch'; u0: number; u1: number; v0: number; spring: number };

export interface WallDef {
  name: string;
  origin: THREE.Vector3; // interior face, left end, floor
  u: THREE.Vector3; // along the wall, left → right when facing it from the room
  n: THREE.Vector3; // into the room
  length: number;
  thickness: number;
  openings: Opening[];
  /** picture-frame panel moldings [u0, v0, u1, v1] */
  panels: [number, number, number, number][];
  /** extra [u0, u1] ranges without baseboard (casing openings are added automatically) */
  baseboardGaps?: [number, number][];
  /** wall height (defaults to the office height) */
  height?: number;
  /** crown molding along the top (default true) */
  crown?: boolean;
  /** how far the slab runs past each end [start, end] (default 0.3 both; 0 at outside corners) */
  ext?: [number, number];
  /** paint + trim materials (default: the palette's wall/trim) */
  material?: THREE.Material;
  trimMaterial?: THREE.Material;
}

/** Matrix mapping wall-local (u, v, out) to world */
export function wallMatrix(w: WallDef) {
  return new THREE.Matrix4().makeBasis(w.u, new THREE.Vector3(0, 1, 0), w.n).setPosition(w.origin);
}

export function wallShape(w: WallDef, ext = 0.3) {
  // run past the corners so slabs overlap
  const [e0, e1] = w.ext ?? [ext, ext];
  const top = w.height ?? WALL_TOP;
  const shape = new THREE.Shape();
  // Openings that reach the floor are notches in the outline (holes can't touch the edge)
  const notches = w.openings.filter((o) => o.kind === 'rect' && o.v0 === 0).sort((a, b) => a.u0 - b.u0);
  shape.moveTo(-e0, 0);
  for (const o of notches) {
    if (o.kind !== 'rect') continue;
    shape.lineTo(o.u0, 0);
    shape.lineTo(o.u0, o.v1);
    shape.lineTo(o.u1, o.v1);
    shape.lineTo(o.u1, 0);
  }
  shape.lineTo(w.length + e1, 0);
  shape.lineTo(w.length + e1, top);
  shape.lineTo(-e0, top);
  shape.closePath();
  for (const o of w.openings) {
    if (notches.includes(o)) continue;
    const hole = new THREE.Path();
    if (o.kind === 'rect') {
      hole.moveTo(o.u0, o.v0);
      hole.lineTo(o.u0, o.v1);
      hole.lineTo(o.u1, o.v1);
      hole.lineTo(o.u1, o.v0);
      hole.closePath();
    } else {
      const r = (o.u1 - o.u0) / 2;
      hole.moveTo(o.u0, o.v0);
      hole.lineTo(o.u0, o.spring);
      hole.absarc(o.u0 + r, o.spring, r, Math.PI, 0, true);
      hole.lineTo(o.u1, o.v0);
      hole.closePath();
    }
    shape.holes.push(hole);
  }
  return shape;
}
