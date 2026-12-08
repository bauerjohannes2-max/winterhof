// ============================================================================
// 3D-Alpental, Wiese, Schneekante, Bergsee, Bach, Berge & Wald (Baustein 3D-1)
// Nutzt die Taldaten aus src/core (meadow, terrainMap) als einzige Quelle.
// Alle Kulissen-Objekte nutzen InstancedMesh für minimale Draw Calls.
// ============================================================================
import * as THREE from 'three';
import { meadow, terrainMap } from '../../core';
import { mergeStaticMeshes } from '../models/types';
import type { WorldTextures } from './textures';

export interface Terrain3DHandle {
  readonly group: THREE.Group;
  update(dt: number, clock: number): void;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function snowHillHeight(x: number, z: number, meadowField: number): number {
  if (meadowField > 0.35) return -0.05;
  // Sternsee-Becken (Ostufer, außerhalb der Landstücke)
  const lakeDx = (x - 24.5) / 5.2;
  const lakeDz = (z + 7) / 7.5;
  const lakeDist = Math.hypot(lakeDx, lakeDz);
  if (lakeDist < 1.18) {
    const t = 1 - smoothstep(0.65, 1.18, lakeDist);
    return 0.1 - t * 0.42;
  }

  // Zufahrt vorn offen & eben halten
  const roadCorridor = x >= 5.2 && x <= 10.8 && z >= 9;
  const roadFactor = roadCorridor ? 0.12 : 1;

  // Bachbett rechts
  const streamX = 18.6 + Math.sin(z * 0.25) * 0.7;
  const streamDist = Math.abs(x - streamX);
  if (z > 0.5 && streamDist < 1.4) {
    const t = 1 - smoothstep(0.4, 1.4, streamDist);
    return 0.08 - t * 0.28;
  }

  const bank = smoothstep(0.35, -1.5, meadowField) * 0.13;
  const outer = Math.max(0, -meadowField - 2.0);
  const hills =
    (Math.sin(x * 0.14 + 0.5) * Math.cos(z * 0.13 - 0.3) * 0.5 + 0.5) *
    smoothstep(0, 14, outer) *
    2.6 *
    roadFactor;
  // Nord- & Westflanke sanft höher
  const ridgeN = smoothstep(-14, -32, z) * 3.4;
  const ridgeW = smoothstep(-14, -32, x) * 2.8;
  return bank + hills + ridgeN + ridgeW;
}

function createSnowTerrain(textures: WorldTextures): THREE.Mesh {
  const m = meadow();
  const w = 82;
  const h = 72;
  const segX = 136;
  const segZ = 120;
  const geo = new THREE.PlaneGeometry(w, h, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  // Mittelpunkt so legen, dass x in [-38, 44], z in [-38, 34]
  geo.translate(3, 0, -2);

  const pos = geo.attributes['position'] as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const f = m.field(x, z);
    const y = snowHillHeight(x, z, f);
    pos.setY(i, y);

    // Subtile Helligkeits- und Blauton-Nuance für plastische Schneewehen
    const shade = 0.94 + 0.06 * Math.sin(x * 0.22 + z * 0.18);
    const cool = smoothstep(0.2, 4.0, y) * 0.05;
    c.setRGB(shade - cool, shade - cool * 0.35, Math.min(1, shade + 0.02));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  textures.snow.repeat.set(w / 5, h / 5);
  const mat = new THREE.MeshStandardMaterial({
    map: textures.snow,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'schnee-tal';
  return mesh;
}

function createMeadowTerrain(textures: WorldTextures): THREE.Mesh {
  const m = meadow();
  const minX = -19;
  const maxX = 23;
  const minZ = -19;
  const maxZ = 23;
  const seg = 180;
  const w = maxX - minX;
  const h = maxZ - minZ;

  const geo = new THREE.PlaneGeometry(w, h, seg, seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate((minX + maxX) * 0.5, 0, (minZ + maxZ) * 0.5);

  const pos = geo.attributes['position'] as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const f = m.field(x, z);
    // Exakt eben im ganzen Tal (y = 0), taucht am weichen Rand sanft unter den Schneerand
    let y = 0;
    if (f < 0.35) {
      y = -smoothstep(0.35, -1.1, f) * 0.24;
    }
    pos.setY(i, y);

    const sunPatch = Math.sin(x * 0.21 + 0.8) * Math.cos(z * 0.19 - 0.4) * 0.06;
    const edgeTint = smoothstep(0.5, -0.8, f) * 0.08;
    c.setRGB(0.98 + sunPatch - edgeTint, 1.0 + sunPatch * 0.7 - edgeTint * 0.3, 0.94 + sunPatch * 0.3);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  textures.grass.repeat.set(w / 4.2, h / 4.2);
  const mat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'tal-wiese';
  return mesh;
}

function createRoundedPlateShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const rad = Math.min(r, hw, hd);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

function createRoadAndPlaza(textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  group.name = 'zufahrt-hofplatz';

  const pathTex = textures.path.clone();
  pathTex.needsUpdate = true;
  pathTex.repeat.set(0.45, 0.45);

  const pathMat = new THREE.MeshStandardMaterial({
    map: pathTex,
    roughness: 0.93,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  // Hofplatz (P: gx 6..9, gy 9..10) – leicht eingerückt, damit Wunschtafel (6,8) & Hofstand (4,9) sauber stehen
  const plazaShape = createRoundedPlateShape(3.6, 1.72, 0.42);
  const plazaGeo = new THREE.ShapeGeometry(plazaShape, 12);
  plazaGeo.rotateX(-Math.PI / 2);
  const plaza = new THREE.Mesh(plazaGeo, pathMat);
  plaza.position.set(8.0, 0.014, 10.02);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Zufahrt (R: gx 7..8, gy 11..22) – führt sauber nach vorn aus dem Tal
  const roadShape = createRoundedPlateShape(1.76, 14.2, 0.25);
  const roadGeo = new THREE.ShapeGeometry(roadShape, 10);
  roadGeo.rotateX(-Math.PI / 2);
  const road = new THREE.Mesh(roadGeo, pathMat);
  road.position.set(8.0, 0.014, 17.5);
  road.receiveShadow = true;
  group.add(road);

  // Kleine runde Begrenzungssteine an der Zufahrt (InstancedMesh)
  const stoneGeo = new THREE.DodecahedronGeometry(0.14, 1);
  stoneGeo.scale(1.15, 0.65, 1.0);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca2a8, roughness: 0.9 });
  const positions: [number, number, number][] = [];
  for (let z = 11.4; z <= 21.5; z += 1.45) {
    positions.push([6.98, 0.05, z], [9.02, 0.05, z + 0.45]);
  }
  const pebbles = new THREE.InstancedMesh(stoneGeo, stoneMat, positions.length);
  pebbles.castShadow = true;
  pebbles.receiveShadow = true;
  const dummy = new THREE.Object3D();
  positions.forEach(([px, py, pz], idx) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, idx * 1.1, 0);
    const sc = 0.8 + (idx % 3) * 0.18;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pebbles.setMatrixAt(idx, dummy.matrix);
  });
  pebbles.instanceMatrix.needsUpdate = true;
  group.add(pebbles);

  // Rustikaler Holzzaun entlang der Zufahrt (InstancedMesh = 2 Draw Calls statt 30)
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.86 });
  const postGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.56, 8);
  const railGeo = new THREE.BoxGeometry(0.06, 0.07, 1.6);
  const postCoords: [number, number][] = [];
  const railCoords: [number, number, number][] = [];
  for (const sideX of [6.95, 9.05]) {
    for (let z = 12.2; z <= 19.2; z += 1.6) {
      postCoords.push([sideX, z]);
      if (z + 1.6 <= 19.3) {
        railCoords.push([sideX, 0.22, z + 0.8], [sideX, 0.42, z + 0.8]);
      }
    }
  }
  const posts = new THREE.InstancedMesh(postGeo, woodMat, postCoords.length);
  posts.castShadow = true;
  posts.receiveShadow = true;
  postCoords.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.28, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(idx, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;

  const rails = new THREE.InstancedMesh(railGeo, woodMat, railCoords.length);
  rails.castShadow = true;
  rails.receiveShadow = true;
  railCoords.forEach(([rx, ry, rz], idx) => {
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rails.setMatrixAt(idx, dummy.matrix);
  });
  rails.instanceMatrix.needsUpdate = true;
  group.add(posts, rails);

  return group;
}

function createLakeAndStream(textures: WorldTextures): { group: THREE.Group; waterTex: THREE.CanvasTexture } {
  const group = new THREE.Group();
  group.name = 'sternsee-und-bach';

  const lakeWaterTex = textures.water.clone();
  lakeWaterTex.needsUpdate = true;
  lakeWaterTex.repeat.set(3.2, 4.2);

  const waterMat = new THREE.MeshStandardMaterial({
    map: lakeWaterTex,
    color: 0x9be2ff,
    roughness: 0.18,
    metalness: 0.08
  });

  // Sternsee auf der Ostseite (gx 20..29, gy -15..1)
  const lakeGeo = new THREE.CircleGeometry(5.8, 36);
  lakeGeo.rotateX(-Math.PI / 2);
  lakeGeo.scale(0.9, 1, 1.32);
  const lake = new THREE.Mesh(lakeGeo, waterMat);
  lake.position.set(24.5, -0.06, -7.0);
  lake.receiveShadow = true;
  group.add(lake);

  // Kleiner Holzsteg am Westufer des Sternsees (sauber bis ins Wasser)
  const dockMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.84 });
  const dockGroup = new THREE.Group();
  dockGroup.position.set(20.1, 0.08, -7.0);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), dockMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  dockGroup.add(deck);
  for (const px of [-0.95, 0.0, 1.0]) {
    for (const pz of [-0.48, 0.48]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.56, 8), dockMat);
      pile.position.set(px, -0.1, pz);
      pile.castShadow = true;
      dockGroup.add(pile);
    }
  }
  mergeStaticMeshes(dockGroup);
  group.add(dockGroup);

  // Natürliche Ufersteine um Sternsee & Bach (InstancedMesh)
  const shoreStoneGeo = new THREE.DodecahedronGeometry(0.24, 1);
  shoreStoneGeo.scale(1.15, 0.62, 1.0);
  const shoreStoneMat = new THREE.MeshStandardMaterial({ color: 0x8f979e, roughness: 0.9 });
  const shoreSpots: [number, number, number][] = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const sx = 24.5 + Math.cos(a) * 5.25;
    const sz = -7.0 + Math.sin(a) * 7.65;
    if (sx < 20.6 && Math.abs(sz + 7.0) < 1.2) continue; // Steg-Anschluss freihalten
    shoreSpots.push([sx, sz, 0.75 + (i % 4) * 0.2]);
  }
  for (let z = 1.0; z <= 23.0; z += 2.2) {
    const cx = 18.6 + Math.sin(z * 0.25) * 0.7;
    shoreSpots.push([cx - 0.82, z, 0.68 + ((z * 3) % 3) * 0.15]);
    shoreSpots.push([cx + 0.84, z + 0.9, 0.72 + ((z * 5) % 3) * 0.15]);
  }
  const shoreStones = new THREE.InstancedMesh(shoreStoneGeo, shoreStoneMat, shoreSpots.length);
  shoreStones.castShadow = true;
  shoreStones.receiveShadow = true;
  const sDummy = new THREE.Object3D();
  shoreSpots.forEach(([sx, sz, sc], i) => {
    sDummy.position.set(sx, 0.02, sz);
    sDummy.rotation.set(0, i * 0.85, 0);
    sDummy.scale.set(sc, sc, sc);
    sDummy.updateMatrix();
    shoreStones.setMatrixAt(i, sDummy.matrix);
  });
  shoreStones.instanceMatrix.needsUpdate = true;
  group.add(shoreStones);

  // Kleiner Alpenbach rechts am Wiesenrand (fließt vom See nach vorn)
  const streamPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const z = 0.2 + i * 1.15;
    const x = 18.6 + Math.sin(z * 0.25) * 0.7;
    streamPts.push(new THREE.Vector3(x, -0.04, z));
  }
  const curve = new THREE.CatmullRomCurve3(streamPts);
  const segs = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const halfW = 0.72 + Math.sin(t * Math.PI * 3) * 0.12;
    positions.push(pt.x - halfW, pt.y, pt.z, pt.x + halfW, pt.y, pt.z);
    uvs.push(0, t * 8, 1, t * 8);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  streamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  streamGeo.setIndex(indices);
  streamGeo.computeVertexNormals();
  const stream = new THREE.Mesh(streamGeo, waterMat);
  stream.receiveShadow = true;
  group.add(stream);

  return { group, waterTex: lakeWaterTex };
}

function createMountainsAndForest(textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  group.name = 'alpen-kulisse';
  const rand = makeRng(2026);
  const m = meadow();
  const tMap = terrainMap();
  const dummy = new THREE.Object3D();

  // 1. Gestaffelte Berggipfel rund um Nord- und Westrand (im Weitwinkel als Alpen-Panorama sichtbar)
  const peaks: { x: number; z: number; r: number; h: number; rot: number }[] = [
    { x: -22, z: -22, r: 7.2, h: 11.8, rot: 0.2 },
    { x: -12, z: -23, r: 7.8, h: 13.4, rot: 0.9 },
    { x: -1, z: -24, r: 8.6, h: 14.5, rot: 0.4 },
    { x: 10, z: -23, r: 7.8, h: 12.8, rot: 1.1 },
    { x: 21, z: -22, r: 7.2, h: 11.4, rot: 0.6 },
    { x: 31, z: -20, r: 6.6, h: 10.2, rot: 0.3 },
    { x: -23, z: -12, r: 7.0, h: 11.0, rot: 0.7 },
    { x: -24, z: -2, r: 7.4, h: 11.5, rot: 1.3 },
    { x: -23, z: 8, r: 6.6, h: 9.8, rot: 0.5 },
    { x: -21, z: 18, r: 6.2, h: 8.8, rot: 0.8 }
  ];

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d8a99, roughness: 0.92, flatShading: true });
  const capMat = new THREE.MeshStandardMaterial({ map: textures.snow, color: 0xf6fbff, roughness: 0.88, flatShading: true });
  const peakGeo = new THREE.ConeGeometry(1, 1, 7);
  peakGeo.translate(0, 0.5, 0);
  const capGeo = new THREE.ConeGeometry(0.56, 0.54, 7);
  capGeo.translate(0, 0.74, 0);

  const rockMesh = new THREE.InstancedMesh(peakGeo, rockMat, peaks.length);
  const capMesh = new THREE.InstancedMesh(capGeo, capMat, peaks.length);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;

  peaks.forEach((p, idx) => {
    dummy.position.set(p.x, 1.2, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.r, p.h, p.r * 0.92);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(idx, dummy.matrix);
    capMesh.setMatrixAt(idx, dummy.matrix);
  });
  rockMesh.instanceMatrix.needsUpdate = true;
  capMesh.instanceMatrix.needsUpdate = true;
  group.add(rockMesh, capMesh);

  // 2. Dichter verschneiter Alpen-Tannenwald rund um alle Seiten der Wiese (InstancedMesh)
  const treeSpots: { x: number; z: number; scale: number; rot: number; tint: number }[] = [];
  for (let gy = -23; gy <= 23; gy += 2) {
    for (let gx = -23; gx <= 31; gx += 2) {
      const tile = tMap.tileAt(gx, gy);
      const x = gx + 0.4 + (rand() - 0.5) * 1.1;
      const z = gy + 0.4 + (rand() - 0.5) * 1.1;
      const f = m.field(x, z);
      if (f > -1.4) continue; // nie auf die Spielwiese
      if (x >= 5.2 && x <= 10.8 && z >= 9) continue; // Zufahrt freihalten
      if (x >= 18.6 && x <= 30.8 && z >= -16.5 && z <= 2.2) continue; // Sternsee freihalten
      const streamX = 18.6 + Math.sin(z * 0.25) * 0.7;
      if (z > 0 && Math.abs(x - streamX) < 1.8) continue; // Bach freihalten

      const isForest = tile?.terrain === 'forest';
      const nearEdge = f > -5.5;
      const prob = isForest ? 0.78 : nearEdge ? 0.62 : tile?.terrain === 'mountain' ? 0.28 : 0.45;
      if (rand() > prob) continue;

      treeSpots.push({
        x,
        z,
        scale: 0.78 + rand() * 0.55,
        rot: rand() * Math.PI * 2,
        tint: rand()
      });
    }
  }

  if (treeSpots.length > 0) {
    const n = treeSpots.length;
    const trunkGeo = new THREE.CylinderGeometry(0.09, 0.14, 0.55, 6);
    trunkGeo.translate(0, 0.275, 0);
    const tier1Geo = new THREE.ConeGeometry(0.68, 0.95, 8);
    tier1Geo.translate(0, 0.85, 0);
    const tier2Geo = new THREE.ConeGeometry(0.54, 0.85, 8);
    tier2Geo.translate(0, 1.38, 0);
    const tier3Geo = new THREE.ConeGeometry(0.38, 0.75, 8);
    tier3Geo.translate(0, 1.88, 0);
    const snowTipGeo = new THREE.ConeGeometry(0.29, 0.52, 8);
    snowTipGeo.translate(0, 2.05, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4124, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xf4f9fe, roughness: 0.85, flatShading: true });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
    const t1 = new THREE.InstancedMesh(tier1Geo, leafMat, n);
    const t2 = new THREE.InstancedMesh(tier2Geo, leafMat, n);
    const t3 = new THREE.InstancedMesh(tier3Geo, leafMat, n);
    const tips = new THREE.InstancedMesh(snowTipGeo, tipMat, n);

    for (const im of [trunks, t1, t2, t3, tips]) {
      im.castShadow = true;
      im.receiveShadow = true;
    }

    const col = new THREE.Color();
    treeSpots.forEach((sp, i) => {
      const f = m.field(sp.x, sp.z);
      const baseY = snowHillHeight(sp.x, sp.z, f) - 0.05;
      dummy.position.set(sp.x, baseY, sp.z);
      dummy.rotation.set(0, sp.rot, 0);
      dummy.scale.set(sp.scale, sp.scale, sp.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      t1.setMatrixAt(i, dummy.matrix);
      t2.setMatrixAt(i, dummy.matrix);
      t3.setMatrixAt(i, dummy.matrix);
      tips.setMatrixAt(i, dummy.matrix);

      col.setRGB(0.16 + sp.tint * 0.08, 0.41 + sp.tint * 0.12, 0.23 + sp.tint * 0.06);
      t1.setColorAt(i, col);
      t2.setColorAt(i, col);
      t3.setColorAt(i, col);
    });
    for (const im of [trunks, t1, t2, t3, tips]) im.instanceMatrix.needsUpdate = true;
    if (t1.instanceColor) t1.instanceColor.needsUpdate = true;
    if (t2.instanceColor) t2.instanceColor.needsUpdate = true;
    if (t3.instanceColor) t3.instanceColor.needsUpdate = true;
    group.add(trunks, t1, t2, t3, tips);
  }

  // 3. Weiche 3D-Schneepolster entlang der Wiesen-Schneekante (InstancedMesh)
  const cushionCoords: [number, number, number][] = [];
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2;
    const stepX = Math.cos(ang);
    const stepZ = Math.sin(ang);
    // Strahl vom Talzentrum (2, 2) bis genau zur Schneekante f ≈ -0.6
    for (let r = 14; r <= 23; r += 0.5) {
      const cx = 2 + stepX * r;
      const cz = 2 + stepZ * r;
      if (cx >= 5.5 && cx <= 10.5 && cz >= 10) break; // Zufahrt freihalten
      if (m.field(cx, cz) < -0.55) {
        cushionCoords.push([cx, cz, 0.8 + (i % 3) * 0.35]);
        break;
      }
    }
  }
  const cushionGeo = new THREE.SphereGeometry(0.75, 10, 7);
  cushionGeo.scale(1.2, 0.22, 1.0);
  const cushionMat = new THREE.MeshStandardMaterial({ map: textures.snow, color: 0xf4f9fe, roughness: 0.9 });
  const cushions = new THREE.InstancedMesh(cushionGeo, cushionMat, cushionCoords.length);
  cushions.receiveShadow = true;
  cushionCoords.forEach(([cx, cz, sc], idx) => {
    dummy.position.set(cx, 0.04, cz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(sc, 1, sc * 0.9);
    dummy.updateMatrix();
    cushions.setMatrixAt(idx, dummy.matrix);
  });
  cushions.instanceMatrix.needsUpdate = true;
  group.add(cushions);

  return group;
}

export function createTerrain3D(textures: WorldTextures): Terrain3DHandle {
  const group = new THREE.Group();
  group.name = 'welt-gelaende';

  group.add(createSnowTerrain(textures));
  group.add(createMeadowTerrain(textures));
  group.add(createRoadAndPlaza(textures));
  const { group: waterGroup, waterTex } = createLakeAndStream(textures);
  group.add(waterGroup);
  group.add(createMountainsAndForest(textures));

  return {
    group,
    update(dt: number) {
      waterTex.offset.y -= dt * 0.22;
      waterTex.offset.x += dt * 0.04;
    }
  };
}
