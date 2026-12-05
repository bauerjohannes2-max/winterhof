// ============================================================================
// Winterhof Core – Schneestollen (Stufe 16, docs/INHALTSPLAN.md)
// - Stollenfahrt mit Spitzhacke + Grubenlampe (oder Sofortkauf fehlender Teile)
// - Bringt nach Fahrtzeit 3–5 Funde (Winterkohle, Bergkristall, Silbererz, Alpengold)
// - Reine deterministische Logik ohne globalen Zufall / globale Zeit
// ============================================================================
import { CONTENT } from './content';
import { toolPrice } from './land';
import { nextRandom, randInt } from './rng';
import type { GameState, Inventory, ItemId, MineState } from './types';

/** Erzeugt den Startzustand für den Schneestollen. */
export function createInitialMineState(): MineState {
  return {
    status: 'idle',
    readyAt: 0,
    pendingLoot: {},
    tripsCompleted: 0,
    totalFinds: 0
  };
}

/** Prüft, ob die Lore mit Erzen abholbereit ist. */
export function isMineReady(m: MineState | null | undefined, now: number): boolean {
  if (!m) return false;
  return m.status === 'ready' || (m.status === 'mining' && now >= m.readyAt);
}

function rollSingleOre(s: GameState): ItemId {
  const loot = CONTENT.mine.loot;
  let total = 0;
  for (const entry of loot) total += Math.max(0, entry.weight);
  if (total <= 0) return loot[0]!.item;
  let r = nextRandom(s) * total;
  for (const entry of loot) {
    r -= Math.max(0, entry.weight);
    if (r < 0) return entry.item;
  }
  return loot[loot.length - 1]!.item;
}

/** Würfelt 3–5 Erze/Kristalle für eine Stollenfahrt. */
export function rollMineLoot(s: GameState): Inventory {
  const cfg = CONTENT.mine;
  const count = randInt(s, cfg.minFinds, cfg.maxFinds);
  const out: Inventory = {};
  for (let i = 0; i < count; i++) {
    const ore = rollSingleOre(s);
    out[ore] = (out[ore] ?? 0) + 1;
  }
  return out;
}

/** Berechnet fehlende Ausrüstung und deren Sofortkauf-Preis für eine Stollenfahrt. */
export function mineMissingCost(state: Pick<GameState, 'inventory' | 'level'>): { missing: Inventory; coins: number } {
  const cfg = CONTENT.mine;
  const missing: Inventory = {};
  let coins = 0;
  for (const [id, qty] of Object.entries(cfg.costItems)) {
    const have = state.inventory[id] ?? 0;
    const lack = Math.max(0, qty - have);
    if (lack <= 0) continue;
    missing[id] = lack;
    const unitPrice = id === 'mine_lamp' || CONTENT.items[id]?.category === 'material'
      ? cfg.instantLampCoins
      : toolPrice(state.level);
    coins += lack * unitPrice;
  }
  return { missing, coins };
}
