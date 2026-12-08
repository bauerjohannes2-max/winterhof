// ============================================================================
// Reines 3D-Iso-Kamera-Rechenmodell (Baustein 3D-1, ohne DOM, per Vitest testbar)
// Orthografische Hay-Day-Kamera mit 1:1 Finger-Nachlauf, Gummirand und Zoom-zum-Zeiger.
// ============================================================================
import * as THREE from 'three';
import { ISO_AZIMUTH_RAD, ISO_ELEVATION_RAD } from '../world/coords';

export interface CameraBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface CameraViewport {
  readonly width: number;
  readonly height: number;
}

const CAM_DIST = 64;
const SIN_AZ = Math.sin(ISO_AZIMUTH_RAD);
const COS_AZ = Math.cos(ISO_AZIMUTH_RAD);
const SIN_EL = Math.sin(ISO_ELEVATION_RAD);
const COS_EL = Math.cos(ISO_ELEVATION_RAD);

export const DEFAULT_BOUNDS: CameraBounds = {
  minX: -6,
  maxX: 17,
  minZ: -6,
  maxZ: 17
};

export class Camera3DModel {
  targetX: number;
  targetZ: number;
  viewTiles: number;
  vx = 0;
  vz = 0;
  readonly minTiles = 4.8;
  readonly maxTiles = 27;
  readonly bounds: CameraBounds;

  constructor(
    targetX = 5.2,
    targetZ = 5.6,
    viewTiles = 13.5,
    bounds: CameraBounds = DEFAULT_BOUNDS
  ) {
    this.targetX = targetX;
    this.targetZ = targetZ;
    this.viewTiles = this.clampZoom(viewTiles);
    this.bounds = bounds;
  }

  clampZoom(tiles: number): number {
    return Math.max(this.minTiles, Math.min(this.maxTiles, tiles));
  }

  /** Sichtbare Breite & Höhe in orthografischen Welt-Einheiten (schützt Handy-Quer vor Höhenbeschnitt). */
  frustumSize(aspect: number): { orthoW: number; orthoH: number } {
    const safeAspect = Math.max(0.5, aspect);
    const minH = this.viewTiles * 0.76;
    const orthoH = Math.max((this.viewTiles * Math.SQRT2) / safeAspect, minH);
    const orthoW = orthoH * safeAspect;
    return { orthoW, orthoH };
  }

  /** Rechnet eine Bildschirm-Bewegung (Pixel) exakt in Bodenebenen-Bewegung (Y = 0) um. */
  screenDeltaToWorldDelta(dxPx: number, dyPx: number, vp: CameraViewport): { dx: number; dz: number } {
    if (vp.width <= 0 || vp.height <= 0) return { dx: 0, dz: 0 };
    const { orthoW, orthoH } = this.frustumSize(vp.width / vp.height);
    const duRight = -(dxPx / vp.width) * orthoW;
    const duUp = (dyPx / vp.height) * orthoH;
    return {
      dx: duRight * SIN_AZ - duUp * (COS_AZ / SIN_EL),
      dz: -duRight * COS_AZ - duUp * (SIN_AZ / SIN_EL)
    };
  }

  /** Bodenpunkt (Y = 0) unter einer normalisierten Bildschirmkoordinate (ndcX, ndcY in [-1, 1]). */
  ndcToGround(ndcX: number, ndcY: number, aspect: number): { x: number; z: number } {
    const { orthoW, orthoH } = this.frustumSize(aspect);
    const uRight = ndcX * (orthoW * 0.5);
    const uUp = ndcY * (orthoH * 0.5);
    return {
      x: this.targetX + uRight * SIN_AZ - uUp * (COS_AZ / SIN_EL),
      z: this.targetZ - uRight * COS_AZ - uUp * (SIN_AZ / SIN_EL)
    };
  }

  /** Verschiebt die Kamera während eines Drags (mit weichem Gummirand außerhalb der Grenzen). */
  panByPixels(dxPx: number, dyPx: number, vp: CameraViewport): void {
    const d = this.screenDeltaToWorldDelta(dxPx, dyPx, vp);
    const rubberX = (this.targetX < this.bounds.minX && d.dx < 0) || (this.targetX > this.bounds.maxX && d.dx > 0) ? 0.35 : 1;
    const rubberZ = (this.targetZ < this.bounds.minZ && d.dz < 0) || (this.targetZ > this.bounds.maxZ && d.dz > 0) ? 0.35 : 1;
    this.targetX += d.dx * rubberX;
    this.targetZ += d.dz * rubberZ;
  }

  /** Zoomt weich um einen Faktor (< 1 = rein, > 1 = raus) auf den gewünschten NDC-Punkt. */
  zoomAt(factor: number, ndcX: number, ndcY: number, aspect: number): void {
    const before = this.ndcToGround(ndcX, ndcY, aspect);
    this.viewTiles = this.clampZoom(this.viewTiles * factor);
    const after = this.ndcToGround(ndcX, ndcY, aspect);
    this.targetX += before.x - after.x;
    this.targetZ += before.z - after.z;
    this.clampTargetHard(1.5);
  }

  setView(targetX: number, targetZ: number, viewTiles: number): void {
    this.targetX = targetX;
    this.targetZ = targetZ;
    this.viewTiles = this.clampZoom(viewTiles);
    this.vx = 0;
    this.vz = 0;
  }

  /** Führt Trägheits-Nachlauf und sanftes Zurückfedern am Kartenrand aus. */
  step(dt: number, dragging: boolean): void {
    const stepDt = Math.min(Math.max(dt, 0), 0.05);
    if (stepDt <= 0) return;

    if (!dragging) {
      this.targetX += this.vx * stepDt;
      this.targetZ += this.vz * stepDt;
      const friction = Math.exp(-8.5 * stepDt);
      this.vx *= friction;
      this.vz *= friction;
      if (Math.hypot(this.vx, this.vz) < 0.02) {
        this.vx = 0;
        this.vz = 0;
      }

      const spring = 1 - Math.exp(-12 * stepDt);
      if (this.targetX < this.bounds.minX) {
        this.targetX += (this.bounds.minX - this.targetX) * spring;
        this.vx *= 0.5;
      } else if (this.targetX > this.bounds.maxX) {
        this.targetX += (this.bounds.maxX - this.targetX) * spring;
        this.vx *= 0.5;
      }
      if (this.targetZ < this.bounds.minZ) {
        this.targetZ += (this.bounds.minZ - this.targetZ) * spring;
        this.vz *= 0.5;
      } else if (this.targetZ > this.bounds.maxZ) {
        this.targetZ += (this.bounds.maxZ - this.targetZ) * spring;
        this.vz *= 0.5;
      }
    }
  }

  private clampTargetHard(margin: number): void {
    this.targetX = Math.max(this.bounds.minX - margin, Math.min(this.bounds.maxX + margin, this.targetX));
    this.targetZ = Math.max(this.bounds.minZ - margin, Math.min(this.bounds.maxZ + margin, this.targetZ));
  }

  /** Überträgt den aktuellen Zustand direkt auf die Three.js OrthographicCamera. */
  applyToCamera(cam: THREE.OrthographicCamera, aspect: number): void {
    const { orthoW, orthoH } = this.frustumSize(aspect);
    cam.left = -orthoW * 0.5;
    cam.right = orthoW * 0.5;
    cam.top = orthoH * 0.5;
    cam.bottom = -orthoH * 0.5;
    cam.near = 1;
    cam.far = 160;
    const horiz = CAM_DIST * COS_EL;
    cam.position.set(
      this.targetX + horiz * COS_AZ,
      CAM_DIST * SIN_EL,
      this.targetZ + horiz * SIN_AZ
    );
    cam.lookAt(this.targetX, 0, this.targetZ);
    cam.updateProjectionMatrix();
  }
}
