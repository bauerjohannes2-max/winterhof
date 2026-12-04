// ============================================================================
// Unit-Tests: Platzier-Logik & Verschieben (Baustein 12, placement.ts)
// ============================================================================
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core';
import {
  findNearestValidTile, gridForWorldCenter, isMovableObject, placementReasonText, validateFootprint
} from '../../src/render/scene/placement';
import { gridToWorld } from '../../src/render/scene/iso';

describe('placement – Beweglichkeit, Kern-Validierung & freie Kachelsuche', () => {
  it('erlaubt Bewegen von Chalet/Bäckerei/Gehege/Feld/Deko, sperrt feste Stationen & Hindernisse', () => {
    const s = createNewGame(1, 1_000_000);
    const find = (type: string) => s.objects.find((o) => o.type === type)!;

    expect(isMovableObject(find('chalet'))).toBe(true);
    expect(isMovableObject(find('bakery'))).toBe(true);
    expect(isMovableObject(find('chicken_pen'))).toBe(true);
    expect(isMovableObject(find('field'))).toBe(true);
    expect(isMovableObject(find('lantern'))).toBe(true);

    for (const fixed of ['sleigh', 'wishlistBoard', 'farmStand', 'mailbox', 'dailyChest']) {
      expect(isMovableObject(find(fixed))).toBe(false);
    }
    const obs = s.objects.find((o) => o.kind === 'obstacle')!;
    expect(isMovableObject(obs)).toBe(false);
  });

  it('validateFootprint prüft frei, belegt (inkl. Teilkacheln), eigene Altposition, Weg und fremdes Land', () => {
    const s = createNewGame(1, 1_000_000);
    // Alle eigenen Hindernisse entfernen, damit auf Startland klare freie Flächen vorliegen
    s.objects = s.objects.filter((o) => o.kind !== 'obstacle');

    const bakery = s.objects.find((o) => o.type === 'bakery')!;
    // 1. Eigene Altposition mit ignoreId ist gültig
    expect(validateFootprint(s, bakery.gx, bakery.gy, 2, 2, bakery.id)).toEqual({ ok: true, blockedCells: [] });

    // 2. Auf das Chalet (1..4, 1..4) schieben → occupied mit exakten Teilkacheln
    const onChalet = validateFootprint(s, 3, 2, 2, 2, bakery.id);
    expect(onChalet.ok).toBe(false);
    expect(onChalet.reason).toBe('occupied');
    expect(onChalet.blockedCells.length).toBeGreaterThan(0);
    expect(onChalet.blockedCells.some((c) => c.dx === 0 && c.dy === 0)).toBe(true);

    // 3. Auf den Hofplatz/Zufahrt (gy=9, gx=6) schieben → terrain
    const onRoad = validateFootprint(s, 6, 9, 1, 1, null);
    expect(onRoad.ok).toBe(false);
    expect(onRoad.reason).toBe('terrain');
    expect(placementReasonText('terrain')).toContain('Weg');

    // 4. Auf fremdes Land (-5, -5) schieben → locked
    const onLocked = validateFootprint(s, -5, -5, 1, 1, null);
    expect(onLocked.ok).toBe(false);
    expect(onLocked.reason).toBe('locked');
  });

  it('gridForWorldCenter und findNearestValidTile finden zuverlässig freie Plätze', () => {
    const s = createNewGame(1, 1_000_000);
    const mid = gridToWorld(4, 4);
    expect(gridForWorldCenter(mid.x, mid.y, 2, 2)).toEqual({ gx: 3, gy: 3 });

    const free2x2 = findNearestValidTile(s, 2, 2, 2, 2);
    expect(free2x2).not.toBeNull();
    if (free2x2) {
      expect(validateFootprint(s, free2x2.gx, free2x2.gy, 2, 2).ok).toBe(true);
    }

    const free1x1 = findNearestValidTile(s, 1, 1, 1, 1);
    expect(free1x1).not.toBeNull();
    if (free1x1) {
      expect(validateFootprint(s, free1x1.gx, free1x1.gy, 1, 1).ok).toBe(true);
    }
  });
});
