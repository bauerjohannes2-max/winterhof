// ============================================================================
// Alle festen Hof-Stationen & Start-Dekos in exakt einheitlicher 3D-Achse & Größe (Baustein 3D-2)
// ============================================================================
import * as THREE from 'three';
import { createGableRoof, createRoofSnow, enableShadows, mergeStaticMeshes, type AnimatedModelHandle, type SharedMaterials } from './types';

export function createChristmasTreeModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_christmasTree';
  const staticTree = new THREE.Group();
  group.add(staticTree);

  // Holzsockel + Stamm (2×2 Kacheln -> 1.72 Durchmesser, Höhe 2.35)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 10), mats.darkWood);
  base.position.y = 0.06;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.45, 8), mats.darkWood);
  trunk.position.y = 0.28;
  staticTree.add(base, trunk);

  const tiers: [number, number, number, boolean][] = [
    [0.86, 0.85, 0.68, true],
    [0.68, 0.78, 1.12, false],
    [0.5, 0.7, 1.54, true],
    [0.33, 0.62, 1.92, false]
  ];
  for (const [r, h, y, dark] of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), dark ? mats.foliageDark : mats.foliage);
    cone.position.y = y;
    // Weiche Schneekuppe oben auf dem Etagen-Kegel (keine herausstehenden Ringe unten)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.38, 10), mats.snow);
    cap.position.y = y + h * 0.33;
    staticTree.add(cone, cap);
  }

  // Bunte Christbaumkugeln & funkelnde Goldlichter
  const ballRed = new THREE.MeshStandardMaterial({ color: 0xdd322c, roughness: 0.35 });
  const ballBlue = new THREE.MeshStandardMaterial({ color: 0x3b88e2, roughness: 0.35 });
  const lightMat = mats.gold.clone();
  const ballGeo = new THREE.SphereGeometry(0.068, 8, 6);
  const lightGeo = new THREE.SphereGeometry(0.036, 6, 6);

  for (let t = 0; t < 3; t++) {
    const count = 6 - t;
    const rad = 0.72 - t * 0.17;
    const y = 0.56 + t * 0.42;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + t * 0.5;
      const b = new THREE.Mesh(ballGeo, i % 3 === 0 ? ballRed : i % 3 === 1 ? mats.gold : ballBlue);
      b.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      staticTree.add(b);

      const l = new THREE.Mesh(lightGeo, lightMat);
      l.position.set(Math.cos(ang + 0.32) * (rad - 0.05), y + 0.12, Math.sin(ang + 0.32) * (rad - 0.05));
      staticTree.add(l);
    }
  }

  // Goldener Spitzenstern (dreht sich leicht -> bleibt separat)
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.gold);
  star.scale.set(1, 1.15, 0.45);
  star.position.y = 2.34;
  group.add(star);

  enableShadows(group);
  mergeStaticMeshes(staticTree);

  return {
    group,
    update(_dt: number, clock: number) {
      lightMat.emissiveIntensity = 0.45 + Math.sin(clock * 3.2) * 0.25;
      star.rotation.y = Math.sin(clock * 1.1) * 0.25;
    }
  };
}

export function createWishlistBoardModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_wishlistBoard';

  // Exakt in 2×1 Kacheln (Breite 1.66, Tiefe 0.56 -> steht sauber hinter dem Hofplatz!)
  for (const px of [-0.62, 0.62]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.12), mats.darkWood);
    post.position.set(px, 0.525, 0);
    group.add(post);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.74, 0.09), mats.wood);
  board.position.set(0, 0.68, 0);
  const roof = createGableRoof(0.46, 1.64, 0.24, mats.roofRed);
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, 1.04, 0);
  const roofSnow = createRoofSnow(0.46, 1.64, 0.24, mats.snow);
  roofSnow.rotation.y = Math.PI / 2;
  roofSnow.position.set(0, 1.04, 0);
  group.add(board, roof, roofSnow);

  // 3 hübsche Bestell-Zettel mit rotem Wachssiegel
  for (const [nx, ny] of [[-0.4, 0.72], [0.02, 0.64], [0.42, 0.74]] as const) {
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.03), mats.paper);
    note.position.set(nx, ny, 0.06);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mats.trimRed);
    pin.position.set(nx, ny + 0.12, 0.08);
    group.add(note, pin);
  }

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}

export function createFarmStandModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_farmStand';

  // Exakt in 2×1 Kacheln (Breite 1.72, Tiefe 0.78)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 0.66), mats.wood);
  counter.position.set(0, 0.24, 0);
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.07, 0.74), mats.darkWood);
  topSlab.position.set(0, 0.5, 0);
  group.add(counter, topSlab);

  for (const px of [-0.72, 0.72]) {
    for (const pz of [-0.26, 0.26]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), mats.darkWood);
      post.position.set(px, 0.85, pz);
      group.add(post);
    }
  }

  // Rot-weiß gestreifte Markise
  const stripes = 5;
  const stripeW = 1.76 / stripes;
  for (let i = 0; i < stripes; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(stripeW, 0.07, 0.94),
      i % 2 === 0 ? mats.trimRed : mats.paper
    );
    stripe.rotation.x = 0.24;
    stripe.position.set(-0.88 + stripeW * (i + 0.5), 1.24, 0.04);
    group.add(stripe);
  }
  const snowTrim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.05, 0.42), mats.snow);
  snowTrim.rotation.x = 0.24;
  snowTrim.position.set(0, 1.32, -0.14);
  group.add(snowTrim);

  // Kisten auf der Theke
  const appleMat = new THREE.MeshStandardMaterial({ color: 0xe23838, roughness: 0.6 });
  for (const cx of [-0.4, 0.15]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.28), mats.wood);
    crate.position.set(cx, 0.59, 0.05);
    group.add(crate);
    for (let a = 0; a < 3; a++) {
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), appleMat);
      apple.position.set(cx - 0.1 + a * 0.1, 0.67, 0.05);
      group.add(apple);
    }
  }

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}

export function createSleighModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_sleigh';

  // Exakt in 2×1 Kacheln (1.70 × 0.78), gerade entlang +X
  for (const rz of [-0.28, 0.28]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.05), mats.iron);
    runner.position.set(0, 0.04, rz);
    const curve = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 7), mats.iron);
    curve.rotation.z = -0.8;
    curve.position.set(0.82, 0.13, rz);
    const strut1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), mats.iron);
    strut1.position.set(-0.45, 0.14, rz);
    const strut2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), mats.iron);
    strut2.position.set(0.45, 0.14, rz);
    group.add(runner, curve, strut1, strut2);
  }

  // Geschwungene Seitenwangen + dunkle Sitzbank + Geschenke mit gekreuzter Schleife
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-0.72, 0.18);
  sideShape.lineTo(0.68, 0.18);
  sideShape.quadraticCurveTo(0.74, 0.42, 0.56, 0.44);
  sideShape.lineTo(0.05, 0.42);
  sideShape.quadraticCurveTo(-0.45, 0.48, -0.74, 0.74);
  sideShape.lineTo(-0.78, 0.68);
  sideShape.closePath();
  const sideGeo = new THREE.ExtrudeGeometry(sideShape, { depth: 0.06, bevelEnabled: false });
  sideGeo.translate(0, 0, -0.03);
  for (const sz of [-0.31, 0.31]) {
    const wall = new THREE.Mesh(sideGeo, mats.trimRed);
    wall.position.z = sz;
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.075), mats.gold);
    goldEdge.position.set(-0.04, 0.44, sz);
    group.add(wall, goldEdge);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.58), mats.darkWood);
  seat.position.set(-0.02, 0.27, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.64), mats.trimRed);
  back.rotation.z = 0.24;
  back.position.set(-0.7, 0.52, 0);
  group.add(seat, back);

  const giftMat = new THREE.MeshStandardMaterial({ color: 0x2e8544, roughness: 0.7 });
  const gift1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), giftMat);
  gift1.position.set(-0.22, 0.47, -0.06);
  const rib1a = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.27, 0.05), mats.gold);
  rib1a.position.copy(gift1.position);
  const rib1b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.27, 0.335), mats.gold);
  rib1b.position.copy(gift1.position);

  const gift2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), mats.paper);
  gift2.position.set(0.24, 0.45, 0.08);
  const rib2a = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.23, 0.045), mats.trimRed);
  rib2a.position.copy(gift2.position);
  const rib2b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.23, 0.255), mats.trimRed);
  rib2b.position.copy(gift2.position);
  group.add(gift1, rib1a, rib1b, gift2, rib2a, rib2b);

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}

export function createMailboxModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_mailbox';

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.56, 8), mats.darkWood);
  post.position.y = 0.28;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.44), mats.trimRed);
  box.position.y = 0.64;
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 10), mats.trimRed);
  arch.rotation.x = Math.PI / 2;
  arch.position.y = 0.74;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.46), mats.snow);
  cap.position.y = 0.88;
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.08), mats.gold);
  flag.position.set(0.18, 0.72, 0.05);
  group.add(post, box, arch, cap, flag);

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}

export function createDailyChestModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_dailyChest';

  // 100 % gerade auf Kachel-Achse (0° Drehung, Front exakt nach +Z!)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.48), mats.wood);
  base.position.y = 0.16;

  // Halbrund-Deckel exakt längs der Truhen-Breite (0.68) extrudiert
  const lidShape = new THREE.Shape();
  lidShape.absarc(0, 0, 0.24, 0, Math.PI, false);
  lidShape.closePath();
  const lidGeo = new THREE.ExtrudeGeometry(lidShape, { depth: 0.68, bevelEnabled: false, curveSegments: 12 });
  lidGeo.translate(0, 0, -0.34);
  lidGeo.rotateY(Math.PI / 2);
  const lid = new THREE.Mesh(lidGeo, mats.wood);
  lid.position.y = 0.32;
  group.add(base, lid);

  // Goldene Beschläge + bündige Deckelbänder + Schloss
  const bandShape = new THREE.Shape();
  bandShape.absarc(0, 0, 0.248, 0, Math.PI, false);
  bandShape.closePath();
  const bandGeo = new THREE.ExtrudeGeometry(bandShape, { depth: 0.058, bevelEnabled: false, curveSegments: 12 });
  bandGeo.translate(0, 0, -0.029);
  bandGeo.rotateY(Math.PI / 2);

  for (const bx of [-0.24, 0.24]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.33, 0.495), mats.gold);
    band.position.set(bx, 0.165, 0);
    const lidBand = new THREE.Mesh(bandGeo, mats.gold);
    lidBand.position.set(bx, 0.32, 0);
    group.add(band, lidBand);
  }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), mats.gold);
  lock.position.set(0, 0.28, 0.25);
  group.add(lock);

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}

export function createLanternModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_lantern';

  // Exakt in Kachelmitte (0, 0), Höhe 1.16
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.14, 8), mats.stone);
  base.position.y = 0.07;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.78, 8), mats.iron);
  pole.position.y = 0.52;
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.22, 6), mats.windowGlow);
  lamp.position.y = 0.98;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), mats.iron);
  hat.position.y = 1.14;
  const hatSnow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.07, 6), mats.snow);
  hatSnow.position.y = 1.18;
  group.add(base, pole, lamp, hat, hatSnow);

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}

export function createSnowmanModel(mats: SharedMaterials): AnimatedModelHandle {
  const group = new THREE.Group();
  group.name = 'model_snowman';

  // Niedlich & klein (Höhe ~0.88, niemals größer als ein Haus!)
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mats.snow);
  b1.scale.set(1.05, 0.88, 1.05);
  b1.position.y = 0.2;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mats.snow);
  b2.position.y = 0.49;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.snow);
  b3.position.y = 0.72;
  group.add(b1, b2, b3);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 7, 12), mats.trimRed);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.61;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 10), mats.iron);
  hatBrim.position.y = 0.83;
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.13, 10), mats.iron);
  hatTop.position.y = 0.9;
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xf47a20, roughness: 0.7 });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.11, 6), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.72, 0.16);
  group.add(scarf, hatBrim, hatTop, nose);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.24, 5), mats.darkWood);
    arm.rotation.z = side * 0.95;
    arm.position.set(side * 0.22, 0.54, 0);
    group.add(arm);
  }

  enableShadows(group);
  mergeStaticMeshes(group);
  return { group };
}
