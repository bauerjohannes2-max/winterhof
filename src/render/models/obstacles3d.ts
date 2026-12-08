// ============================================================================
// Instanziierte & maßstabsgetreue 3D-Hindernisse (Baustein 3D-2)
// Alle ~170 Karten-Hindernisse laufen über wenige InstancedMeshes (~8 Draw Calls!).
// ============================================================================
import * as THREE from 'three';
import { CONTENT, footprintOf, type MapObject } from '../../core';
import { gridCenterToWorld } from '../world/coords';
import { enableShadows, type AnimatedModelHandle, type SharedMaterials } from './types';

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1000;
}

export class ObstacleInstancer3D {
  readonly group = new THREE.Group();
  private readonly rockMat = new THREE.MeshStandardMaterial({ color: 0x808993, roughness: 0.92, flatShading: true });
  private readonly iceMat = new THREE.MeshStandardMaterial({ color: 0x9cdaf7, roughness: 0.28, metalness: 0.05, flatShading: true });
  private signature = '';

  constructor(private readonly mats: SharedMaterials) {
    this.group.name = 'welt-hindernisse-instanzen';
  }

  sync(obstacles: readonly MapObject[]): void {
    const sig = obstacles.map((o) => `${o.id}:${o.type}:${o.gx},${o.gy}`).join('|');
    if (sig === this.signature) return;
    this.signature = sig;

    while (this.group.children.length > 0) {
      const ch = this.group.children[0];
      if (!ch) break;
      this.group.remove(ch);
      if (ch instanceof THREE.InstancedMesh) ch.geometry.dispose();
    }

    const pines: MapObject[] = [];
    const rocks: MapObject[] = [];
    const drifts: MapObject[] = [];
    const ices: MapObject[] = [];
    for (const o of obstacles) {
      const t = o.type.replace(/^obs_/, '');
      if (t === 'pine_small' || t === 'pine_large') pines.push(o);
      else if (t === 'rock_small' || t === 'rock_large') rocks.push(o);
      else if (t === 'drift_small' || t === 'drift_large') drifts.push(o);
      else if (t === 'ice_small' || t === 'ice_large') ices.push(o);
    }

    const dummy = new THREE.Object3D();

    if (pines.length > 0) {
      const n = pines.length;
      const trunkGeo = new THREE.CylinderGeometry(0.07, 0.1, 0.35, 6);
      trunkGeo.translate(0, 0.175, 0);
      const t1Geo = new THREE.ConeGeometry(0.42, 0.62, 8);
      t1Geo.translate(0, 0.56, 0);
      const t2Geo = new THREE.ConeGeometry(0.32, 0.52, 8);
      t2Geo.translate(0, 0.92, 0);
      const tipGeo = new THREE.ConeGeometry(0.22, 0.38, 8);
      tipGeo.translate(0, 1.15, 0);

      const trunks = new THREE.InstancedMesh(trunkGeo, this.mats.darkWood, n);
      const t1 = new THREE.InstancedMesh(t1Geo, this.mats.foliage, n);
      const t2 = new THREE.InstancedMesh(t2Geo, this.mats.foliageDark, n);
      const tips = new THREE.InstancedMesh(tipGeo, this.mats.snow, n);
      for (const im of [trunks, t1, t2, tips]) {
        im.castShadow = true;
        im.receiveShadow = true;
      }
      pines.forEach((o, i) => {
        const fp = footprintOf(o);
        const c = gridCenterToWorld(o.gx, o.gy, fp.w, fp.h);
        const hSeed = hashSeed(o.id);
        const isLarge = o.type.endsWith('pine_large');
        const sc = (isLarge ? 1.48 : 0.96) + (hSeed % 17) * 0.012;
        dummy.position.set(c.x, 0, c.z);
        dummy.rotation.set(0, (hSeed % 8) * 0.78, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        t1.setMatrixAt(i, dummy.matrix);
        t2.setMatrixAt(i, dummy.matrix);
        tips.setMatrixAt(i, dummy.matrix);
      });
      for (const im of [trunks, t1, t2, tips]) im.instanceMatrix.needsUpdate = true;
      this.group.add(trunks, t1, t2, tips);
    }

    if (rocks.length > 0) {
      const n = rocks.length;
      const bodyGeo = new THREE.DodecahedronGeometry(0.44, 0);
      bodyGeo.scale(1.1, 0.78, 0.95);
      bodyGeo.translate(0, 0.25, 0);
      const capGeo = new THREE.DodecahedronGeometry(0.34, 0);
      capGeo.scale(1.0, 0.35, 0.9);
      capGeo.translate(0, 0.44, 0);

      const bodies = new THREE.InstancedMesh(bodyGeo, this.rockMat, n);
      const caps = new THREE.InstancedMesh(capGeo, this.mats.snow, n);
      for (const im of [bodies, caps]) {
        im.castShadow = true;
        im.receiveShadow = true;
      }
      rocks.forEach((o, i) => {
        const fp = footprintOf(o);
        const c = gridCenterToWorld(o.gx, o.gy, fp.w, fp.h);
        const sc = o.type.endsWith('rock_large') ? 1.45 : 0.80;
        dummy.position.set(c.x, 0, c.z);
        dummy.rotation.set(0, (hashSeed(o.id) % 4) * (Math.PI / 2), 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        caps.setMatrixAt(i, dummy.matrix);
      });
      bodies.instanceMatrix.needsUpdate = true;
      caps.instanceMatrix.needsUpdate = true;
      this.group.add(bodies, caps);
    }

    if (drifts.length > 0) {
      const n = drifts.length;
      const driftGeo = new THREE.SphereGeometry(0.44, 10, 7);
      driftGeo.scale(1.12, 0.34, 0.92);
      driftGeo.translate(0, 0.06, 0);
      const mesh = new THREE.InstancedMesh(driftGeo, this.mats.snow, n);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      drifts.forEach((o, i) => {
        const fp = footprintOf(o);
        const c = gridCenterToWorld(o.gx, o.gy, fp.w, fp.h);
        const sc = o.type.endsWith('drift_large') ? 1.55 : 0.85;
        dummy.position.set(c.x, 0, c.z);
        dummy.rotation.set(0, (hashSeed(o.id) % 4) * (Math.PI / 2), 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }

    if (ices.length > 0) {
      const n = ices.length;
      const iceGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.14, 7);
      iceGeo.translate(0, 0.07, 0);
      const mesh = new THREE.InstancedMesh(iceGeo, this.iceMat, n);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      ices.forEach((o, i) => {
        const fp = footprintOf(o);
        const c = gridCenterToWorld(o.gx, o.gy, fp.w, fp.h);
        const sc = o.type.endsWith('ice_large') ? 1.55 : 0.85;
        dummy.position.set(c.x, 0, c.z);
        dummy.rotation.set(0, (hashSeed(o.id) % 4) * (Math.PI / 2), 0);
        dummy.scale.set(sc, 1, sc);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }
  }

  dispose(): void {
    this.rockMat.dispose();
    this.iceMat.dispose();
  }
}

export function createObstacle3DModel(
  type: string,
  _id: string,
  w: number,
  h: number,
  mats: SharedMaterials
): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = `model_${type}`;
  const sz = CONTENT.sizes[type];
  const boxW = Math.max(0.5, (sz?.w ?? w) * 0.78);
  const boxH = Math.max(0.5, (sz?.h ?? h) * 0.78);
  const body = new THREE.Mesh(new THREE.BoxGeometry(boxW, 0.7, boxH), mats.wood);
  body.position.y = 0.35;
  const top = new THREE.Mesh(new THREE.BoxGeometry(boxW + 0.06, 0.12, boxH + 0.06), mats.snow);
  top.position.y = 0.74;
  group.add(body, top);
  enableShadows(group);
  return { group };
}
