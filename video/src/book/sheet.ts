import * as THREE from "three";

// A sheet of paper hinged on the spine (the y axis). Unturned it lies on the right-hand
// side, facing up; turned it lies on the left. In between it bends: the outer edge leads,
// the part near the spine lags, and the top of the page runs slightly ahead of the bottom.
export const NX = 64;
export const NY = 32;

const LAG = 0.3; // how far the spine trails the outer edge, as a share of the turn
const BEND = 1.6; // where the bend sits: higher keeps the page flat longer near the spine
const TWIST = 0.2; // how far the top of the page runs ahead of the bottom

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export const makeSheetGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.BufferGeometry();
  const count = (NX + 1) * (NY + 1);
  const uv = new Float32Array(count * 2);
  const index: number[] = [];
  for (let j = 0; j <= NY; j++) {
    for (let i = 0; i <= NX; i++) {
      const n = j * (NX + 1) + i;
      uv[n * 2] = i / NX;
      uv[n * 2 + 1] = j / NY;
      if (i < NX && j < NY) index.push(n, n + 1, n + NX + 2, n, n + NX + 2, n + NX + 1);
    }
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
};

/** Shape the sheet for turn progress t (0 = flat on the right, 1 = flat on the left). */
export const bendSheet = (geometry: THREE.BufferGeometry, t: number, width: number, height: number, zFrom: number, zTo: number): void => {
  const position = geometry.getAttribute("position") as THREE.BufferAttribute;
  const array = position.array as Float32Array;
  const rest = zFrom + (zTo - zFrom) * t;
  const ds = width / NX;
  for (let j = 0; j <= NY; j++) {
    const v = j / NY;
    const tj = clamp01(t + TWIST * (v - 0.5) * Math.sin(Math.PI * t));
    const spine = Math.PI * ease(clamp01((tj - LAG) / (1 - LAG)));
    const edge = Math.PI * ease(clamp01(tj / (1 - LAG)));
    let x = 0;
    let z = rest;
    for (let i = 0; i <= NX; i++) {
      if (i > 0) {
        const angle = spine + (edge - spine) * ((i - 0.5) / NX) ** BEND;
        x += Math.cos(angle) * ds;
        z += Math.sin(angle) * ds;
      }
      const n = (j * (NX + 1) + i) * 3;
      array[n] = x;
      array[n + 1] = (v - 0.5) * height;
      array[n + 2] = z;
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
};
