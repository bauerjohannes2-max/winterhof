// ============================================================================
// Helden-3D-Modell: 1×1-Ackerfeld mit 4 Stufen & Windwelle (Baustein 3D-2)
// Exakt 0,92 × 0,92 innerhalb 1×1 Kachel -> 0 % Überlappung bei nebeneinander liegenden Feldern!
// ============================================================================
import * as THREE from 'three';
import type { CropStage } from '../../core';
import { enableShadows, mergeStaticMeshes, type AnimatedModelHandle, type SharedMaterials } from './types';

export interface Field3DHandle extends AnimatedModelHandle {
  setCrop(crop: string | null, stage: CropStage | -1): void;
  setGridPos(gx: number, gy: number): void;
  playHarvestAnim(): void;
  playPlantAnim(): void;
}

interface CropStyle {
  readonly leaf: number;
  readonly tip: number;
  readonly hasBerries?: boolean;
}

const CROP_STYLES: Record<string, CropStyle> = {
  wheat: { leaf: 0x9eb83c, tip: 0xf5c842 },
  berries: { leaf: 0x3b7a38, tip: 0xd93040, hasBerries: true },
  matcha: { leaf: 0x54b848, tip: 0x8ae260 },
  cocoa: { leaf: 0x4b8539, tip: 0x7c4824, hasBerries: true },
  cinnamon: { leaf: 0x4b823c, tip: 0xb86d35 },
  candycane: { leaf: 0x488a42, tip: 0xf03e47, hasBerries: true },
  apples: { leaf: 0x428836, tip: 0xe23a3a, hasBerries: true },
  almonds: { leaf: 0x54913f, tip: 0xdcb06d, hasBerries: true },
  fir_greens: { leaf: 0x2f7539, tip: 0x4ea352 },
  walnuts: { leaf: 0x4a8238, tip: 0xa67440, hasBerries: true },
  oranges: { leaf: 0x428836, tip: 0xf58a24, hasBerries: true },
  spices: { leaf: 0x5c9c42, tip: 0xdf9b38, hasBerries: true }
};

const TUFT_SLOTS: readonly [number, number][] = [
  [-0.25, -0.25],
  [0.0, -0.26],
  [0.25, -0.25],
  [-0.26, 0.0],
  [0.0, 0.0],
  [0.26, 0.0],
  [-0.25, 0.25],
  [0.0, 0.26],
  [0.25, 0.25]
];

export function createField3DModel(mats: SharedMaterials): Field3DHandle {
  const group = new THREE.Group();
  group.name = 'model_field';

  const bedGroup = new THREE.Group();
  group.add(bedGroup);

  // Exakt 0.92 × 0.92 Bodenmaß (4 cm Abstand zwischen benachbarten 1×1-Feldern = 0 % Überlappung!)
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.075, 0.92), mats.soil);
  bed.position.y = 0.0375;
  bedGroup.add(bed);

  // 3 weich gewölbte 3D-Ackerfurchen
  const furrowGeo = new THREE.CylinderGeometry(0.095, 0.115, 0.84, 8);
  furrowGeo.rotateZ(Math.PI / 2);
  furrowGeo.scale(1, 0.45, 1);
  for (const fz of [-0.26, 0, 0.26]) {
    const furrow = new THREE.Mesh(furrowGeo, mats.soil);
    furrow.position.set(0, 0.072, fz);
    bedGroup.add(furrow);
  }
  enableShadows(bedGroup);
  mergeStaticMeshes(bedGroup);

  const cropRoot = new THREE.Group();
  cropRoot.position.y = 0.075;
  group.add(cropRoot);

  const dyingRoot = new THREE.Group();
  dyingRoot.position.y = 0.075;
  group.add(dyingRoot);

  let currentCrop: string | null = null;
  let currentStage: CropStage | -1 = -1;
  let gx = 0;
  let gy = 0;
  let harvestTimer = 0;
  let plantTimer = 0;
  let bedPopTimer = 0;

  const clearGroup = (target: THREE.Group): void => {
    while (target.children.length > 0) {
      const ch = target.children[0];
      if (!ch) break;
      target.remove(ch);
      if (ch instanceof THREE.Mesh) ch.geometry.dispose();
    }
    target.rotation.set(0, 0, 0);
    target.scale.set(1, 1, 1);
  };

  const rebuild = (): void => {
    // Wenn reifes Getreide geerntet wird, noch 180 ms animiert wegschrumpfen statt hart zu verschwinden
    if (currentCrop === null && cropRoot.children.length > 0) {
      clearGroup(dyingRoot);
      while (cropRoot.children.length > 0) {
        const ch = cropRoot.children[0];
        if (!ch) break;
        dyingRoot.add(ch);
      }
      harvestTimer = 1.0;
      bedPopTimer = 1.0;
    } else {
      clearGroup(cropRoot);
    }
    if (!currentCrop || currentStage < 0) return;
    const style = CROP_STYLES[currentCrop] ?? { leaf: 0x62a838, tip: 0xf4c642 };
    const leafMat = new THREE.MeshStandardMaterial({ color: style.leaf, roughness: 0.86 });
    const tipMat = new THREE.MeshStandardMaterial({ color: style.tip, roughness: 0.78 });

    const sproutGeo = new THREE.ConeGeometry(0.032, 0.12, 6);
    sproutGeo.translate(0, 0.06, 0);
    const stalkGeo = new THREE.CylinderGeometry(0.011, 0.015, 0.27, 5);
    stalkGeo.translate(0, 0.135, 0);
    const earGeo = new THREE.CapsuleGeometry(0.021, 0.085, 4, 6);
    earGeo.translate(0, 0.29, 0);
    const berryGeo = new THREE.SphereGeometry(0.038, 7, 6);

    TUFT_SLOTS.forEach(([tx, tz], idx) => {
      const tuft = new THREE.Group();
      tuft.position.set(tx, 0, tz);
      tuft.rotation.y = (idx * 0.9) % (Math.PI * 2);

      if (currentStage === 0) {
        // Zarte grüne Doppel-Keime
        for (const ox of [-0.022, 0.022]) {
          const sp = new THREE.Mesh(sproutGeo, leafMat);
          sp.position.x = ox;
          sp.rotation.z = ox > 0 ? -0.18 : 0.18;
          tuft.add(sp);
        }
      } else if (currentStage === 1) {
        // Halbwüchsige grüne Büschel
        for (let b = 0; b < 3; b++) {
          const sp = new THREE.Mesh(stalkGeo, leafMat);
          sp.scale.set(0.85, 0.62, 0.85);
          const ang = (b / 3) * Math.PI * 2;
          sp.position.set(Math.cos(ang) * 0.03, 0, Math.sin(ang) * 0.03);
          sp.rotation.z = Math.cos(ang) * 0.18;
          sp.rotation.x = Math.sin(ang) * 0.18;
          tuft.add(sp);
        }
      } else if (currentStage === 2) {
        // Höhere grüngoldene Ähren
        for (let b = 0; b < 4; b++) {
          const ang = (b / 4) * Math.PI * 2 + 0.3;
          const stalk = new THREE.Mesh(stalkGeo, leafMat);
          stalk.scale.set(0.9, 0.85, 0.9);
          stalk.position.set(Math.cos(ang) * 0.035, 0, Math.sin(ang) * 0.035);
          stalk.rotation.z = Math.cos(ang) * 0.16;
          stalk.rotation.x = Math.sin(ang) * 0.16;
          tuft.add(stalk);
        }
      } else {
        // Stufe 3 (reif): üppige volle goldene Ähren/Früchte
        for (let b = 0; b < 5; b++) {
          const ang = (b / 5) * Math.PI * 2;
          const dist = b === 0 ? 0.01 : 0.042;
          const stalk = new THREE.Mesh(stalkGeo, leafMat);
          stalk.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
          stalk.rotation.z = Math.cos(ang) * 0.16;
          stalk.rotation.x = Math.sin(ang) * 0.16;
          tuft.add(stalk);

          if (style.hasBerries) {
            const berry = new THREE.Mesh(berryGeo, tipMat);
            berry.position.set(Math.cos(ang) * (dist + 0.02), 0.24, Math.sin(ang) * (dist + 0.02));
            tuft.add(berry);
          } else {
            const ear = new THREE.Mesh(earGeo, tipMat);
            ear.position.set(Math.cos(ang) * (dist + 0.005), 0, Math.sin(ang) * (dist + 0.005));
            ear.rotation.z = Math.cos(ang) * 0.18;
            ear.rotation.x = Math.sin(ang) * 0.18;
            tuft.add(ear);
          }
        }
      }

      cropRoot.add(tuft);
    });
    mergeStaticMeshes(cropRoot, true, true);
  };

  return {
    group,
    setCrop(crop, stage) {
      if (currentCrop === crop && currentStage === stage) return;
      currentCrop = crop;
      currentStage = stage;
      rebuild();
    },
    setGridPos(nextGx, nextGy) {
      gx = nextGx;
      gy = nextGy;
    },
    playHarvestAnim() {
      bedPopTimer = 1.0;
      if (cropRoot.children.length > 0) {
        clearGroup(dyingRoot);
        while (cropRoot.children.length > 0) {
          const ch = cropRoot.children[0];
          if (!ch) break;
          dyingRoot.add(ch);
        }
        harvestTimer = 1.0;
      }
    },
    playPlantAnim() {
      plantTimer = 1.0;
      bedPopTimer = 0.7;
    },
    update(dt: number, clock: number) {
      if (harvestTimer > 0) {
        harvestTimer = Math.max(0, harvestTimer - dt / 0.18);
        const s = Math.max(0.01, harvestTimer);
        dyingRoot.scale.set(1 + (1 - s) * 0.18, s, 1 + (1 - s) * 0.18);
        dyingRoot.rotation.z = (1 - s) * 0.35;
        if (harvestTimer === 0) clearGroup(dyingRoot);
      }
      if (bedPopTimer > 0) {
        bedPopTimer = Math.max(0, bedPopTimer - dt / 0.22);
        const p = Math.sin(bedPopTimer * Math.PI);
        bedGroup.scale.set(1 + p * 0.06, 1 - p * 0.18, 1 + p * 0.06);
      } else {
        bedGroup.scale.set(1, 1, 1);
      }
      if (plantTimer > 0) {
        plantTimer = Math.max(0, plantTimer - dt / 0.24);
        const t = 1 - plantTimer;
        const elastic = t < 0.7 ? (t / 0.7) * 1.14 : 1.14 - ((t - 0.7) / 0.3) * 0.14;
        cropRoot.scale.set(1, Math.max(0.08, elastic), 1);
      } else {
        cropRoot.scale.set(1, 1, 1);
      }
      if (currentStage < 2 || cropRoot.children.length === 0) return;
      const amp = currentStage === 3 ? 0.11 : 0.045;
      cropRoot.rotation.z = Math.sin(clock * 2.2 + gx * 0.75 + gy * 0.55) * amp;
      cropRoot.rotation.x = Math.cos(clock * 1.9 + gx * 0.4 + gy * 0.3) * amp * 0.45;
    }
  };
}
