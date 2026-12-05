import { describe, expect, it } from 'vitest';
import { CONTENT, createNewGame } from '../../src/core';
import { AtmosphereView, lightSourcesFor, resolveLighting, smokeSourcesFor } from '../../src/render/scene/atmosphere';

describe('AtmosphereView & Lichtstimmung', () => {
  it('loest Tageszeit im Auto-Modus korrekt nach Stunde auf', () => {
    expect(resolveLighting('day', 23)).toBe('day');
    expect(resolveLighting('dusk', 12)).toBe('dusk');
    expect(resolveLighting('night', 12)).toBe('night');

    expect(resolveLighting('auto', 11)).toBe('day');
    expect(resolveLighting('auto', 18)).toBe('dusk');
    expect(resolveLighting('auto', 5)).toBe('dusk');
    expect(resolveLighting('auto', 22)).toBe('night');
    expect(resolveLighting('auto', 2)).toBe('night');
  });

  it('liefert Kaminrauch fuer Chalet, Backstube und aktiv produzierende Werkstaetten', () => {
    const base = createNewGame(1_000_000);
    const initial = smokeSourcesFor(base.objects);
    expect(initial.some((s) => s.id === 'chalet')).toBe(true);
    expect(initial.some((s) => s.id === 'st_bakery')).toBe(true);

    // Verpackte Werkstatt raucht nicht, aktive mit Queue schon
    const extraWrapped = {
      id: 'st_wrap', kind: 'station' as const, type: 'patisserie', gx: 8, gy: 0,
      wrapped: true, queue: [{ item: 'vanillekipferl', startAt: 1000, endAt: 5000 }], ready: [], craftedCount: 0
    };
    const extraActive = {
      id: 'st_open', kind: 'station' as const, type: 'teahouse', gx: 9, gy: 1,
      wrapped: false, queue: [{ item: 'gluehpunsch', startAt: 1000, endAt: 5000 }], ready: [], craftedCount: 0
    };
    const withStations = smokeSourcesFor([...base.objects, extraWrapped, extraActive]);
    expect(withStations.some((s) => s.id === 'st_wrap')).toBe(false);
    expect(withStations.some((s) => s.id === 'st_open')).toBe(true);
  });

  it('sammelt warme Lichtquellen fuer Laternen, Chalet und Weihnachtsbaum', () => {
    const base = createNewGame(1_000_000);
    const lights = lightSourcesFor(base.objects);
    expect(lights.some((l) => l.id === 'chalet')).toBe(true);
    expect(lights.some((l) => l.id === 'christmasTree')).toBe(true);
    expect(lights.filter((l) => l.id.startsWith('d_')).length).toBeGreaterThanOrEqual(2);
    expect(CONTENT.start.objects.length).toBeGreaterThan(0);
  });

  it('startet mit unsichtbarer Ambient-Schicht fuer deterministische Start-Bilder', () => {
    const base = createNewGame(1_000_000);
    const view = new AtmosphereView(base.objects);
    expect(view.currentLighting).toBe('day');
    view.setLighting('night', new Date());
    expect(view.currentLighting).toBe('night');
    view.setLighting('day', new Date());
    expect(view.currentLighting).toBe('day');
  });
});
