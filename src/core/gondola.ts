// ============================================================================
// Winterhof Core – Bergbahn-Lieferungen (Stufe 9, docs/INHALTSPLAN.md)
// - Gondel mit 6 Geschenk-Kisten für das Bergdorf
// - Jede gefüllte Kiste gibt sofort Münzen + XP
// - Alle 6 Kisten voll -> Bonus-Paket mit 1–3 Baumaterialien + Bonus-XP
// - Reine deterministische Logik ohne globalen Zufall / globale Zeit
// ============================================================================
import { CONTENT } from './content';
import { makeableItems } from './orders';
import { pick, randInt } from './rng';
import type { GameState, GondolaCrate, GondolaState, Inventory, ItemId } from './types';

function crateQtyFor(s: GameState, id: ItemId): number {
  const cat = CONTENT.items[id]?.category;
  if (cat === 'crop') return randInt(s, 3, 5);
  if (cat === 'animal') return randInt(s, 2, 3);
  return randInt(s, 1, 2);
}

/** Erzeugt abwechslungsreiche Kisten aus aktuell herstellbaren Waren des Hofs. */
export function generateGondolaCrates(s: GameState): GondolaCrate[] {
  const cfg = CONTENT.gondola;
  const pool = [...makeableItems(s)].filter((id) => {
    const it = CONTENT.items[id];
    return Boolean(it && !['material', 'tool', 'ore', 'fish'].includes(it.category));
  });
  const fallback: ItemId[] = pool.length > 0 ? pool : ['wheat'];
  const unused = [...fallback];
  const crates: GondolaCrate[] = [];

  for (let i = 0; i < cfg.crates; i++) {
    const source = unused.length > 0 ? unused : fallback;
    const item = pick(s, source);
    const uIdx = unused.indexOf(item);
    if (uIdx >= 0) unused.splice(uIdx, 1);

    const def = CONTENT.items[item]!;
    const qty = crateQtyFor(s, item);
    const coins = Math.max(2, Math.round(def.sellPrice * qty * cfg.crateCoinFactor));
    const xp = Math.max(6, Math.round(def.xp * qty * cfg.crateXpFactor));
    crates.push({ item, qty, coins, xp, filled: false });
  }
  return crates;
}

/** Erstellt eine frisch angedockte Gondel mit neuem Zeitfenster. */
export function createDockedGondola(s: GameState, now: number, deliveries = 0): GondolaState {
  const cfg = CONTENT.gondola;
  return {
    status: 'docked',
    untilAt: now + cfg.windowSeconds * 1000,
    crates: generateGondolaCrates(s),
    bonusClaimed: false,
    deliveries
  };
}

export function gondolaFilledCount(g: GondolaState | null | undefined): number {
  if (!g) return 0;
  return g.crates.filter((c) => c.filled).length;
}

export function isGondolaFull(g: GondolaState | null | undefined): boolean {
  return Boolean(g && g.crates.length > 0 && g.crates.every((c) => c.filled));
}

/** Würfelt das Bonus-Paket aus 1–3 Lager-/Land-Baumaterialien. */
export function rollGondolaBonusMaterials(s: GameState): Inventory {
  const cfg = CONTENT.gondola;
  const pool = [...CONTENT.materials.storage, ...CONTENT.materials.land];
  const count = randInt(s, cfg.bonusMaterialsMin, cfg.bonusMaterialsMax);
  const items: Inventory = {};
  for (let i = 0; i < count; i++) {
    const mat = pick(s, pool);
    items[mat] = (items[mat] ?? 0) + 1;
  }
  return items;
}
