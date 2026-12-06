// ============================================================================
// Winterhof Core – Weihnachtsmarkt-Fest (Stufe 20, docs/INHALTSPLAN.md)
// - Alle 7 Tage (604800 s) 3 aktive Festtage (259200 s) mit 4 Fest-Aufgaben
// - Jede erledigte Aufgabe bringt Fest-Sterne, Münzen (+Schlittenhunde) & XP
// - Fest-Sterne schalten exklusive Fest-Dekos & Überraschungskisten frei
// - Reine deterministische Logik ohne globalen Zufall / globale Zeit
// ============================================================================
import { CONTENT } from './content';
import { makeableItems } from './orders';
import { pick, randInt } from './rng';
import type { FestivalState, FestivalTask, GameState, ItemId, OrderLine } from './types';

function boothForSlot(slotIdx: number): string {
  const booths = CONTENT.festival.booths;
  return booths[slotIdx % booths.length]!.id;
}

/** Erzeugt eine Fest-Aufgabe passend zu den aktuell herstellbaren Hofwaren. */
export function generateFestivalTask(s: GameState, now: number, slotIdx: number, availableAt = now): FestivalTask {
  const cfg = CONTENT.festival;
  const pool = [...makeableItems(s)].filter((id) => {
    const it = CONTENT.items[id];
    return Boolean(it && !['material', 'tool', 'ore', 'fish'].includes(it.category));
  });
  const fallback: ItemId[] = pool.length > 0 ? pool : ['wheat'];
  const lineCount = fallback.length >= 2 && randInt(s, 0, 99) < 45 ? 2 : 1;
  const lines: OrderLine[] = [];
  let totalValue = 0;
  let totalXp = 0;

  for (let i = 0; i < lineCount; i++) {
    const unused = fallback.filter((id) => !lines.some((l) => l.item === id));
    const item = pick(s, unused.length > 0 ? unused : fallback);
    const def = CONTENT.items[item]!;
    const qty = def.category === 'crop'
      ? randInt(s, 3, 5)
      : def.category === 'animal'
        ? randInt(s, 2, 3)
        : randInt(s, 1, 2);
    lines.push({ item, qty });
    totalValue += def.sellPrice * qty;
    totalXp += def.xp * qty;
  }

  const stars = lineCount === 2 || totalValue >= 95 ? 5 : totalValue >= 45 ? 3 : 2;
  return {
    id: `ft_${s.nextId++}`,
    booth: boothForSlot(slotIdx),
    lines,
    stars,
    coins: Math.max(8, Math.round(totalValue * cfg.coinFactor)),
    xp: Math.max(10, Math.round(totalXp * cfg.xpFactor)),
    availableAt
  };
}

/** Erzeugt beim Erreichen von Stufe 20 das erste aktive Weihnachtsmarkt-Fest. */
export function createInitialFestivalState(s: GameState, now: number): FestivalState {
  const cfg = CONTENT.festival;
  const tasks: FestivalTask[] = [];
  for (let i = 0; i < cfg.taskSlots; i++) {
    tasks.push(generateFestivalTask(s, now, i, now));
  }
  return {
    cycleIndex: 1,
    cycleStartedAt: now,
    status: 'active',
    stars: 0,
    cycleStars: 0,
    totalStars: 0,
    tasksDone: 0,
    tasks,
    claimedRewards: []
  };
}

/** Aktualisiert Zyklus-Phase ('active' vs. 'countdown') und würfelt bei neuem Zyklus frische Aufgaben. */
export function syncFestivalState(s: GameState, now: number): FestivalState | null {
  const cfg = CONTENT.festival;
  if (s.level < cfg.unlockLevel) return s.festival ?? null;
  if (!s.festival) {
    s.festival = createInitialFestivalState(s, now);
    return s.festival;
  }

  const f = s.festival;
  const cycleMs = cfg.cycleSeconds * 1000;
  const activeMs = cfg.activeSeconds * 1000;

  if (now - f.cycleStartedAt >= cycleMs) {
    const jumps = Math.floor((now - f.cycleStartedAt) / cycleMs);
    f.cycleIndex += jumps;
    f.cycleStartedAt += jumps * cycleMs;
    f.cycleStars = 0;
    f.tasks = Array.from({ length: cfg.taskSlots }, (_, i) => generateFestivalTask(s, now, i, now));
  }
  while (f.tasks.length < cfg.taskSlots) {
    f.tasks.push(generateFestivalTask(s, now, f.tasks.length, now));
  }
  f.status = now - f.cycleStartedAt < activeMs ? 'active' : 'countdown';
  return f;
}

/** Restdauer der aktuellen Fest-Phase in Millisekunden (entweder Festtage-Ende oder nächster Fest-Start). */
export function festivalPhaseRemainingMs(f: FestivalState | null | undefined, now: number): number {
  if (!f) return 0;
  const cfg = CONTENT.festival;
  const targetAt = f.status === 'active'
    ? f.cycleStartedAt + cfg.activeSeconds * 1000
    : f.cycleStartedAt + cfg.cycleSeconds * 1000;
  return Math.max(0, targetAt - now);
}

/** Anzahl aktuell erfüllbarer Fest-Aufgaben (nur während aktiver Festtage). */
export function festivalFulfillableCount(state: Readonly<GameState>, now: number): number {
  const f = state.festival;
  if (!f || f.status !== 'active') return 0;
  return f.tasks.filter(
    (t) => now >= t.availableAt && t.lines.every((l) => (state.inventory[l.item] ?? 0) >= l.qty)
  ).length;
}

/** Anzahl einlösbarer Fest-Belohnungen mit den vorhandenen Fest-Sternen. */
export function festivalClaimableCount(state: Readonly<GameState>): number {
  const f = state.festival;
  if (!f) return 0;
  return CONTENT.festival.rewards.filter(
    (r) => f.stars >= r.costStars && (r.repeatable || r.deco !== undefined || !f.claimedRewards.includes(r.id))
  ).length;
}
