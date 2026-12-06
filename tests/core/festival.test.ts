import { describe, expect, it } from 'vitest';
import {
  advanceTime, applyCommand, CONTENT, createNewGame, deserialize,
  festivalClaimableCount, festivalFulfillableCount, serialize
} from '../../src/core';

function stage20(t0 = 1_700_000_000_000) {
  const s = createNewGame(t0);
  s.level = 20;
  s.xp = CONTENT.levels.find((l) => l.level === 20)?.xpNeeded ?? 93_670;
  s.coins = 50_000;
  s.storage = { silo: 500, barn: 500 };
  s.inventory = {
    ...s.inventory,
    wheat: 40,
    berries: 30,
    egg: 20,
    wool: 15,
    butterplaetzchen: 10,
    starmilk: 10,
    winter_tea: 10
  };
  return advanceTime(s, t0).state;
}

describe('Weihnachtsmarkt-Fest (Stufe 20, Baustein 22)', () => {
  it('startet bei Erreichen von Stufe 20 sofort aktiv und wechselt im 7-Tage-Zyklus zwischen aktiv und Pause', () => {
    const t0 = 1_700_000_000_000;
    const s = stage20(t0);
    expect(s.festival).not.toBeNull();
    expect(s.festival!.status).toBe('active');
    expect(s.festival!.cycleIndex).toBe(1);
    expect(s.festival!.tasks).toHaveLength(CONTENT.festival.taskSlots);

    // Nach 3 Tagen + 1 s wechselt das Fest in den Countdown bis zur naechsten Woche
    const pauseTime = t0 + CONTENT.festival.activeSeconds * 1000 + 1000;
    const paused = advanceTime(s, pauseTime).state;
    expect(paused.festival!.status).toBe('countdown');

    // Nach 7 Tagen (+ 1 s) beginnt Zyklus 2 automatisch mit frischen 4 Aufgaben
    const cycle2Time = t0 + CONTENT.festival.cycleSeconds * 1000 + 1000;
    const nextCycle = advanceTime(paused, cycle2Time).state;
    expect(nextCycle.festival!.status).toBe('active');
    expect(nextCycle.festival!.cycleIndex).toBe(2);
    expect(nextCycle.festival!.cycleStars).toBe(0);
    expect(nextCycle.festival!.tasks).toHaveLength(CONTENT.festival.taskSlots);
  });

  it('Aufgabe liefern vergibt Fest-Sterne, Muenzen (inkl. Schlittenhunde-Bonus) & XP und erzeugt eine neue Aufgabe', () => {
    const t0 = 1_700_000_000_000;
    let s = stage20(t0);
    // 2 Huskies fuer +6 % Trinkgeld ins Start-Gehege packen
    s.objects.push({
      id: 'pen_h1',
      kind: 'pen',
      type: 'husky_pen',
      gx: 11,
      gy: 11,
      animals: [
        { id: 'h1', nick: 'A', state: 'hungry', readyAt: t0, lastPet: 0 },
        { id: 'h2', nick: 'B', state: 'hungry', readyAt: t0, lastPet: 0 }
      ]
    });
    // Task 0 sicher erfuellbar machen
    const task = s.festival!.tasks[0]!;
    for (const l of task.lines) s.inventory[l.item] = 30;
    expect(festivalFulfillableCount(s, t0)).toBeGreaterThanOrEqual(1);

    const coinsBefore = s.coins;
    const res = applyCommand(s, { type: 'fulfillFestivalTask', taskId: task.id }, t0 + 1000);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    s = res.state;
    expect(s.festival!.stars).toBe(task.stars);
    expect(s.festival!.tasksDone).toBe(1);
    expect(s.stats.festivalTasks).toBe(1);
    expect(s.coins).toBeGreaterThan(coinsBefore + task.coins);
    expect(s.festival!.tasks[0]!.id).not.toBe(task.id);
    expect(res.events.some((e) => e.type === 'festivalTaskDone')).toBe(true);
  });

  it('Aufgabe tauschen legt Abklingzeit an und Fest-Belohnungen landen im Lager (Direktkauf gesperrt)', () => {
    const t0 = 1_700_000_000_000;
    let s = stage20(t0);

    // Exklusive Fest-Deko darf nicht direkt ueber buyDeco gekauft werden
    const blocked = applyCommand(s, { type: 'buyDeco', decoType: 'market_stall', gx: 10, gy: 0 }, t0);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe('locked');

    // Aufgabe tauschen -> naechste Aufgabe erst nach skipRefillSeconds bereit
    const oldId = s.festival!.tasks[1]!.id;
    const skipped = applyCommand(s, { type: 'skipFestivalTask', taskId: oldId }, t0);
    expect(skipped.ok).toBe(true);
    if (!skipped.ok) return;
    s = skipped.state;
    expect(s.festival!.tasks[1]!.availableAt).toBe(t0 + CONTENT.festival.skipRefillSeconds * 1000);

    // Mit 26 Sternen Markt-Bude + Fest-Kiste einloesen
    s.festival!.stars = 26;
    expect(festivalClaimableCount(s)).toBeGreaterThanOrEqual(4);

    const claimDeco = applyCommand(s, { type: 'claimFestivalReward', rewardId: 'fest_market_stall' }, t0 + 5000);
    expect(claimDeco.ok).toBe(true);
    if (!claimDeco.ok) return;
    s = claimDeco.state;
    expect(s.festival!.stars).toBe(20);
    expect(s.storedDecos.market_stall).toBe(1);

    const claimChest = applyCommand(s, { type: 'claimFestivalReward', rewardId: 'fest_chest' }, t0 + 6000);
    expect(claimChest.ok).toBe(true);
    if (!claimChest.ok) return;
    s = claimChest.state;
    expect(s.festival!.stars).toBe(12);
    expect(s.coins).toBe(50_350);

    // Gelagerte Fest-Deko laesst sich normal platzieren (2x2 innerhalb Start-Grundstueck 3,2: gx=8..9, gy=1..2)
    const placeRes = applyCommand(s, { type: 'placeStoredDeco', decoType: 'market_stall', gx: 8, gy: 1 }, t0 + 7000);
    expect(placeRes.ok).toBe(true);
  });

  it('ist abwaertskompatibel fuer aeltere Spielstaende ohne festival-Feld und ueberlebt Serialize/Deserialize', () => {
    const t0 = 1_700_000_000_000;
    const s = stage20(t0);
    const raw = JSON.parse(serialize(s));
    delete raw.festival;
    const loaded = deserialize(JSON.stringify(raw), t0 + 1000);
    expect(loaded.state.festival).toBeNull();
    const ticked = advanceTime(loaded.state, t0 + 2000).state;
    expect(ticked.festival).not.toBeNull();
    expect(ticked.festival!.status).toBe('active');
  });
});
