// ============================================================================
// Unit-Tests: 60-Sekunden-Starthilfe & Wunschtafel-Tab-Badges (Baustein 25)
// ============================================================================
import { describe, expect, it } from 'vitest';
import { advanceTime, applyCommand, createNewGame } from '../../src/core';
import { computeOrderTabBadges } from '../../src/render/ui/hudMenus';
import { computeGuideStep } from '../../src/render/ui/startGuide';

describe('startGuide – computeGuideStep', () => {
  it('führt Erstspieler deterministisch durch Ernte, Ei, Backen & Kapitel-1-Belohnung', () => {
    const t0 = 1_000_000;
    let s = createNewGame(t0, 1);

    // 1. Reife Startfelder -> Ernte
    expect(computeGuideStep(s, t0)).toMatchObject({ step: 1, id: 'harvest', target: 'ripe_field' });

    // Alle 4 Startfelder ernten
    for (const fid of ['f_1', 'f_2', 'f_3', 'f_4']) {
      const r = applyCommand(s, { type: 'harvest', fieldId: fid }, t0);
      expect(r.ok).toBe(true);
      if (r.ok) s = r.state;
    }

    // 2. Erstes Ei im Hühnergehege abholen
    expect(computeGuideStep(s, t0)).toMatchObject({ step: 2, id: 'collect_egg', target: 'pen_chicken' });
    const cRes = applyCommand(s, { type: 'collectPen', penId: 'pen_1' }, t0);
    expect(cRes.ok).toBe(true);
    if (cRes.ok) s = cRes.state;

    // 3. Backstube starten -> warten -> abholen
    expect(computeGuideStep(s, t0)).toMatchObject({ step: 3, id: 'start_bake', target: 'bakery' });
    const bRes = applyCommand(s, { type: 'startProduction', stationId: 'st_bakery', item: 'butterplaetzchen' }, t0);
    expect(bRes.ok).toBe(true);
    if (bRes.ok) s = bRes.state;

    expect(computeGuideStep(s, t0)).toMatchObject({ step: 3, id: 'wait_bake', target: 'bakery' });

    const adv = advanceTime(s, t0 + 180_000);
    s = adv.state;
    expect(computeGuideStep(s, t0 + 180_000)).toMatchObject({ step: 3, id: 'collect_bake', target: 'bakery' });

    const colRes = applyCommand(s, { type: 'collectProduct', stationId: 'st_bakery' }, t0 + 180_000);
    expect(colRes.ok).toBe(true);
    if (colRes.ok) s = colRes.state;

    // 4. Kapitel 1 bereit zum Abholen -> danach Starthilfe erledigt
    expect(computeGuideStep(s, t0 + 180_000)).toMatchObject({ step: 4, id: 'claim_ch1', target: 'open_ziele' });
    const claimRes = applyCommand(s, { type: 'claimGoal', goalId: 'ch_1' }, t0 + 180_000);
    expect(claimRes.ok).toBe(true);
    if (claimRes.ok) s = claimRes.state;

    expect(computeGuideStep(s, t0 + 180_000)).toBeNull();
  });

  it('zeigt Säen- bzw. Wachsen-Hinweis auf leeren/wachsenden Feldern und blendet ab Stufe 3 aus', () => {
    const t0 = 1_000_000;
    const s = createNewGame(t0, 1);
    const emptyState = {
      ...s,
      objects: s.objects.map((o) => (o.kind === 'field' ? { ...o, crop: null } : o))
    };
    expect(computeGuideStep(emptyState, t0)).toMatchObject({ step: 1, id: 'plant', target: 'empty_field' });

    const growingState = {
      ...s,
      objects: s.objects.map((o) => (o.kind === 'field' ? { ...o, crop: 'wheat', plantedAt: t0 } : o))
    };
    expect(computeGuideStep(growingState, t0 + 1_000)).toMatchObject({ step: 1, id: 'wait_crop', target: 'pen_chicken' });

    expect(computeGuideStep({ ...s, level: 3 }, t0)).toBeNull();
  });
});

describe('hudMenus – computeOrderTabBadges', () => {
  it('berechnet fertige Zähler für alle 6 Wunschtafel-Tabs', () => {
    const t0 = 1_000_000;
    const s = createNewGame(t0, 1);
    s.inventory['wheat'] = 10;
    s.orders = [
      { id: 'o1', npc: 'npc_1', lines: [{ item: 'wheat', qty: 2 }], coins: 15, xp: 6, availableAt: t0 - 1000 },
      { id: 'o2', npc: 'npc_1', lines: [{ item: 'wheat', qty: 99 }], coins: 20, xp: 10, availableAt: t0 - 1000 }
    ];
    s.villagerOffer = { npc: 'hilde', item: 'wheat', qty: 1, coins: 12, xp: 5, expiresAt: t0 + 60_000 };
    s.gondola = {
      status: 'docked',
      untilAt: t0 + 60_000,
      bonusClaimed: false,
      deliveries: 0,
      crates: [
        { item: 'wheat', qty: 2, coins: 10, xp: 5, filled: false },
        { item: 'wheat', qty: 2, coins: 10, xp: 5, filled: true },
        { item: 'berries', qty: 99, coins: 10, xp: 5, filled: false }
      ]
    };
    s.fishing = {
      unlockedSpots: 2,
      spots: [
        { id: 1, status: 'ready', readyAt: t0 - 500, catchItem: 'carp_gold', treasure: null },
        { id: 2, status: 'idle', readyAt: 0, catchItem: null, treasure: null }
      ],
      totalCaught: 0,
      treasuresFound: 0
    };
    s.mine = {
      status: 'ready',
      readyAt: t0 - 100,
      pendingLoot: { coal: 2 },
      tripsCompleted: 0,
      totalFinds: 0
    };
    s.festival = {
      cycleIndex: 1,
      cycleStartedAt: t0 - 1000,
      status: 'active',
      stars: 6,
      cycleStars: 6,
      totalStars: 6,
      tasksDone: 0,
      tasks: [
        { id: 'ft1', booth: 'gluhwein', lines: [{ item: 'wheat', qty: 1 }], stars: 3, coins: 15, xp: 10, availableAt: t0 - 100 }
      ],
      claimedRewards: []
    };

    const badges = computeOrderTabBadges(s, t0);
    expect(badges).toEqual({
      auftraege: 2, // 1 Auftrag + 1 Hof-Besucher
      bergbahn: 1,  // 1 befüllbare Kiste
      sternsee: 1,  // 1 Fang bereit
      stollen: 1,   // Lore bereit
      fest: 2,      // 1 Fest-Aufgabe + 1 Belohnung (6 Sterne)
      ziele: 0
    });
  });
});
