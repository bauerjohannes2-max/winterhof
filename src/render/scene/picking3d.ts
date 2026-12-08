// ============================================================================
// 3D-Raycasting, Bodenprojektion & Bildschirm-Umrechnung (Baustein 3D-3)
// ============================================================================
import * as THREE from 'three';

const RAYCASTER = new THREE.Raycaster();
const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const TMP_NDC = new THREE.Vector2();
const TMP_VEC = new THREE.Vector3();

/** Findet die objectId des getroffenen 3D-Objekts unter einer NDC-Position (oder null). */
export function pickObjectAtNdc(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  objectsGroup: THREE.Object3D
): string | null {
  TMP_NDC.set(ndcX, ndcY);
  RAYCASTER.setFromCamera(TMP_NDC, camera);
  const hits = RAYCASTER.intersectObjects(objectsGroup.children, true);
  for (const hit of hits) {
    let cur: THREE.Object3D | null = hit.object;
    while (cur && cur !== objectsGroup) {
      const id = cur.userData['objectId'];
      if (typeof id === 'string') return id;
      cur = cur.parent;
    }
  }
  return null;
}

/** Schneidet den Strahl unter (ndcX, ndcY) exakt mit der Bodenebene Y = 0. */
export function raycastGroundAtNdc(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera
): { x: number; z: number } | null {
  TMP_NDC.set(ndcX, ndcY);
  RAYCASTER.setFromCamera(TMP_NDC, camera);
  const hit = RAYCASTER.ray.intersectPlane(GROUND_PLANE, TMP_VEC);
  return hit ? { x: hit.x, z: hit.z } : null;
}

/** Projiziert einen 3D-Weltpunkt exakt in CSS-Bildschirmkoordinaten (Pixel). */
export function projectWorldToScreen(
  x: number,
  y: number,
  z: number,
  camera: THREE.Camera,
  viewportW: number,
  viewportH: number
): { x: number; y: number } {
  TMP_VEC.set(x, y, z).project(camera);
  return {
    x: (TMP_VEC.x * 0.5 + 0.5) * viewportW,
    y: (-TMP_VEC.y * 0.5 + 0.5) * viewportH
  };
}
