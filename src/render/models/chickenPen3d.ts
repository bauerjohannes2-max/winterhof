// ============================================================================
// Helden-3D-Modell: Hühnergehege (3×3) + echte animierte 3D-Hühner (Baustein 3D-2)
// - Exakte 2,86 × 2,86 Grundfläche (< 3×3) -> 0 % Überlappung bei nebeneinander stehenden Gehegen
// - Echte 3D-Tiefe: Hühner laufen frei auf 2 Beinen HINTER dem Vorderzaun & VOR dem Stall
// - Kein Nest unter dem Huhn! Lauf-, Pick- & Wipp-Animation + moderner Ei-Badge
// ============================================================================
import * as THREE from 'three';
import type { PenAnimal } from '../../core';
import { createAnimalSim, stepAnimalSim, type AnimalSimState } from '../scene/animalSim';
import type { WorldTextures } from '../world/textures';
import { createGableRoof, createRoofSnow, enableShadows, mergeStaticMeshes, type AnimatedModelHandle, type SharedMaterials } from './types';

export interface ChickenPenHandle extends AnimatedModelHandle {
  syncAnimals(animals: readonly PenAnimal[]): void;
  triggerCollectHop(): void;
  triggerFeedBurst(): void;
}

interface ChickenVisual {
  readonly id: string;
  readonly root: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly leftLeg: THREE.Mesh;
  readonly rightLeg: THREE.Mesh;
  readonly leftWing: THREE.Mesh;
  readonly rightWing: THREE.Mesh;
  readonly headGroup: THREE.Group;
  readonly badge: THREE.Sprite;
  readonly sim: AnimalSimState;
  state: PenAnimal['state'];
  currentYaw: number;
  extraHop: number;
  feedPeck: number;
}

function createChickenMesh(
  badgeTex: THREE.CanvasTexture
): Omit<ChickenVisual, 'id' | 'sim' | 'state' | 'currentYaw' | 'extraHop' | 'feedPeck'> {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const featherMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.84 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c4, roughness: 0.86 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59f1f, roughness: 0.72 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xd9342b, roughness: 0.76 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.4 });

  // Zwei echte kleine Beinchen (kein Nest!)
  const legGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.11, 5);
  legGeo.translate(0, -0.055, 0);
  const leftLeg = new THREE.Mesh(legGeo, beakMat);
  leftLeg.position.set(-0.042, 0.11, 0);
  const rightLeg = new THREE.Mesh(legGeo, beakMat);
  rightLeg.position.set(0.042, 0.11, 0);
  bodyPivot.add(leftLeg, rightLeg);

  // Runder knuffiger Hühnerkörper (vorwärts entlang +Z)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), featherMat);
  body.scale.set(0.95, 0.92, 1.24);
  body.position.set(0, 0.19, 0);
  bodyPivot.add(body);

  // Schwanzfedern hinten (-Z)
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 7), wingMat);
  tail.rotation.x = -0.78;
  tail.position.set(0, 0.25, -0.13);
  bodyPivot.add(tail);

  // Zwei bewegliche Flügel
  const wingGeo = new THREE.SphereGeometry(0.065, 8, 8);
  wingGeo.scale(0.45, 0.78, 1.25);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.095, 0.2, -0.01);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.095, 0.2, -0.01);
  bodyPivot.add(leftWing, rightWing);

  // Beweglicher Kopf & Hals vorn (+Z)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.26, 0.095);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), featherMat);
  head.position.set(0, 0.045, 0.02);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.05, 0.065), combMat);
  comb.position.set(0, 0.115, 0.02);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), combMat);
  wattle.position.set(0, 0.01, 0.075);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.04, 0.105);
  const eyeGeo = new THREE.SphereGeometry(0.012, 6, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.052, 0.06, 0.052);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.052, 0.06, 0.052);
  headGroup.add(head, comb, wattle, beak, eyeL, eyeR);
  bodyPivot.add(headGroup);

  enableShadows(root, true, true);

  // Modernes, dezentes Ei-Abhol-Icon (nur sichtbar bei ready)
  const badgeMat = new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false });
  const badge = new THREE.Sprite(badgeMat);
  badge.scale.set(0.36, 0.36, 1);
  badge.position.set(0, 0.62, 0);
  badge.renderOrder = 10;
  badge.visible = false;
  root.add(badge);

  return { root, bodyPivot, leftLeg, rightLeg, leftWing, rightWing, headGroup, badge };
}

export function createChickenPenModel(
  penId: string,
  mats: SharedMaterials,
  tex: WorldTextures
): ChickenPenHandle {
  const group = new THREE.Group();
  group.name = `model_pen_${penId}`;

  // Gehege exakt 2.84 × 2.84 (< 3×3, sauberer Rand zu Nachbargehegen)
  const W = 3;
  const H = 3;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.04, 2.74), mats.straw);
  floor.position.y = 0.02;
  group.add(floor);

  // Hühnerstall hinten links (lokal x in [-1.25, -0.25], z in [-1.25, -0.35])
  const coopGroup = new THREE.Group();
  coopGroup.position.set(-0.76, 0, -0.78);
  const coopBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.78), mats.wood);
  coopBody.position.y = 0.36;
  const coopRoof = createGableRoof(0.98, 1.06, 0.48, mats.roofRed);
  coopRoof.rotation.y = Math.PI / 2;
  coopRoof.position.y = 0.69;
  const coopSnow = createRoofSnow(0.98, 1.06, 0.48, mats.snow);
  coopSnow.rotation.y = Math.PI / 2;
  coopSnow.position.y = 0.69;
  const coopDoor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.05), mats.darkWood);
  coopDoor.position.set(0.08, 0.2, 0.4);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.34), mats.wood);
  ramp.rotation.x = 0.42;
  ramp.position.set(0.08, 0.1, 0.54);
  coopGroup.add(coopBody, coopRoof, coopSnow, coopDoor, ramp);
  group.add(coopGroup);

  // Kleiner Futtertrog + Stroh-Eiernest vorn rechts/hinten rechts
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.22), mats.darkWood);
  trough.position.set(0.65, 0.09, -0.78);
  const grainMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.9 });
  const grain = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.16), grainMat);
  grain.position.set(0.65, 0.15, -0.78);
  group.add(trough, grain);

  // Runder 3D-Holzzaun an allen 4 Seiten (Zaunhöhe 0.48 -> höher als Hühner, echte Verdeckung!)
  const half = 1.37;
  const postGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.5, 7);
  const capGeo = new THREE.SphereGeometry(0.052, 7, 6);
  const corners = [-half, -0.46, 0.46, half];

  const addFencePost = (x: number, z: number): void => {
    const post = new THREE.Mesh(postGeo, mats.wood);
    post.position.set(x, 0.25, z);
    const cap = new THREE.Mesh(capGeo, mats.snow);
    cap.scale.y = 0.55;
    cap.position.set(x, 0.51, z);
    group.add(post, cap);
  };

  for (const c of corners) {
    addFencePost(c, -half);
    addFencePost(c, half);
    if (c !== -half && c !== half) {
      addFencePost(-half, c);
      addFencePost(half, c);
    }
  }

  const railLen = half * 2;
  const railGeoX = new THREE.BoxGeometry(railLen, 0.055, 0.04);
  const railGeoZ = new THREE.BoxGeometry(0.04, 0.055, railLen);
  for (const ry of [0.19, 0.39]) {
    const north = new THREE.Mesh(railGeoX, mats.wood);
    north.position.set(0, ry, -half);
    const south = new THREE.Mesh(railGeoX, mats.wood);
    south.position.set(0, ry, half);
    const west = new THREE.Mesh(railGeoZ, mats.wood);
    west.position.set(-half, ry, 0);
    const east = new THREE.Mesh(railGeoZ, mats.wood);
    east.position.set(half, ry, 0);
    group.add(north, south, west, east);
  }

  enableShadows(group);
  mergeStaticMeshes(group);

  const visuals = new Map<string, ChickenVisual>();

  const syncAnimals = (animals: readonly PenAnimal[]): void => {
    const seen = new Set<string>();
    const placed: { u: number; v: number }[] = [];

    animals.forEach((a, idx) => {
      seen.add(a.id);
      let v = visuals.get(a.id);
      if (!v) {
        const sim = createAnimalSim(penId, a.id, idx, W, H, placed);
        const mesh = createChickenMesh(tex.eggBadge);
        const yaw = sim.facing > 0 ? Math.PI * 0.35 : -Math.PI * 0.45;
        mesh.root.rotation.y = yaw;
        group.add(mesh.root);
        v = {
          id: a.id,
          ...mesh,
          sim,
          state: a.state,
          currentYaw: yaw,
          extraHop: 0,
          feedPeck: 0
        };
        visuals.set(a.id, v);
      } else {
        v.state = a.state;
      }
      placed.push({ u: v.sim.u, v: v.sim.v });
      v.root.position.set(v.sim.u - W * 0.5, 0.04, v.sim.v - H * 0.5);
      v.badge.visible = v.state === 'ready';
    });

    for (const [id, v] of visuals) {
      if (seen.has(id)) continue;
      group.remove(v.root);
      visuals.delete(id);
    }
  };

  return {
    group,
    syncAnimals,
    triggerCollectHop() {
      for (const v of visuals.values()) v.extraHop = 1;
    },
    triggerFeedBurst() {
      for (const v of visuals.values()) v.feedPeck = 1;
    },
    update(dt: number, clock: number) {
      const list = [...visuals.values()];
      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        if (!v) continue;
        const prevU = v.sim.u;
        const prevV = v.sim.v;
        const peers = list.filter((_, j) => j !== i).map((p) => ({ u: p.sim.u, v: p.sim.v }));
        // Wenn hungrig: im UI bleibt Status 'hungry', aber leichtes Picken/Schauen macht den Hof lebendig
        const simState: PenAnimal['state'] = v.state === 'hungry' ? 'producing' : v.state;
        const step = stepAnimalSim(v.sim, simState, W, H, dt, peers, 'chicken');

        if (v.extraHop > 0) v.extraHop = Math.max(0, v.extraHop - dt * 2.4);
        if (v.feedPeck > 0) v.feedPeck = Math.max(0, v.feedPeck - dt * 1.4);
        const hopBonus = v.extraHop > 0 ? Math.sin(v.extraHop * Math.PI) * 0.28 : 0;

        v.root.position.set(v.sim.u - W * 0.5, 0.04 + step.hop * 0.09 + hopBonus, v.sim.v - H * 0.5);

        const moveDu = v.sim.targetU - prevU;
        const moveDv = v.sim.targetV - prevV;
        if (v.sim.mode === 'walk' && Math.hypot(moveDu, moveDv) > 0.05) {
          const targetYaw = Math.atan2(moveDu, moveDv);
          let diff = targetYaw - v.currentYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.currentYaw += diff * Math.min(1, dt * 8);
          v.root.rotation.y = v.currentYaw;
        }

        if (v.sim.mode === 'walk') {
          const swing = Math.sin(v.sim.phase * 1.4) * 0.48;
          v.leftLeg.rotation.x = swing;
          v.rightLeg.rotation.x = -swing;
          v.leftWing.rotation.z = 0.14 + Math.abs(swing) * 0.25;
          v.rightWing.rotation.z = -(0.14 + Math.abs(swing) * 0.25);
          v.bodyPivot.rotation.z = Math.sin(v.sim.phase * 1.4) * 0.07;
          v.headGroup.rotation.x = Math.sin(v.sim.phase * 2.8) * 0.12;
        } else {
          // Stehen & gelegentliches Picken
          v.leftLeg.rotation.x = 0;
          v.rightLeg.rotation.x = 0;
          v.leftWing.rotation.z = 0.04;
          v.rightWing.rotation.z = -0.04;
          v.bodyPivot.rotation.z = 0;
          const peckCycle = (clock * 1.3 + i * 1.9) % 3.2;
          const burstPeck = v.feedPeck > 0 ? Math.abs(Math.sin(v.feedPeck * Math.PI * 3)) * 0.85 : 0;
          const peck = Math.max(
            burstPeck,
            peckCycle < 0.7 ? Math.pow(Math.sin((peckCycle / 0.7) * Math.PI), 2) : 0
          );
          v.headGroup.rotation.x = peck * 0.68;
          v.bodyPivot.rotation.x = peck * 0.22;
        }

        if (v.state === 'ready') {
          v.badge.visible = true;
          v.badge.position.y = 0.62 + Math.sin(clock * 4.2 + i) * 0.04;
        } else {
          v.badge.visible = false;
        }
      }
    }
  };
}
