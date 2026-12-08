// ============================================================================
// Helden-3D-Modell: Weihnachtsbäckerei (2×2 Kacheln, Baustein 3D-2)
// Natursteinsockel, Backhaus, gemauerter Holzofen außen, Brot-Auslage & Arbeits-Puls.
// ============================================================================
import * as THREE from 'three';
import { createGableRoof, createRoofSnow, enableShadows, mergeStaticMeshes, type AnimatedModelHandle, type SharedMaterials } from './types';

export function createBakeryModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_bakery';

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Exakt innerhalb 1.80 × 1.80 (< 2×2 Kacheln)
  // 1. Naturstein-Sockel
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 1.38), mats.stone);
  plinth.position.set(-0.08, 0.14, -0.04);
  bodyRoot.add(plinth);

  // 2 bodenbündige Holzstufen vorn
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.22), mats.wood);
  step.position.set(-0.08, 0.06, 0.72);
  bodyRoot.add(step);

  // 2. Backstuben-Körper + Fachwerk
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.88, 1.24), mats.plaster);
  walls.position.set(-0.14, 0.72, -0.04);
  bodyRoot.add(walls);

  for (const bx of [-0.79, 0.51]) {
    for (const bz of [-0.63, 0.55]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.07), mats.darkWood);
      beam.position.set(bx, 0.72, bz);
      bodyRoot.add(beam);
    }
  }

  // 3. Rotes Schindeldach + bündige Schneehaube
  const roof = createGableRoof(1.46, 1.56, 0.68, mats.roofRed);
  roof.rotation.y = Math.PI / 2;
  roof.position.set(-0.14, 1.14, -0.04);
  bodyRoot.add(roof);

  const roofSnow = createRoofSnow(1.46, 1.56, 0.68, mats.snow);
  roofSnow.rotation.y = Math.PI / 2;
  roofSnow.position.set(-0.14, 1.14, -0.04);
  bodyRoot.add(roofSnow);

  // Kleines Verkaufs-Vordach & Fenster vorn
  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.42), mats.trimRed);
  awning.rotation.x = 0.26;
  awning.position.set(-0.14, 0.98, 0.72);
  const awningSnow = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.05, 0.44), mats.snow);
  awningSnow.rotation.x = 0.26;
  awningSnow.position.set(-0.14, 1.03, 0.72);
  bodyRoot.add(awning, awningSnow);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.06), mats.darkWood);
  winFrame.position.set(0.24, 0.72, 0.58);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.07), mats.windowGlow);
  winGlass.position.set(0.24, 0.72, 0.58);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.06), mats.darkWood);
  door.position.set(-0.28, 0.54, 0.58);
  bodyRoot.add(winFrame, winGlass, door);

  // Kleines Auslage-Brett mit 2 goldenen Brezeln/Laiben
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.22), mats.wood);
  counter.position.set(0.24, 0.46, 0.68);
  const loafMat = new THREE.MeshStandardMaterial({ color: 0xd9923b, roughness: 0.75 });
  const loaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), loafMat);
  loaf1.scale.set(1.2, 0.7, 0.9);
  loaf1.position.set(0.14, 0.53, 0.69);
  const loaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), loafMat);
  loaf2.scale.set(1.2, 0.7, 0.9);
  loaf2.position.set(0.34, 0.53, 0.69);
  bodyRoot.add(counter, loaf1, loaf2);

  // 4. Charakteristische halbrunde Backofen-Kuppel an der rechten Seite
  const ovenBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.64), mats.stone);
  ovenBase.position.set(0.65, 0.17, -0.02);
  const ovenDome = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10), mats.stone);
  ovenDome.scale.set(0.95, 1.05, 1.05);
  ovenDome.position.set(0.65, 0.46, -0.02);
  const ovenArch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.12), mats.stone);
  ovenArch.position.set(0.65, 0.41, 0.24);
  const ovenGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffa638,
    emissive: 0xff6210,
    emissiveIntensity: 0.75,
    roughness: 0.45
  });
  const ovenMouth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.04), ovenGlowMat);
  ovenMouth.position.set(0.65, 0.39, 0.29);
  bodyRoot.add(ovenBase, ovenDome, ovenArch, ovenMouth);

  // Backstein-Schornstein
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.95, 8), mats.trimRed);
  chimney.position.set(0.56, 1.38, -0.22);
  const chimneyRim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 8), mats.snow);
  chimneyRim.position.set(0.56, 1.86, -0.22);
  bodyRoot.add(chimney, chimneyRim);

  enableShadows(group);
  mergeStaticMeshes(bodyRoot);

  // Animierter Backrauch (nur aktiv bei Produktion!)
  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(0.56, 1.92, -0.22);
  group.add(smokeGroup);
  const smokeGeo = new THREE.SphereGeometry(0.095, 9, 8);
  const puffs = Array.from({ length: 4 }, (_, i) => {
    const mesh = new THREE.Mesh(smokeGeo, mats.smoke.clone());
    mesh.visible = false;
    smokeGroup.add(mesh);
    return { mesh, phase: i * 0.25 };
  });

  let working = false;
  let popTimer = 0;

  return {
    group,
    setWorking(next: boolean) {
      working = next;
      for (const p of puffs) p.mesh.visible = next;
      if (!next) {
        bodyRoot.scale.set(1, 1, 1);
        ovenGlowMat.emissiveIntensity = 0.55;
      }
    },
    triggerPop() {
      popTimer = 1.0;
    },
    update(dt: number, clock: number) {
      if (popTimer > 0) {
        popTimer = Math.max(0, popTimer - dt * 3.4);
      }
      const popBump = popTimer > 0 ? Math.sin(popTimer * Math.PI) * 0.12 : 0;

      if (working) {
        const pulse = Math.sin(clock * 5.2);
        const sy = 1 + pulse * 0.035 - popBump * 0.4;
        const sxz = 1 - pulse * 0.02 + popBump * 0.6;
        bodyRoot.scale.set(sxz, sy, sxz);
        ovenGlowMat.emissiveIntensity = 0.85 + Math.sin(clock * 8.0) * 0.35;

        for (const p of puffs) {
          p.phase = (p.phase + dt * 0.55) % 1;
          const t = p.phase;
          p.mesh.position.set(Math.sin(t * 5) * 0.1 + t * 0.14, t * 0.95, Math.cos(t * 4) * 0.05);
          const s = 0.55 + t * 1.3;
          p.mesh.scale.set(s, s * 0.85, s);
          (p.mesh.material as THREE.MeshLambertMaterial).opacity = Math.sin(t * Math.PI) * 0.65;
        }
      } else if (popTimer > 0) {
        bodyRoot.scale.set(1 + popBump * 0.7, 1 - popBump * 0.4, 1 + popBump * 0.7);
      } else {
        bodyRoot.scale.set(1, 1, 1);
      }
    }
  };
}
