import { describe, expect, it } from 'vitest';
import { createNewGame, terrainMap } from '../../src/core';
import { plotPurchaseSummary } from '../../src/render/ui/plotBar';
import { standPriceOptions } from '../../src/render/ui/standModal';
import { stationRecipeState } from '../../src/render/ui/stationPanel';

describe('Baustein 15 UI-Logik (Werkstatt, Hofladen, Landkauf)', () => {
  it('berechnet Rezept-Status für Backstube inkl. Zutaten, Freischaltstufe und voller Schlange', () => {
    const state = createNewGame(1_000_000);
    const bakery = state.objects.find((o) => o.id === 'st_bakery')!;
    if (bakery.kind !== 'station') throw new Error('st_bakery fehlt');

    const cookie = stationRecipeState(state, bakery, 'butterplaetzchen');
    expect(cookie.unlocked).toBe(true);
    expect(cookie.canAfford).toBe(true);
    expect(cookie.queueFull).toBe(false);

    const stollen = stationRecipeState(state, bakery, 'stollen');
    expect(stollen.unlocked).toBe(false);
    expect(stollen.unlockLevel).toBeGreaterThan(1);

    const fullBakery = {
      ...bakery,
      queue: [
        { item: 'butterplaetzchen', startAt: 0, endAt: 10 },
        { item: 'butterplaetzchen', startAt: 10, endAt: 20 },
        { item: 'butterplaetzchen', startAt: 20, endAt: 30 }
      ]
    };
    expect(stationRecipeState(state, fullBakery, 'butterplaetzchen').queueFull).toBe(true);
  });

  it('liefert 3 gültige, monoton steigende Hofladen-Preisoptionen', () => {
    const [normal, good, max] = standPriceOptions('butterplaetzchen', 3);
    expect(normal).toBeGreaterThanOrEqual(1);
    expect(good).toBeGreaterThanOrEqual(normal);
    expect(max).toBeGreaterThanOrEqual(good);
  });

  it('wertet Landstück-Status (Stufe, Nachbarschaft, Preis & Material) korrekt aus', () => {
    const state = createNewGame(1_000_000);
    const map = terrainMap();
    const neighborPlot = map.plotById('1,2')!;
    const farPlot = map.plotById('0,0')!;

    // Stufe 1: Landkauf erst ab Stufe 3
    const lockedByLvl = plotPurchaseSummary(state, neighborPlot);
    expect(lockedByLvl.status).toBe('level');
    expect(lockedByLvl.canBuy).toBe(false);

    // Stufe 3 mit genug Münzen: Nachbar kaufbar, entferntes Stück gesperrt
    state.level = 3;
    state.coins = 1000;
    const buyable = plotPurchaseSummary(state, neighborPlot);
    expect(buyable.status).toBe('buyable');
    expect(buyable.canBuy).toBe(true);

    const notAdjacent = plotPurchaseSummary(state, farPlot);
    expect(notAdjacent.status).toBe('not_adjacent');
    expect(notAdjacent.canBuy).toBe(false);
  });
});
