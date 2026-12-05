import { describe, expect, it } from 'vitest';
import {
  advanceTime, applyCommand, CONTENT, createNewGame, deserialize, gondolaFilledCount, isGondolaFull, serialize
} from '../../src/core';

describe('Bergbahn-Lieferungen (Stufe 9)', () => {
  it('ist unter Stufe 9 gesperrt und erscheint automatisch ab Stufe 9', () => {
    const t0 = 1_700_000_000_000;
    const s1 = createNewGame(t0);
    expect(s1.gondola).toBeNull();

    const locked = applyCommand(s1, { type: 'launchGondola' }, t0 + 1000);
    expect(locked.ok).toBe(false);
    if (!locked.ok) expect(locked.error.code).toBe('locked');

    const lv9Xp = CONTENT.levels.find((l) => l.level === CONTENT.gondola.unlockLevel)!.xpNeeded;
    const s9 = { ...s1, level: CONTENT.gondola.unlockLevel, xp: lv9Xp };
    const adv = advanceTime(s9, t0 + 1000);
    expect(adv.state.gondola?.status).toBe('docked');
    expect(adv.state.gondola?.crates.length).toBe(CONTENT.gondola.crates);
    expect(adv.events.some((e) => e.type === 'gondolaArrived')).toBe(true);
  });

  it('belohnt jede Kiste sofort und vergibt bei 6/6 volle Bonus-Baumaterialien', () => {
    const t0 = 1_700_000_000_000;
    const lv9Xp = CONTENT.levels.find((l) => l.level === CONTENT.gondola.unlockLevel)!.xpNeeded;
    let state = advanceTime({ ...createNewGame(t0), level: 9, xp: lv9Xp, storage: { silo: 300, barn: 300 } }, t0 + 1000).state;

    // Lager fuer alle 6 Kisten befuellen
    for (const c of state.gondola!.crates) {
      state.inventory[c.item] = (state.inventory[c.item] ?? 0) + c.qty + 2;
    }

    const startCoins = state.coins;
    const startXp = state.xp;
    for (let i = 0; i < state.gondola!.crates.length; i++) {
      const res = applyCommand(state, { type: 'fillGondolaCrate', crateIndex: i }, t0 + 2000 + i * 100);
      expect(res.ok).toBe(true);
      if (res.ok) state = res.state;
    }

    expect(gondolaFilledCount(state.gondola)).toBe(6);
    expect(isGondolaFull(state.gondola)).toBe(true);
    expect(state.coins).toBeGreaterThan(startCoins);
    expect(state.xp).toBeGreaterThan(startXp);
    expect(state.stats.gondolaCrates).toBe(6);

    const launch = applyCommand(state, { type: 'launchGondola' }, t0 + 5000);
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;

    const bonusEv = launch.events.find((e) => e.type === 'gondolaBonusClaimed');
    expect(bonusEv).toBeDefined();
    if (bonusEv && bonusEv.type === 'gondolaBonusClaimed') {
      const totalMats = Object.values(bonusEv.items).reduce((a, b) => a + b, 0);
      expect(totalMats).toBeGreaterThanOrEqual(CONTENT.gondola.bonusMaterialsMin);
      expect(totalMats).toBeLessThanOrEqual(CONTENT.gondola.bonusMaterialsMax);
      expect(bonusEv.xp).toBe(CONTENT.gondola.bonusXp);
    }
    expect(launch.state.gondola?.status).toBe('away');
    expect(launch.state.gondola?.deliveries).toBe(1);
    expect(launch.state.stats.gondolaSent).toBe(1);
  });

  it('laesst unvollstaendige Gondel ohne Bonus abfahren und kehrt nach Abklingzeit frisch zurueck', () => {
    const t0 = 1_700_000_000_000;
    const lv9Xp = CONTENT.levels.find((l) => l.level === CONTENT.gondola.unlockLevel)!.xpNeeded;
    const docked = advanceTime({ ...createNewGame(t0), level: 9, xp: lv9Xp }, t0 + 1000).state;

    const launch = applyCommand(docked, { type: 'launchGondola' }, t0 + 2000);
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    expect(launch.events.some((e) => e.type === 'gondolaBonusClaimed')).toBe(false);
    expect(launch.state.gondola?.status).toBe('away');

    const backAt = launch.state.gondola!.untilAt + 500;
    const returned = advanceTime(launch.state, backAt);
    expect(returned.state.gondola?.status).toBe('docked');
    expect(returned.state.gondola?.crates.every((c) => !c.filled)).toBe(true);
    expect(returned.events.some((e) => e.type === 'gondolaArrived')).toBe(true);
  });

  it('wechselt nach abgelaufenem Zeitfenster auf away und nach weiterer Stunde auf docked', () => {
    const t0 = 1_700_000_000_000;
    const lv9Xp = CONTENT.levels.find((l) => l.level === CONTENT.gondola.unlockLevel)!.xpNeeded;
    const docked = advanceTime({ ...createNewGame(t0), level: 9, xp: lv9Xp }, t0 + 1000).state;
    const expireAt = docked.gondola!.untilAt;

    const awayStep = advanceTime(docked, expireAt + 10);
    expect(awayStep.state.gondola?.status).toBe('away');

    const freshStep = advanceTime(docked, expireAt + CONTENT.gondola.cooldownSeconds * 1000 + 10);
    expect(freshStep.state.gondola?.status).toBe('docked');
  });

  it('bleibt abwaertskompatibel beim Laden alter v10-Spielstaende ohne gondola-Feld', () => {
    const t0 = 1_700_000_000_000;
    const s = createNewGame(t0);
    const rawObj = JSON.parse(serialize(s)) as Record<string, unknown>;
    delete rawObj.gondola;
    const rep = deserialize(JSON.stringify(rawObj), t0 + 500);
    expect(rep.source).toBe('current');
    expect(rep.state.gondola).toBeNull();
  });
});
