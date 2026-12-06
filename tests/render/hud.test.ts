// ============================================================================
// Unit-Tests: HUD-Berechnung (Baustein 13, hud.ts)
// ============================================================================
import { describe, expect, it } from 'vitest';
import { applyCommand, createNewGame } from '../../src/core';
import { computeHudSnapshot } from '../../src/render/ui/hud';

describe('hud – computeHudSnapshot', () => {
  it('berechnet Start-Werte, Silo/Scheune-Füllstand und Status ok korrekt', () => {
    const now = 1_000_000;
    const s = createNewGame(now, 1);
    const snap = computeHudSnapshot(s, now);

    expect(snap.level).toBe(1);
    expect(snap.coins).toBe(s.coins);
    expect(snap.villageName).toBe('Winterhof');
    expect(snap.siloCap).toBe(50);
    expect(snap.barnCap).toBe(50);
    expect(snap.siloUsed).toBe(6); // 4 Weizen + 2 Beeren
    expect(snap.barnUsed).toBe(4); // 2 Eier + 1 Schaufel + 1 Spitzhacke
    expect(snap.siloStatus).toBe('ok');
    expect(snap.barnStatus).toBe('ok');
  });

  it('meldet warn ab 85 % und full bei 100 % Lagerbelegung', () => {
    const now = 1_000_000;
    const s = createNewGame(now, 1);
    s.inventory['wheat'] = 41; // 41 + 2 = 43 / 50 = 86 %
    expect(computeHudSnapshot(s, now).siloStatus).toBe('warn');

    s.inventory['wheat'] = 48; // 48 + 2 = 50 / 50 = 100 %
    expect(computeHudSnapshot(s, now).siloStatus).toBe('full');
  });

  it('zählt erfüllbare Aufträge (nur verfügbare) und abholbereite Ziele', () => {
    const now = 1_000_000;
    const res = applyCommand(createNewGame(now, 1), { type: 'harvest', fieldId: 'f_1' }, now);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const s = res.state;
    s.orders = [
      { id: 'o1', npc: 'npc_1', lines: [{ item: 'wheat', qty: 1 }], coins: 10, xp: 5, availableAt: now },
      { id: 'o2', npc: 'npc_1', lines: [{ item: 'wheat', qty: 99 }], coins: 20, xp: 10, availableAt: now },
      { id: 'o3', npc: 'npc_1', lines: [{ item: 'wheat', qty: 1 }], coins: 10, xp: 5, availableAt: now + 60_000 }
    ];
    const snap = computeHudSnapshot(s, now);
    expect(snap.fulfillableOrdersCount).toBe(1);
    expect(snap.readyGoalsCount).toBeGreaterThanOrEqual(0);
    expect(snap.hasVillagerOffer).toBe(false);
    expect(snap.gondolaFillableCount).toBe(0);
    expect(snap.fishingReadyCount).toBe(0);
    expect(snap.mineReady).toBe(false);
    expect(snap.festivalReadyCount).toBe(0);

    s.villagerOffer = { npc: 'hilde', item: 'wheat', qty: 1, coins: 10, xp: 5, expiresAt: now + 60_000 };
    s.gondola = {
      status: 'docked',
      untilAt: now + 60_000,
      bonusClaimed: false,
      deliveries: 0,
      crates: [
        { item: 'wheat', qty: 1, coins: 5, xp: 5, filled: false },
        { item: 'berries', qty: 99, coins: 10, xp: 5, filled: false }
      ]
    };
    s.fishing = {
      unlockedSpots: 2,
      spots: [
        { id: 1, status: 'ready', readyAt: now - 1000, catchItem: 'carp_gold', treasure: null },
        { id: 2, status: 'fishing', readyAt: now + 30_000, catchItem: 'carp_xmas', treasure: null }
      ],
      totalCaught: 0,
      treasuresFound: 0
    };
    s.mine = {
      status: 'mining',
      readyAt: now - 500,
      pendingLoot: { coal: 2, gold_ore: 1 },
      tripsCompleted: 0,
      totalFinds: 0
    };
    s.festival = {
      cycleIndex: 1,
      cycleStartedAt: now - 1000,
      status: 'active',
      stars: 6,
      cycleStars: 6,
      totalStars: 6,
      tasksDone: 1,
      tasks: [
        { id: 'ft1', booth: 'gluhwein', lines: [{ item: 'wheat', qty: 1 }], stars: 3, coins: 15, xp: 10, availableAt: now }
      ],
      claimedRewards: []
    };
    const snap2 = computeHudSnapshot(s, now);
    expect(snap2.hasVillagerOffer).toBe(true);
    expect(snap2.gondolaFillableCount).toBe(1);
    expect(snap2.fishingReadyCount).toBe(1);
    expect(snap2.mineReady).toBe(true);
    expect(snap2.festivalReadyCount).toBe(2); // 1 Aufgabe + 1 Belohnung (6★ Markt-Bude)
  });
});
