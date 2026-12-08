// ============================================================================
// Sonnen- & Himmelslicht für warmen Hay-Day-Look (Baustein 3D-1)
// Schatten folgen dem Kamera-Ziel mit Texel-Snapping (kein Schimmern beim Panning).
// ============================================================================
import * as THREE from 'three';

export interface WorldLighting {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly rim: THREE.DirectionalLight;
  updateShadowTarget(tx: number, tz: number): void;
}

const SUN_OFFSET = new THREE.Vector3(-22, 34, 18);
const SHADOW_FRUSTUM = 22;
const SHADOW_MAP_SIZE = 2048;

export function createLighting(scene: THREE.Scene): WorldLighting {
  scene.background = new THREE.Color(0xcde7f8);
  scene.fog = new THREE.Fog(0xdaf0fc, 64, 128);

  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x76944b, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 1.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sun.shadow.camera.left = -SHADOW_FRUSTUM;
  sun.shadow.camera.right = SHADOW_FRUSTUM;
  sun.shadow.camera.top = SHADOW_FRUSTUM;
  sun.shadow.camera.bottom = -SHADOW_FRUSTUM;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 96;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.032;
  sun.shadow.radius = 2.5;
  scene.add(sun);
  scene.add(sun.target);

  const rim = new THREE.DirectionalLight(0xb2d8ff, 0.38);
  rim.position.set(18, 14, -22);
  scene.add(rim);

  const texelWorld = (SHADOW_FRUSTUM * 2) / SHADOW_MAP_SIZE;

  const updateShadowTarget = (tx: number, tz: number): void => {
    const sx = Math.round(tx / texelWorld) * texelWorld;
    const sz = Math.round(tz / texelWorld) * texelWorld;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + SUN_OFFSET.x, SUN_OFFSET.y, sz + SUN_OFFSET.z);
    sun.target.updateMatrixWorld();
  };

  updateShadowTarget(6, 6);

  return { sun, hemi, rim, updateShadowTarget };
}
