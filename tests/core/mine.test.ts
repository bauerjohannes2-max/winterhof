import { describe, expect, it } from 'vitest';
import {
  advanceTime, applyCommand, CONTENT, createNewGame, deserialize, isMineReady, mineMissingCost, serialize, toolPrice
} from '../../src/core';

describe('Schneestollen (Stufe 16)', () => {
  it('ist unter Stufe 16 gesperrt und schaltet sich ab Stufe 16 automatisch frei', () => {
    const t0 = 1_700_000_000_000;
    const s1 = createNewGame(t0);
    expect(s1.mine).toBeNull();

    const locked = applyCommand(s1, { type: 'startMineTrip' }, t0 + 1000);
    expect(locked.ok).toBe(false);
    if (!locked.ok) expect(locked.error.code).toBe('locked');

    const lv16Xp = CONTENT.levels.find((l) => l.level === CONTENT.mine.unlockLevel)!.xpNeeded;
    const adv = advanceTime({ ...s1, level: 16, xp: lv16Xp }, t0 + 1000);
    expect(adv.state.mine?.status).toBe('idle');
    expect(isMineReady(adv.state.mine, t0 + 1000)).toBe(false);
  });

  it('startet mit Spitzhacke + Grubenlampe, reift ueber advanceTime und liefert 3–5 Erze + XP', () => {
    const t0 = 1_700_000_000_000;
    const lv16Xp = CONTENT.levels.find((l) => l.level === CONTENT.mine.unlockLevel)!.xpNeeded;
    let state = advanceTime({
      ...createNewGame(t0),
      level: 16,
      xp: lv16Xp,
      storage: { silo: 200, barn: 200 }
    }, t0 + 500).state;
    state.inventory.pickaxe = 2;
    state.inventory.mine_lamp = 1;

    const start = applyCommand(state, { type: 'startMineTrip' }, t0 + 1000);
    expect(start.ok).toBe(true);
    if (!start.ok) return;
    state = start.state;
    expect(state.inventory.pickaxe).toBe(1);
    expect(state.inventory.mine_lamp).toBeUndefined();
    expect(state.mine?.status).toBe('mining');

    const totalPending = Object.values(state.mine?.pendingLoot ?? {}).reduce((a, b) => a + b, 0);
    expect(totalPending).toBeGreaterThanOrEqual(CONTENT.mine.minFinds);
    expect(totalPending).toBeLessThanOrEqual(CONTENT.mine.maxFinds);

    const notYet = applyCommand(state, { type: 'collectMineTrip' }, t0 + 2000);
    expect(notYet.ok).toBe(false);
    if (!notYet.ok) expect(notYet.error.code).toBe('not_ready');

    const readyAt = state.mine!.readyAt;
    const adv = advanceTime(state, readyAt + 10);
    expect(adv.state.mine?.status).toBe('ready');
    expect(isMineReady(adv.state.mine, readyAt + 10)).toBe(true);

    const xpBefore = adv.state.xp;
    const collect = applyCommand(adv.state, { type: 'collectMineTrip' }, readyAt + 100);
    expect(collect.ok).toBe(true);
    if (!collect.ok) return;
    expect(collect.state.mine?.status).toBe('idle');
    expect(collect.state.mine?.tripsCompleted).toBe(1);
    expect(collect.state.mine?.totalFinds).toBe(totalPending);
    expect(collect.state.stats.mineTrips).toBe(1);
    expect(collect.state.xp).toBeGreaterThan(xpBefore);
  });

  it('unterstuetzt Sofortkauf fehlender Ausruestung ohne Reste im Lager', () => {
    const t0 = 1_700_000_000_000;
    const lv16Xp = CONTENT.levels.find((l) => l.level === CONTENT.mine.unlockLevel)!.xpNeeded;
    const state = advanceTime({
      ...createNewGame(t0),
      level: 16,
      xp: lv16Xp,
      coins: 2000,
      inventory: { pickaxe: 0, mine_lamp: 0 }
    }, t0 + 500).state;

    const cost = mineMissingCost(state);
    expect(cost.missing).toEqual({ pickaxe: 1, mine_lamp: 1 });
    expect(cost.coins).toBe(toolPrice(16) + CONTENT.mine.instantLampCoins);

    const failMissing = applyCommand(state, { type: 'startMineTrip' }, t0 + 1000);
    expect(failMissing.ok).toBe(false);
    if (!failMissing.ok) expect(failMissing.error.code).toBe('missing_items');

    const buyRun = applyCommand(state, { type: 'startMineTrip', buyMissing: true }, t0 + 1000);
    expect(buyRun.ok).toBe(true);
    if (!buyRun.ok) return;
    expect(buyRun.state.coins).toBe(2000 - cost.coins);
    expect(buyRun.state.inventory.pickaxe).toBeUndefined();
    expect(buyRun.state.inventory.mine_lamp).toBeUndefined();
  });

  it('schuetzt bei voller Scheune vor Fundverlust', () => {
    const t0 = 1_700_000_000_000;
    const lv16Xp = CONTENT.levels.find((l) => l.level === CONTENT.mine.unlockLevel)!.xpNeeded;
    const state = advanceTime({
      ...createNewGame(t0),
      level: 16,
      xp: lv16Xp,
      storage: { silo: 50, barn: 4 },
      inventory: { egg: 4 }
    }, t0 + 500).state;
    state.mine = {
      status: 'ready',
      readyAt: t0,
      pendingLoot: { coal: 2, silver_ore: 1 },
      tripsCompleted: 0,
      totalFinds: 0
    };

    const res = applyCommand(state, { type: 'collectMineTrip' }, t0 + 1000);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('storage_full');
    expect(state.mine?.status).toBe('ready');
  });

  it('bleibt abwaertskompatibel beim Laden alter v10-Spielstaende ohne mine-Feld', () => {
    const t0 = 1_700_000_000_000;
    const rawObj = JSON.parse(serialize(createNewGame(t0))) as Record<string, unknown>;
    delete rawObj.mine;
    const rep = deserialize(JSON.stringify(rawObj), t0 + 500);
    expect(rep.source).toBe('current');
    expect(rep.state.mine).toBeNull();
  });
});
