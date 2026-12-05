import { describe, expect, it } from 'vitest';
import {
  advanceTime, applyCommand, CONTENT, createNewGame, deserialize, fishingReadyCount, serialize
} from '../../src/core';

describe('Eisfischen am Sternsee (Stufe 13)', () => {
  it('ist unter Stufe 13 gesperrt und schaltet sich ab Stufe 13 automatisch frei', () => {
    const t0 = 1_700_000_000_000;
    const s1 = createNewGame(t0);
    expect(s1.fishing).toBeNull();

    const locked = applyCommand(s1, { type: 'castFishingLine', spotId: 1 }, t0 + 1000);
    expect(locked.ok).toBe(false);
    if (!locked.ok) expect(locked.error.code).toBe('locked');

    const lv13Xp = CONTENT.levels.find((l) => l.level === CONTENT.fishing.unlockLevel)!.xpNeeded;
    const adv = advanceTime({ ...s1, level: 13, xp: lv13Xp }, t0 + 1000);
    expect(adv.state.fishing?.unlockedSpots).toBe(CONTENT.fishing.startSpots);
    expect(adv.state.fishing?.spots.length).toBe(CONTENT.fishing.startSpots);
    expect(fishingReadyCount(adv.state.fishing, t0 + 1000)).toBe(0);
  });

  it('verbraucht Teigkoeder, reift per advanceTime und holt Fang + XP sauber ein', () => {
    const t0 = 1_700_000_000_000;
    const lv13Xp = CONTENT.levels.find((l) => l.level === CONTENT.fishing.unlockLevel)!.xpNeeded;
    let state = advanceTime({
      ...createNewGame(t0),
      level: 13,
      xp: lv13Xp,
      storage: { silo: 200, barn: 200 }
    }, t0 + 500).state;
    state.inventory.wheat = 10;
    state.inventory.egg = 5;

    const cast = applyCommand(state, { type: 'castFishingLine', spotId: 1 }, t0 + 1000);
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;
    state = cast.state;
    expect(state.inventory.wheat).toBe(10 - (CONTENT.fishing.baitIngredients.wheat ?? 0));
    expect(state.inventory.egg).toBe(5 - (CONTENT.fishing.baitIngredients.egg ?? 0));
    expect(state.fishing?.spots[0]?.status).toBe('fishing');

    const readyAt = state.fishing!.spots[0]!.readyAt;
    const adv = advanceTime(state, readyAt + 10);
    expect(adv.state.fishing?.spots[0]?.status).toBe('ready');
    expect(fishingReadyCount(adv.state.fishing, readyAt + 10)).toBe(1);

    const startXp = adv.state.xp;
    const collect = applyCommand(adv.state, { type: 'collectFishingSpot', spotId: 1 }, readyAt + 500);
    expect(collect.ok).toBe(true);
    if (!collect.ok) return;
    const fishEv = collect.events.find((e) => e.type === 'fishCaught');
    expect(fishEv).toBeDefined();
    if (fishEv && fishEv.type === 'fishCaught') {
      expect(collect.state.inventory[fishEv.item]).toBeGreaterThanOrEqual(1);
    }
    expect(collect.state.fishing?.totalCaught).toBe(1);
    expect(collect.state.stats.fishCaught).toBe(1);
    expect(collect.state.xp).toBeGreaterThan(startXp);
    expect(collect.state.fishing?.spots[0]?.status).toBe('idle');
  });

  it('verbucht Schatzfunde (Muenzen, XP, Bonus-Material) und blockiert Fang nicht bei knappem Restplatz', () => {
    const t0 = 1_700_000_000_000;
    const lv13Xp = CONTENT.levels.find((l) => l.level === CONTENT.fishing.unlockLevel)!.xpNeeded;
    const base = advanceTime({ ...createNewGame(t0), level: 13, xp: lv13Xp }, t0 + 500).state;
    base.fishing!.spots[0] = {
      id: 1,
      status: 'ready',
      readyAt: t0,
      catchItem: 'carp_gold',
      treasure: { kind: 'lost_gift', coins: 90, xp: 30, item: 'shingle' }
    };

    // Fall A: genau 1 Scheunenplatz frei -> Fisch passt, Bonusmaterial wird ohne Fehler uebersprungen
    const oneLeft = structuredClone(base);
    oneLeft.storage.barn = 5;
    oneLeft.inventory = { egg: 4 }; // 4/5 belegt = genau 1 Platz frei
    const c1 = applyCommand(oneLeft, { type: 'collectFishingSpot', spotId: 1 }, t0 + 1000);
    expect(c1.ok).toBe(true);
    if (c1.ok) {
      expect(c1.state.inventory.carp_gold).toBe(1);
      expect(c1.state.coins).toBe(base.coins + 90);
      expect(c1.state.fishing?.treasuresFound).toBe(1);
    }

    // Fall B: Scheune komplett voll -> sauberer storage_full-Fehler ohne Verlust
    const full = structuredClone(base);
    full.storage.barn = 4;
    full.inventory = { egg: 4 };
    const c2 = applyCommand(full, { type: 'collectFishingSpot', spotId: 1 }, t0 + 1000);
    expect(c2.ok).toBe(false);
    if (!c2.ok) expect(c2.error.code).toBe('storage_full');
  });

  it('bohrt neue Eisloecher mit Eisbohrer oder Muenzen bis maxSpots', () => {
    const t0 = 1_700_000_000_000;
    const lv13Xp = CONTENT.levels.find((l) => l.level === CONTENT.fishing.unlockLevel)!.xpNeeded;
    let state = advanceTime({ ...createNewGame(t0), level: 13, xp: lv13Xp, coins: 2000 }, t0 + 500).state;
    state.inventory.ice_auger = 1;

    const u1 = applyCommand(state, { type: 'unlockFishingSpot' }, t0 + 1000);
    expect(u1.ok).toBe(true);
    if (!u1.ok) return;
    state = u1.state;
    expect(state.inventory.ice_auger).toBeUndefined();
    expect(state.fishing?.unlockedSpots).toBe(3);

    while ((state.fishing?.unlockedSpots ?? 0) < CONTENT.fishing.maxSpots) {
      const next = applyCommand(state, { type: 'unlockFishingSpot', buyTool: true }, t0 + 2000);
      expect(next.ok).toBe(true);
      if (!next.ok) break;
      state = next.state;
    }
    expect(state.fishing?.unlockedSpots).toBe(CONTENT.fishing.maxSpots);

    const overLimit = applyCommand(state, { type: 'unlockFishingSpot', buyTool: true }, t0 + 3000);
    expect(overLimit.ok).toBe(false);
    if (!overLimit.ok) expect(overLimit.error.code).toBe('limit');
  });

  it('bleibt abwaertskompatibel beim Laden alter v10-Spielstaende ohne fishing-Feld', () => {
    const t0 = 1_700_000_000_000;
    const rawObj = JSON.parse(serialize(createNewGame(t0))) as Record<string, unknown>;
    delete rawObj.fishing;
    const rep = deserialize(JSON.stringify(rawObj), t0 + 500);
    expect(rep.source).toBe('current');
    expect(rep.state.fishing).toBeNull();
  });
});
