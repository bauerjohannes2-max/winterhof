// ============================================================================
// Unit-Tests: Exakte Bildform-Trefferprüfung (Baustein 12, hitTest.ts)
// ============================================================================
import { describe, expect, it } from 'vitest';
import { createNewGame, type MapObject } from '../../src/core';
import { computeDepthOrder, boxesForObjects } from '../../src/render/scene/depth';
import {
  mapSpriteUvToAtlasUv, pickObjectAtWorld, sampleAlphaSheet, type AlphaSampler, type AlphaSheet
} from '../../src/render/scene/hitTest';
import { gridToWorld } from '../../src/render/scene/iso';
import { placement, spriteDefs, spriteFor } from '../../src/render/scene/objects';

describe('hitTest – Atlas-UV-Mapping & Alpha-Maske', () => {
  it('rechnet ungetrimmte Sprite-UVs sauber in Atlas-UVs um', () => {
    const uv = mapSpriteUvToAtlasUv(0.5, 0.25, {
      orig: { width: 100, height: 200 },
      trim: null,
      uvs: { x0: 0.2, y0: 0.1, x1: 0.6, y1: 0.1, x3: 0.2, y3: 0.5 }
    });
    expect(uv).toEqual({ u: 0.4, v: 0.2 });
  });

  it('weist transparente Ränder außerhalb von trim als null zurück', () => {
    const frame = {
      orig: { width: 100, height: 100 },
      trim: { x: 20, y: 20, width: 60, height: 60 },
      uvs: { x0: 0, y0: 0, x1: 1, y1: 0, x3: 0, y3: 1 }
    };
    expect(mapSpriteUvToAtlasUv(0.1, 0.5, frame)).toBeNull();
    const inside = mapSpriteUvToAtlasUv(0.5, 0.5, frame);
    expect(inside?.u).toBeCloseTo(0.5, 5);
    expect(inside?.v).toBeCloseTo(0.5, 5);
  });

  it('unterstützt um 90 Grad gedrehte Atlas-Frames exakt über tex.uvs', () => {
    // Frame ist im Atlas um 90 Grad gedreht (x-Achse des Sprites läuft entlang +V im Atlas)
    const uv = mapSpriteUvToAtlasUv(1, 0, {
      orig: { width: 80, height: 40 },
      trim: null,
      uvs: { x0: 0.5, y0: 0.2, x1: 0.5, y1: 0.6, x3: 0.3, y3: 0.2 }
    });
    expect(uv?.u).toBeCloseTo(0.5, 5);
    expect(uv?.v).toBeCloseTo(0.6, 5);
  });

  it('sampleAlphaSheet prüft exakten Pixel und ±1 Touch-Toleranz', () => {
    const alpha = new Uint8Array(5 * 5);
    alpha[2 * 5 + 2] = 255; // nur Mitte (2, 2) opak
    const sheet: AlphaSheet = { width: 5, height: 5, alpha };
    expect(sampleAlphaSheet(sheet, 0.5, 0.5, 0)).toBe(true);
    expect(sampleAlphaSheet(sheet, 0.3, 0.5, 0)).toBe(false); // Pixel (1, 2)
    expect(sampleAlphaSheet(sheet, 0.3, 0.5, 1)).toBe(true);  // Nachbar von (2, 2)
  });
});

describe('hitTest – Front-to-Back Silhouette, Durchfall & Grundflächen-Fallback', () => {
  const aspect = () => 1;

  it('vorderes Gebäude gewinnt auf opaker Silhouette, transparente Ecke fällt auf Feld dahinter durch', () => {
    const s = createNewGame(1, 1_000_000);
    const objs: MapObject[] = [
      { id: 'f_back', kind: 'field', type: 'field', gx: 2, gy: 3, crop: 'wheat', plantedAt: 1_000_000 },
      { id: 'd_front', kind: 'deco', type: 'lantern', gx: 4, gy: 4 }
    ];
    const depths = computeDepthOrder(boxesForObjects(objs));

    const lKey = spriteFor('lantern')!;
    const lDef = spriteDefs()[lKey]!;
    const lp = placement(objs[1]!);

    // Nur die Mitte (u=0.35..0.65) der Laterne sei opak; die linke Bildecke (u=0.05..0.2) ist transparent
    const sampler: AlphaSampler = (_key, u, v) => u >= 0.35 && u <= 0.65 && v >= 0.1 && v <= 0.95;

    // 1) Treffer exakt auf dem Laternen-Körper → Laterne gewinnt
    const hitLantern = pickObjectAtWorld(lp.ground.x, lp.ground.y - lp.height * (lDef.anchorY - 0.5), objs, depths, sampler, aspect);
    expect(hitLantern?.id).toBe('d_front');

    // 2) Treffer in der transparenten linken Ecke der Laterne über dem Feld dahinter → Feld gewinnt
    const fp = gridToWorld(2.5, 3.5);
    const hitField = pickObjectAtWorld(lp.ground.x - lp.height * 0.35, fp.y, objs, depths, sampler, aspect);
    expect(hitField?.id).toBe('f_back');

    // 3) Probe mit zwei sich überlappenden Dekos: vordere Laterne direkt vor hinterem Schneemann,
    // transparente obere linke Ecke der Laterne fällt auf den Schneemann dahinter durch
    const pair: MapObject[] = [
      { id: 's_back', kind: 'deco', type: 'snowman', gx: 2, gy: 3 },
      { id: 'l_front', kind: 'deco', type: 'lantern', gx: 3, gy: 3 }
    ];
    const pDepths = computeDepthOrder(boxesForObjects(pair));
    const pairSampler: AlphaSampler = (key, u, v) => {
      if (key === lKey) return u >= 0.4 && u <= 0.6 && v >= 0.2 && v <= 0.95;
      return true; // Schneemann hinterhalb ist vollflächig opak
    };
    const lBox = placement(pair[1]!);
    // Punkt links im Laternen-Rechteck (u ≈ 0.18), liegt im Schneemann-Bereich dahinter
    const testPt = { x: lBox.ground.x - lBox.height * 0.32, y: lBox.ground.y - lBox.height * 0.4 };
    const thru = pickObjectAtWorld(testPt.x, testPt.y, pair, pDepths, pairSampler, aspect);
    expect(thru?.id).toBe('s_back');
    void s;
  });

  it('trifft schmalen Laternenmast über Durchgang 2 (Touch-Toleranz)', () => {
    const objs: MapObject[] = [{ id: 'l1', kind: 'deco', type: 'lantern', gx: 4, gy: 4 }];
    const depths = computeDepthOrder(boxesForObjects(objs));
    const sampler: AlphaSampler = (_key, _u, _v, tolerant) => tolerant;
    const p = placement(objs[0]!);
    const hit = pickObjectAtWorld(p.ground.x, p.ground.y - p.height * 0.4, objs, depths, sampler, aspect);
    expect(hit?.id).toBe('l1');
  });

  it('trifft flache Wegplatten (heightTiles === 0) über die exakte Grundflächen-Raute', () => {
    const objs: MapObject[] = [{ id: 'w1', kind: 'deco', type: 'path_snow', gx: 3, gy: 4 }];
    const depths = computeDepthOrder(boxesForObjects(objs));
    const sampler: AlphaSampler = () => false;
    const mid = gridToWorld(3.5, 4.5);
    const hit = pickObjectAtWorld(mid.x, mid.y, objs, depths, sampler, aspect);
    expect(hit?.id).toBe('w1');
  });
});
