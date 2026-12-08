import { describe, expect, it } from 'vitest';
import { Camera3DModel } from '../../src/render/camera/camera3d';
import { gridCenterToWorld, worldToGrid } from '../../src/render/world/coords';

describe('3D-Koordinaten & Iso-Kamera (Baustein 3D-1)', () => {
  it('rechnet Kachel-Mittelpunkte exakt um', () => {
    expect(gridCenterToWorld(3, 5, 1, 1)).toEqual({ x: 3.5, z: 5.5 });
    expect(gridCenterToWorld(1, 1, 3, 3)).toEqual({ x: 2.5, z: 2.5 });
    expect(worldToGrid(3.8, 5.1)).toEqual({ gx: 3, gy: 5 });
  });

  it('begrenzt den Zoom sauber auf minTiles..maxTiles', () => {
    const cam = new Camera3DModel(5, 5, 13.5);
    expect(cam.clampZoom(1)).toBe(cam.minTiles);
    expect(cam.clampZoom(99)).toBe(cam.maxTiles);
  });

  it('bewegt die Welt beim Ziehen 1:1 mit dem Finger und hält den Bodenpunkt beim Zoom stabil', () => {
    const cam = new Camera3DModel(5, 5, 13.5);
    const vp = { width: 1280, height: 720 };
    const aspect = vp.width / vp.height;

    // Nach rechts ziehen: Bodenpunkt unter Target wandert im Weltbild nach rechts, also bewegt sich Target nach links (-X, +Z)
    const dRight = cam.screenDeltaToWorldDelta(100, 0, vp);
    expect(dRight.dx).toBeLessThan(0);
    expect(dRight.dz).toBeGreaterThan(0);

    // Nach unten ziehen: Target bewegt sich nach oben auf dem Bildschirm (-X, -Z)
    const dDown = cam.screenDeltaToWorldDelta(0, 100, vp);
    expect(dDown.dx).toBeLessThan(0);
    expect(dDown.dz).toBeLessThan(0);

    // Zoom-zum-Zeiger: Bodenpunkt unter (ndcX=0.4, ndcY=-0.2) bleibt stabil
    const before = cam.ndcToGround(0.4, -0.2, aspect);
    cam.zoomAt(0.7, 0.4, -0.2, aspect);
    const after = cam.ndcToGround(0.4, -0.2, aspect);
    expect(after.x).toBeCloseTo(before.x, 4);
    expect(after.z).toBeCloseTo(before.z, 4);
  });

  it('federt außerhalb der Grenzen per step() weich in den gültigen Bereich zurück', () => {
    const cam = new Camera3DModel(30, -20, 13.5);
    for (let i = 0; i < 60; i++) cam.step(0.03, false);
    expect(cam.targetX).toBeLessThanOrEqual(cam.bounds.maxX + 0.05);
    expect(cam.targetZ).toBeGreaterThanOrEqual(cam.bounds.minZ - 0.05);
  });
});
