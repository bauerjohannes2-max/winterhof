// ============================================================================
// Gemeinsame Schnittstelle & Materialien für alle 3D-Modelle (Baustein 3D-2)
// Alle Materialien haben roughness >= 0.78 und metalness = 0 (kein Plastikglanz).
// ============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldTextures } from '../world/textures';

export interface AnimatedModelHandle {
  readonly group: THREE.Group;
  update?(dt: number, clock: number): void;
  setWorking?(working: boolean): void;
  triggerPop?(): void;
  dispose?(): void;
}

export interface SharedMaterials {
  readonly wood: THREE.MeshStandardMaterial;
  readonly darkWood: THREE.MeshStandardMaterial;
  readonly stone: THREE.MeshStandardMaterial;
  readonly roofRed: THREE.MeshStandardMaterial;
  readonly plaster: THREE.MeshStandardMaterial;
  readonly soil: THREE.MeshStandardMaterial;
  readonly straw: THREE.MeshStandardMaterial;
  readonly snow: THREE.MeshStandardMaterial;
  readonly windowGlow: THREE.MeshStandardMaterial;
  readonly gold: THREE.MeshStandardMaterial;
  readonly trimRed: THREE.MeshStandardMaterial;
  readonly foliage: THREE.MeshStandardMaterial;
  readonly foliageDark: THREE.MeshStandardMaterial;
  readonly iron: THREE.MeshStandardMaterial;
  readonly paper: THREE.MeshStandardMaterial;
  readonly smoke: THREE.MeshLambertMaterial;
  dispose(): void;
}

export function createSharedMaterials(tex: WorldTextures): SharedMaterials {
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.85, metalness: 0 });
  const darkWood = new THREE.MeshStandardMaterial({ map: tex.darkWood, roughness: 0.88, metalness: 0 });
  const stone = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.92, metalness: 0 });
  const roofRed = new THREE.MeshStandardMaterial({ map: tex.roofRed, roughness: 0.84, metalness: 0 });
  const plaster = new THREE.MeshStandardMaterial({ map: tex.plaster, roughness: 0.9, metalness: 0 });
  const soil = new THREE.MeshStandardMaterial({ map: tex.soil, roughness: 0.96, metalness: 0 });
  const straw = new THREE.MeshStandardMaterial({ map: tex.straw, roughness: 0.94, metalness: 0 });
  const snow = new THREE.MeshStandardMaterial({ map: tex.snow, color: 0xf8fbff, roughness: 0.88, metalness: 0 });
  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffb848,
    emissiveIntensity: 0.65,
    roughness: 0.45
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xf4c542,
    emissive: 0x5c3a00,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.15
  });
  const trimRed = new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.82, metalness: 0 });
  const foliage = new THREE.MeshStandardMaterial({ color: 0x2a6e34, roughness: 0.88, metalness: 0 });
  const foliageDark = new THREE.MeshStandardMaterial({ color: 0x1e5427, roughness: 0.9, metalness: 0 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.78, metalness: 0.15 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xfdf2d4, roughness: 0.88, metalness: 0 });
  const smoke = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0xe8f2fc,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.62,
    depthWrite: false
  });

  const all = [
    wood, darkWood, stone, roofRed, plaster, soil, straw, snow,
    windowGlow, gold, trimRed, foliage, foliageDark, iron, paper, smoke
  ];
  return {
    wood, darkWood, stone, roofRed, plaster, soil, straw, snow,
    windowGlow, gold, trimRed, foliage, foliageDark, iron, paper, smoke,
    dispose() {
      for (const m of all) m.dispose();
    }
  };
}

/** Aktiviert Schattenwurf & -empfang für alle Meshes einer 3D-Gruppe. */
export function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Verschmilzt statische Meshes innerhalb eines Containers nach Material zu jeweils 1 Draw Call.
 * Erhält Position/Rotation/Skalierung exakt.
 */
export function mergeStaticMeshes(root: THREE.Group, castShadow = true, receiveShadow = true): void {
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, THREE.Mesh[]>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !Array.isArray(obj.material)) {
      const list = buckets.get(obj.material) ?? [];
      list.push(obj);
      buckets.set(obj.material, list);
    }
  });

  for (const [mat, meshes] of buckets) {
    if (meshes.length <= 1) continue;
    const geoms: THREE.BufferGeometry[] = [];
    for (const m of meshes) {
      const rel = invRoot.clone().multiply(m.matrixWorld);
      const raw = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      raw.applyMatrix4(rel);
      // Nur einheitliche Standard-Attribute behalten (position, normal, uv)
      for (const attr of Object.keys(raw.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
          raw.deleteAttribute(attr);
        }
      }
      geoms.push(raw);
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    const merged = mergeGeometries(geoms, false);
    for (const g of geoms) g.dispose();
    if (merged) {
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      root.add(mesh);
    }
  }
}

/** Erstellt ein einfaches Satteldach als 3D-Prisma entlang Z. */
export function createGableRoof(
  width: number,
  depth: number,
  height: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(width * 0.5, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  return new THREE.Mesh(geo, mat);
}

/** Erstellt eine bündig auf dem Satteldach aufliegende Schneehaube (kein schwebender Tisch). */
export function createRoofSnow(
  width: number,
  depth: number,
  height: number,
  mat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const halfW = width * 0.5;
  const slopeLen = Math.hypot(halfW, height);
  const angle = Math.atan2(height, halfW);
  const coverFrac = 0.74;
  const coverLen = slopeLen * coverFrac;
  const thickness = 0.055;
  const slabDepth = depth + 0.04;

  const slabGeo = new THREE.BoxGeometry(coverLen, thickness, slabDepth);
  const offsetAlong = coverLen * 0.5;
  const midX = (offsetAlong / slopeLen) * halfW;
  const midY = height - (offsetAlong / slopeLen) * height;
  const nx = Math.sin(angle) * thickness * 0.45;
  const ny = Math.cos(angle) * thickness * 0.45;

  const right = new THREE.Mesh(slabGeo, mat);
  right.position.set(midX + nx, midY + ny, 0);
  right.rotation.z = -angle;

  const left = new THREE.Mesh(slabGeo, mat);
  left.position.set(-(midX + nx), midY + ny, 0);
  left.rotation.z = angle;

  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness * 0.9, thickness * 0.9, slabDepth, 8),
    mat
  );
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, height + thickness * 0.35, 0);

  group.add(right, left, ridge);
  return group;
}
