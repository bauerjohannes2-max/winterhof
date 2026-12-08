// ============================================================================
// Performante 3D-Partikel-Effekte über genau 1 InstancedMesh (= 1 Draw Call!)
// Ernte-Ähren, Saatkrümel, Futterkörner & goldene Belohnungsfunken (Baustein 3D-3).
// ============================================================================
import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  scale: number;
}

const MAX_PARTICLES = 48;

export class Effects3D {
  readonly mesh: THREE.InstancedMesh;
  private readonly slots: ParticleSlot[];
  private readonly dummy = new THREE.Object3D();
  private readonly colorTmp = new THREE.Color();
  private cursor = 0;
  private seed = 1337;

  constructor() {
    const geo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.name = 'effekte-partikel';
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.frustumCulled = false;

    this.slots = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      life: 0,
      maxLife: 1,
      scale: 0
    }));

    this.dummy.position.set(0, -100, 0);
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.colorTmp.setHex(0xf5c842));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private rand(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  spawnBurst(x: number, y: number, z: number, colors: readonly number[], count = 10): void {
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      if (!slot) continue;

      const ang = (i / count) * Math.PI * 2 + this.rand() * 0.5;
      const spd = 0.8 + this.rand() * 1.4;
      slot.active = true;
      slot.x = x + (this.rand() - 0.5) * 0.25;
      slot.y = y + 0.15 + this.rand() * 0.2;
      slot.z = z + (this.rand() - 0.5) * 0.25;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = 2.0 + this.rand() * 1.6;
      slot.vz = Math.sin(ang) * spd;
      slot.rx = this.rand() * Math.PI;
      slot.ry = this.rand() * Math.PI;
      slot.maxLife = 0.42 + this.rand() * 0.22;
      slot.life = slot.maxLife;
      slot.scale = 0.8 + this.rand() * 0.65;

      const hex = colors[i % colors.length] ?? 0xf5c842;
      this.mesh.setColorAt(this.cursor === 0 ? MAX_PARTICLES - 1 : this.cursor - 1, this.colorTmp.setHex(hex));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number): void {
    const step = Math.min(Math.max(dt, 0), 0.05);
    let dirty = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s || !s.active) continue;
      dirty = true;
      s.life -= step;
      if (s.life <= 0) {
        s.active = false;
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      s.vy -= 7.8 * step;
      s.x += s.vx * step;
      s.y = Math.max(0.04, s.y + s.vy * step);
      s.z += s.vz * step;
      s.rx += 5.5 * step;
      s.ry += 4.2 * step;
      const sc = s.scale * Math.min(1, (s.life / s.maxLife) * 1.4);
      this.dummy.position.set(s.x, s.y, s.z);
      this.dummy.rotation.set(s.rx, s.ry, 0);
      this.dummy.scale.set(sc, sc, sc);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }

    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
