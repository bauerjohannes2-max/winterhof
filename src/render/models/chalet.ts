// ============================================================================
// Helden-3D-Modell: Haupthaus Winter-Chalet (3×3 Kacheln, Baustein 3D-2)
// Gemütliches L-Chalet mit Steinsockel, Holzveranda, Sprossenfenstern, Kranz & Kaminrauch.
// ============================================================================
import * as THREE from 'three';
import { createGableRoof, createRoofSnow, enableShadows, mergeStaticMeshes, type AnimatedModelHandle, type SharedMaterials } from './types';

interface SmokePuff {
  readonly mesh: THREE.Mesh;
  phase: number;
}

export function createChaletModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_chalet';

  // Exakt innerhalb 2.72 × 2.72 (< 3×3 Kacheln, 0 % Überlappung)
  // 1. Naturstein-Sockel (bodenbündig y = 0..0.36)
  const plinthMain = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.36, 1.56), mats.stone);
  plinthMain.position.set(0.04, 0.18, -0.46);
  group.add(plinthMain);

  const plinthWing = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.36, 1.18), mats.stone);
  plinthWing.position.set(-0.56, 0.18, 0.62);
  group.add(plinthWing);

  // Veranda-Sockel vorn rechts vor dem Hauptbau
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 0.92), mats.wood);
  porchDeck.position.set(0.64, 0.11, 0.72);
  group.add(porchDeck);

  // 2 bodenbündige Holzstufen an der Veranda
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.22), mats.wood);
  step1.position.set(0.64, 0.045, 1.24);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.15, 0.18), mats.wood);
  step2.position.set(0.64, 0.075, 1.09);
  group.add(step1, step2);

  // 2. Erdgeschoss (Cremeputz) + Obergeschoss (Honigholz) + Fachwerkbalken
  const lowerMain = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.74, 1.44), mats.plaster);
  lowerMain.position.set(0.04, 0.73, -0.46);
  group.add(lowerMain);

  const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 1.08), mats.plaster);
  lowerWing.position.set(-0.56, 0.73, 0.62);
  group.add(lowerWing);

  const upperMain = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.56, 1.48), mats.wood);
  upperMain.position.set(0.04, 1.36, -0.46);
  group.add(upperMain);

  // Dunkle Fachwerkbalken an Ecken & Gurt
  const belt = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.07, 1.52), mats.darkWood);
  belt.position.set(0.04, 1.09, -0.46);
  group.add(belt);
  for (const bx of [-1.14, 0.04, 1.22]) {
    for (const bz of [-1.18, 0.26]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 0.08), mats.darkWood);
      beam.position.set(bx, 1.0, bz);
      group.add(beam);
    }
  }

  // 3. Steiles rotes Schindeldach + bündige Schneehaube
  const roofMain = createGableRoof(1.74, 2.66, 0.92, mats.roofRed);
  roofMain.rotation.y = Math.PI / 2;
  roofMain.position.set(0.04, 1.62, -0.46);
  group.add(roofMain);

  const snowMain = createRoofSnow(1.74, 2.66, 0.92, mats.snow);
  snowMain.rotation.y = Math.PI / 2;
  snowMain.position.set(0.04, 1.62, -0.46);
  group.add(snowMain);

  // Quergiebel auf dem L-Flügel
  const roofWing = createGableRoof(1.36, 1.38, 0.78, mats.roofRed);
  roofWing.position.set(-0.56, 1.1, 0.58);
  group.add(roofWing);

  const snowWing = createRoofSnow(1.36, 1.38, 0.78, mats.snow);
  snowWing.position.set(-0.56, 1.1, 0.58);
  group.add(snowWing);

  // Veranda-Vordach + Holzpfosten + Geländer
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.98), mats.roofRed);
  porchRoof.rotation.x = 0.2;
  porchRoof.position.set(0.64, 1.14, 0.72);
  const porchSnow = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 1.0), mats.snow);
  porchSnow.rotation.x = 0.2;
  porchSnow.position.set(0.64, 1.2, 0.72);
  group.add(porchRoof, porchSnow);

  for (const px of [0.14, 1.14]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), mats.darkWood);
    post.position.set(px, 0.66, 1.12);
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.06), mats.darkWood);
  rail.position.set(1.06, 0.56, 1.12);
  rail.scale.x = 0.4;
  group.add(rail);

  // 4. Tür, Kranz, warm glühende Fenster & Kaminholz
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.62, 0.06), mats.darkWood);
  door.position.set(0.64, 0.53, 0.28);
  group.add(door);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 14), mats.foliage);
  wreath.position.set(0.64, 0.65, 0.32);
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), mats.trimRed);
  bow.position.set(0.64, 0.54, 0.34);
  group.add(wreath, bow);

  // Sprossenfenster (glühend)
  const addWindow = (x: number, y: number, z: number, ry = 0): void => {
    const wGroup = new THREE.Group();
    wGroup.position.set(x, y, z);
    wGroup.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.06), mats.darkWood);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.07), mats.windowGlow);
    wGroup.add(frame, glass);
    group.add(wGroup);
  };
  addWindow(-0.56, 0.76, 1.18); // Flügel vorn
  addWindow(-0.18, 1.36, 0.3);  // OG rechts
  addWindow(-1.17, 0.76, 0.55, Math.PI / 2); // links
  addWindow(1.24, 0.76, -0.45, Math.PI / 2); // rechts

  // Kaminholzstapel an der Seitenwand
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.38, 7), mats.wood);
      log.rotation.z = Math.PI / 2;
      log.position.set(0.18, 0.39 + row * 0.09, 0.36 + i * 0.1);
      group.add(log);
    }
  }

  // 5. Steinkamin + animierter Kaminrauch
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.9, 0.34), mats.stone);
  chimney.position.set(-0.88, 1.48, -0.92);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), mats.snow);
  chimneyCap.position.set(-0.88, 2.45, -0.92);
  group.add(chimney, chimneyCap);

  enableShadows(group);
  mergeStaticMeshes(group);

  // Rauchkugeln (keine Schatten)
  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(-0.88, 2.52, -0.92);
  group.add(smokeGroup);
  const smokeGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const puffs: SmokePuff[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(smokeGeo, mats.smoke.clone());
    smokeGroup.add(m);
    puffs.push({ mesh: m, phase: i * 0.25 });
  }

  return {
    group,
    update(dt: number) {
      for (const p of puffs) {
        p.phase = (p.phase + dt * 0.34) % 1;
        const t = p.phase;
        p.mesh.position.set(Math.sin(t * Math.PI * 2) * 0.14 + t * 0.18, t * 1.15, Math.cos(t * 4) * 0.06);
        const s = 0.65 + t * 1.45;
        p.mesh.scale.set(s, s * 0.85, s);
        (p.mesh.material as THREE.MeshLambertMaterial).opacity = Math.sin(t * Math.PI) * 0.56;
      }
    }
  };
}
