// ============================================================================
// Winterhof Core – Eisfischen am Sternsee (Stufe 13, docs/INHALTSPLAN.md)
// - 2 Start-Eislöcher, ausbaubar auf bis zu 6 Löcher mit Eisbohrer
// - Teigköder (2× Goldweizen + 1× Ei), Fang nach Wartezeit
// - 4 Fischarten + seltene Schatzfunde (verlorenes Geschenk / Flaschenpost)
// - Reine deterministische Logik ohne globalen Zufall / globale Zeit
// ============================================================================
import { CONTENT } from './content';
import { nextRandom, pick, randInt } from './rng';
import type { FishingSpot, FishingState, FishingTreasure, GameState, ItemId } from './types';

function emptySpot(id: number): FishingSpot {
  return { id, status: 'idle', readyAt: 0, catchItem: null, treasure: null };
}

/** Erzeugt den Startzustand für das Eisfischen (2 freie Eislöcher). */
export function createInitialFishingState(): FishingState {
  const count = CONTENT.fishing.startSpots;
  const spots: FishingSpot[] = [];
  for (let i = 1; i <= count; i++) spots.push(emptySpot(i));
  return { unlockedSpots: count, spots, totalCaught: 0, treasuresFound: 0 };
}

/** Anzahl abholbereiter Eislöcher zum Zeitpunkt `now`. */
export function fishingReadyCount(f: FishingState | null | undefined, now: number): number {
  if (!f) return 0;
  let count = 0;
  for (const s of f.spots) {
    if (s.status === 'ready' || (s.status === 'fishing' && now >= s.readyAt)) count++;
  }
  return count;
}

/** Gewichtete Ziehung eines Fischfangs über den deterministischen Spielstand-Zufall. */
export function rollFishCatch(s: GameState): ItemId {
  const catches = CONTENT.fishing.catches;
  let total = 0;
  for (const c of catches) total += Math.max(0, c.weight);
  if (total <= 0) return catches[0]!.item;
  let r = nextRandom(s) * total;
  for (const c of catches) {
    r -= Math.max(0, c.weight);
    if (r < 0) return c.item;
  }
  return catches[catches.length - 1]!.item;
}

/** Würfelt einen seltenen Schatz am Haken (verlorenes Geschenk oder Flaschenpost). */
export function rollFishingTreasure(s: GameState): FishingTreasure | null {
  const cfg = CONTENT.fishing;
  if (nextRandom(s) >= cfg.treasureChance) return null;
  const kind: FishingTreasure['kind'] = nextRandom(s) < 0.5 ? 'lost_gift' : 'bottle_mail';
  const baseCoins = randInt(s, cfg.treasureCoinsMin, cfg.treasureCoinsMax);
  if (kind === 'lost_gift') {
    const matPool = [...CONTENT.materials.storage, ...CONTENT.materials.land];
    return {
      kind,
      coins: baseCoins,
      xp: cfg.treasureXp,
      item: pick(s, matPool)
    };
  }
  return {
    kind,
    coins: Math.round(baseCoins * 1.25),
    xp: cfg.treasureXp + 15
  };
}
