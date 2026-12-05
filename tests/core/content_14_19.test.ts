import { describe, expect, it } from 'vitest';
import {
  advanceTime, applyCommand, CONTENT, createNewGame, makeableItems, sledDogBonusFactor, sledDogTipCoins
} from '../../src/core';

function stateAtLevel(level: number, t0 = 1_700_000_000_000) {
  const xp = CONTENT.levels.find((l) => l.level === level)?.xpNeeded ?? 0;
  return {
    ...createNewGame(t0),
    level,
    xp,
    coins: 50_000,
    storage: { silo: 500, barn: 500 }
  };
}

function withAllStationsAndPens(base: ReturnType<typeof stateAtLevel>, t0 = 1_700_000_000_000) {
  const existingTypes = new Set(base.objects.map((o) => o.type));
  const extraStations = Object.keys(CONTENT.stations)
    .filter((st) => !existingTypes.has(st))
    .map((st, idx) => ({
      id: `st_${st}`,
      kind: 'station' as const,
      type: st,
      gx: -10 + (idx % 6) * 3,
      gy: 10 + Math.floor(idx / 6) * 3,
      wrapped: false,
      queue: [],
      ready: [],
      craftedCount: 0
    }));
  const extraPens = Object.entries(CONTENT.pens)
    .filter(([penType]) => !existingTypes.has(penType))
    .map(([penType, def], idx) => ({
      id: `pen_${penType}`,
      kind: 'pen' as const,
      type: penType,
      gx: 10,
      gy: -10 + idx * 4,
      animals: [{
        id: `ani_${def.animal}`,
        nick: `${def.animal} 1`,
        state: 'ready' as const,
        readyAt: t0,
        lastPet: 0
      }]
    }));
  return {
    ...base,
    objects: [...base.objects, ...extraStations, ...extraPens]
  };
}

describe('Inhalte Stufe 14–19 (Baustein 20 & 21)', () => {
  it('Stufe 14: Winterbienen & Kerzenzieherei sind korrekt verdrahtet', () => {
    const bee = CONTENT.animals.bee!;
    const beePen = CONTENT.pens.bee_pen!;
    const beeSize = CONTENT.sizes.bee_pen!;
    const candleWorkshop = CONTENT.stations.candle_workshop!;

    expect(bee.unlockLevel).toBe(14);
    expect(bee.produceItem).toBe('honeycomb');
    expect(candleWorkshop.unlockLevel).toBe(14);
    expect(candleWorkshop.recipes).toEqual(['advent_candle', 'honey_candle']);

    const s14 = withAllStationsAndPens(stateAtLevel(14));
    const items = makeableItems(s14);
    for (const r of candleWorkshop.recipes) expect(items.has(r), r).toBe(true);

    expect(beeSize.w).toBe(3);
    expect(beeSize.h).toBe(3);
    expect(beePen.levels[0]).toBe(14);
  });

  it('Stufe 15 & 16: Orangen, Schokolade, Dekos & Nordhang-Stufen stimmen', () => {
    const oranges = CONTENT.items.oranges!;
    const choco = CONTENT.stations.chocolate_factory!;
    expect(oranges.unlockLevel).toBe(15);
    expect(oranges.growTime ?? 0).toBeGreaterThan(0);
    expect(choco.unlockLevel).toBe(15);
    expect(choco.recipes).toEqual(['orange_chocolate', 'pralines', 'choco_santa']);

    const items15 = makeableItems(withAllStationsAndPens(stateAtLevel(15)));
    for (const r of choco.recipes) expect(items15.has(r), r).toBe(true);

    expect(CONTENT.decorations.giant_candle!.unlockLevel).toBe(14);
    expect(CONTENT.decorations.nativity_scene!.unlockLevel).toBe(16);

    expect(CONTENT.mine.unlockLevel).toBe(16);
    expect(CONTENT.items.mine_lamp!.category).toBe('material');
    expect(CONTENT.items.mine_lamp!.materialGroup).toBe('mine');
    expect(CONTENT.map.plots.levels['1,0']).toBe(16);
    expect(CONTENT.map.plots.levels['2,0']).toBe(16);
    expect(CONTENT.map.plots.levels['3,0']).toBe(16);
  });

  it('Stufe 17: Wintergewürze & Lebkuchen-Manufaktur werden ab Stufe 17 herstellbar', () => {
    const spices = CONTENT.items.spices!;
    const house = CONTENT.stations.gingerbread_house!;
    expect(spices.unlockLevel).toBe(17);
    expect(spices.growTime ?? 0).toBeGreaterThan(0);
    expect(house.unlockLevel).toBe(17);
    expect(house.recipes).toEqual(['honey_cake', 'printen', 'gingerbread_mansion']);

    const items16 = makeableItems(withAllStationsAndPens(stateAtLevel(16)));
    for (const r of house.recipes) expect(items16.has(r), `Stufe 16 sollte ${r} noch nicht erlauben`).toBe(false);

    const items17 = makeableItems(withAllStationsAndPens(stateAtLevel(17)));
    for (const r of house.recipes) expect(items17.has(r), `Stufe 17 sollte ${r} erlauben`).toBe(true);
  });

  it('Stufe 18: Schlittenhunde bringen +3 % Lieferbonus je Hund (max. +30 %) auf Wunschtafel & Seilbahn', () => {
    const husky = CONTENT.animals.husky!;
    const huskyPen = CONTENT.pens.husky_pen!;
    const huskySize = CONTENT.sizes.husky_pen!;
    expect(husky.unlockLevel).toBe(18);
    expect(husky.produceItem).toBe('sled_charm');
    expect(huskyPen.levels[0]).toBe(18);
    expect(huskySize.w).toBe(4);
    expect(huskySize.h).toBe(4);

    const t0 = 1_700_000_000_000;
    const base = stateAtLevel(18, t0);
    expect(sledDogBonusFactor(base)).toBe(0);
    expect(sledDogTipCoins(base, 100)).toBe(0);

    const mkHuskies = (n: number) => Array.from({ length: n }, (_, i) => ({
      id: `hk_${i}`,
      nick: `Husky ${i + 1}`,
      state: 'ready' as const,
      readyAt: t0,
      lastPet: 0
    }));

    const with3 = {
      ...base,
      objects: [
        ...base.objects,
        { id: 'hp1', kind: 'pen' as const, type: 'husky_pen', gx: 10, gy: 10, animals: mkHuskies(3) }
      ]
    };
    expect(sledDogBonusFactor(with3)).toBeCloseTo(0.09, 6);
    expect(sledDogTipCoins(with3, 100)).toBe(9);
    expect(sledDogTipCoins(with3, 20)).toBe(5); // Mindest-Trinkgeld 5 Taler sobald Bonus aktiv

    const with12Capped = {
      ...base,
      objects: [
        ...base.objects,
        { id: 'hp1', kind: 'pen' as const, type: 'husky_pen', gx: 10, gy: 10, animals: mkHuskies(6) },
        { id: 'hp2', kind: 'pen' as const, type: 'husky_pen', gx: 10, gy: 14, animals: mkHuskies(6) }
      ]
    };
    expect(sledDogBonusFactor(with12Capped)).toBeCloseTo(0.30, 6);

    // Auszahlung auf Wunschtafel-Bestellung (fulfillOrder)
    const orderState = {
      ...with3,
      inventory: { ...with3.inventory, wheat: 10 },
      orders: [{
        id: 'ord_1',
        npc: 'hilde',
        lines: [{ item: 'wheat', qty: 2 }],
        coins: 100,
        xp: 15,
        tier: 'easy' as const,
        availableAt: 0
      }]
    };
    const ordRes = applyCommand(orderState, { type: 'fulfillOrder', orderId: 'ord_1' }, t0 + 100);
    expect(ordRes.ok).toBe(true);
    if (ordRes.ok) {
      expect(ordRes.state.coins - orderState.coins).toBe(109);
    }

    // Auszahlung auf Seilbahn-Kiste (fillGondolaCrate)
    const advGondola = advanceTime({ ...with3, inventory: { ...with3.inventory, wheat: 10 } }, t0 + 200).state;
    const gondolaState = {
      ...advGondola,
      gondola: {
        status: 'docked' as const,
        untilAt: t0 + 600_000,
        bonusClaimed: false,
        deliveries: 0,
        crates: [{ item: 'wheat', qty: 2, coins: 100, xp: 20, filled: false }]
      }
    };
    const crateRes = applyCommand(gondolaState, { type: 'fillGondolaCrate', crateIndex: 0 }, t0 + 300);
    expect(crateRes.ok).toBe(true);
    if (crateRes.ok) {
      expect(crateRes.state.coins - gondolaState.coins).toBe(109);
    }
  });

  it('Stufe 19: Glockengießerei nutzt Stollen-Erze & Glockenturm wird freigeschaltet', () => {
    const foundry = CONTENT.stations.bell_foundry!;
    const bellTower = CONTENT.decorations.bell_tower!;
    expect(foundry.unlockLevel).toBe(19);
    expect(bellTower.unlockLevel).toBe(19);
    expect(foundry.recipes).toEqual(['sleigh_bells', 'little_bell', 'star_lantern']);

    const items19 = makeableItems(withAllStationsAndPens(stateAtLevel(19)));
    for (const id of foundry.recipes) {
      expect(items19.has(id), `${id} herstellbar ab Stufe 19`).toBe(true);
      const inputs = Object.keys(CONTENT.items[id]?.ingredients ?? {});
      const usesMineOre = inputs.some((k) => CONTENT.items[k]?.category === 'ore');
      expect(usesMineOre, `${id} nutzt mindestens 1 Stollen-Erz`).toBe(true);
    }
  });
});
