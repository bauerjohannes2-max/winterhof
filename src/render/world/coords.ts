// ============================================================================
// Einheitliche 3D-Weltkoordinaten (Baustein 3D-1, Entsch. 112)
// 1 Kachel = 1,0 × 1,0 Welt-Einheit auf der Bodenebene (Y = 0).
// Kamera schaut aus (+X, +Y, +Z) Richtung (-1, -y, -1), sodass:
//   - (0, 0) hinten/oben liegt (Chalet, Bergkulisse)
//   - +gx nach rechts-vorn und +gy nach links-vorn läuft (Zufahrt vorn)
// ============================================================================
import * as THREE from 'three';

export const TILE_SIZE = 1;
export const ISO_AZIMUTH_RAD = Math.PI / 4; // 45° echte Isometrie
export const ISO_ELEVATION_RAD = THREE.MathUtils.degToRad(32); // Warmer Hay-Day-Blickwinkel

export interface WorldPoint2D {
  readonly x: number;
  readonly z: number;
}

/** Wandelt Raster-Ursprung (gx, gy) + Größe (w × h) exakt in die Bodenmitte (x, z) um. */
export function gridCenterToWorld(gx: number, gy: number, w = 1, h = 1): WorldPoint2D {
  return {
    x: (gx + w / 2) * TILE_SIZE,
    z: (gy + h / 2) * TILE_SIZE
  };
}

/** Wandelt eine Weltkoordinate (x, z) zurück in die zugehörige Kachel (gx, gy). */
export function worldToGrid(x: number, z: number): { gx: number; gy: number } {
  return {
    gx: Math.floor(x / TILE_SIZE),
    gy: Math.floor(z / TILE_SIZE)
  };
}
