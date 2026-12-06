// ============================================================================
// Winterhof Core – Inhalte (einzige Quelle: src/content/winterhof.json)
// ============================================================================
import raw from '../content/winterhof.json';
import type {
  AnimalDef, DecoDef, DriftRules, FestivalRules, FishingRules, Footprint, GoalDef, GondolaRules, ItemDef, LandRules, LevelDef,
  MapObject, MaterialRules, MineRules, ObstacleDef, OrderRules, PenDef, SizeDef, StationDef, StorageDef, StorageKind, ToolRules
} from './types';

export interface ContentPack {
  items: Record<string, ItemDef>;
  cropIds: string[];
  animals: Record<string, AnimalDef>;
  /** Gehege je Tierart (Schlüssel = Gehege-Typ) */
  pens: Record<string, PenDef>;
  stations: Record<string, StationDef>;
  /** Wegflächen (Baustein 6): alle Beläge in fester Reihenfolge, Belag der Zufahrt/des Hofplatzes */
  paths: { surfaces: string[]; road: string };
  decorations: Record<string, DecoDef>;
  land: LandRules;
  obstacles: Record<string, ObstacleDef>;
  tools: ToolRules;
  drifts: DriftRules;
  levels: LevelDef[];
  npcs: { id: string; name: string }[];
  achievements: GoalDef[];
  chapters: GoalDef[];
  storage: Record<StorageKind, StorageDef>;
  materials: MaterialRules;
  gondola: GondolaRules;
  fishing: FishingRules;
  mine: MineRules;
  festival: FestivalRules;
  orders: OrderRules;
  /** Jedes weitere Tier derselben Art kostet cost * (1 + animalCostStep * Anzahl) */
  animalCostStep: number;
  stand: { slots: number; sellSeconds: number; maxPriceFactor: number };
  villagerOffers: { intervalSeconds: number; lifetimeSeconds: number; priceFactor: number };
  mastery: { at: number; stars: number; speedMult: number }[];
  /**
   * Größenkatalog (Baustein 5b, Maßstab D, Entsch. 42–47): Grundfläche + Bildhöhe je Objekt-Typ.
   * Eine Quelle für Kern (Grundfläche) und Bilder (art.sprites verweisen per size darauf).
   */
  sizes: Record<string, SizeDef>;
  field: { cost: number; costStep: number; maxCount: number; unlockLevel: number };
  market: { sellFactor: number };
  /** Tipps auf dem Ladebild (Baustein 3), wechseln je Start und alle paar Sekunden */
  loadingTips: string[];
  daily: { baseCoins: number; streakCoins: number; maxStreakBonus: number };
  map: {
    origin: { gx: number; gy: number };
    legend: { terrain: Record<string, string>; surface: Record<string, string> };
    /** Tal aus gleich großen Landstücken; IDs "Spalte,Reihe" */
    plots: {
      origin: { gx: number; gy: number };
      size: number;
      cols: number;
      rows: number;
      start: string[];
      /** Mindeststufe für einzelne Stücke (sonst land.fromLevel) */
      levels: Record<string, number>;
    };
    /** Spielfeld-Wiese: weiche Form um das Tal (core/meadow.ts) */
    meadow: { reachMin: number; reachMax: number; waves: { k: number; a: number; p: number }[] };
    /** Prop-Typen am Hofplatz, die sich nicht verschieben lassen */
    fixed: string[];
    terrain: string[];
    surface: string[];
    /** Objekt-Ebene: Hindernisse beim Spielbeginn */
    obstacles: { type: string; gx: number; gy: number }[];
    /** Besondere Orte mit Namen (nur diese tragen Namen, KARTEN_KONZEPT); gx/gy = Platz für das Namensschild */
    places: { id: string; name: string; gx: number; gy: number }[];
  };
  start: {
    coins: number;
    inventory: Record<string, number>;
    objects: Array<{
      kind: MapObject['kind']; type: string; id: string; gx: number; gy: number;
      crop?: string; ripe?: boolean;
      animals?: { id: string; nick: string; ready?: boolean }[];
    }>;
  };
}

export const CONTENT = raw as unknown as ContentPack;

/** Alle Typen, die auf der Karte stehen können. */
function placeableTypes(c: ContentPack): string[] {
  return [
    ...Object.keys(c.stations), ...Object.keys(c.pens), ...Object.keys(c.decorations), ...Object.keys(c.obstacles),
    ...c.start.objects.map((o) => o.type), 'field'
  ];
}

/** Prüft die Inhalte auf Widersprüche (läuft in Tests und beim Start im Dev-Modus). */
export function validateContent(c: ContentPack = CONTENT): string[] {
  const errs: string[] = [];
  for (const [id, it] of Object.entries(c.items)) {
    if (it.id !== id) errs.push(`Item-ID passt nicht: ${id}`);
    if (it.category === 'crop' && !(it.growTime && it.growTime > 0)) errs.push(`${id}: growTime fehlt`);
    if (it.category === 'crafted') {
      if (!it.station || !c.stations[it.station]) errs.push(`${id}: Station fehlt`);
      for (const ing of Object.keys(it.ingredients ?? {})) if (!c.items[ing]) errs.push(`${id}: Zutat ${ing} unbekannt`);
    }
  }
  for (const [id, a] of Object.entries(c.animals)) {
    if (!c.items[a.feedItem]) errs.push(`Tier ${id}: Futter ${a.feedItem} unbekannt`);
    if (!c.items[a.produceItem]) errs.push(`Tier ${id}: Produkt ${a.produceItem} unbekannt`);
    if (Object.values(c.pens).filter((p) => p.animal === id).length !== 1) errs.push(`Tier ${id}: braucht genau ein Gehege`);
    if (c.sizes[id]?.group !== 'animal') errs.push(`Tier ${id}: fehlt im Größenkatalog`);
  }
  for (const [id, p] of Object.entries(c.pens)) {
    if (p.id !== id) errs.push(`Gehege-ID passt nicht: ${id}`);
    const a = c.animals[p.animal];
    if (!a) { errs.push(`Gehege ${id}: Tier ${p.animal} unbekannt`); continue; }
    if (!(Number.isInteger(p.capacity) && p.capacity >= 1)) errs.push(`Gehege ${id}: capacity ungültig`);
    if (p.levels.length === 0 || p.levels.length !== p.costs.length) errs.push(`Gehege ${id}: levels und costs passen nicht zusammen`);
    if (p.levels[0] !== a.unlockLevel) errs.push(`Gehege ${id}: erstes Gehege muss mit dem Tier kommen (Stufe ${a.unlockLevel})`);
    for (let i = 1; i < p.levels.length; i++) if (p.levels[i]! <= p.levels[i - 1]!) errs.push(`Gehege ${id}: levels nicht aufsteigend`);
    if (c.sizes[id]?.group !== 'pen') errs.push(`Gehege ${id}: im Größenkatalog nicht als Gehege`);
  }
  // Größenkatalog: jedes platzierbare Objekt hat eine ganze Grundfläche und eine Höhe
  for (const type of placeableTypes(c)) {
    const sz = c.sizes[type];
    if (!sz) { errs.push(`Größenkatalog: ${type} fehlt`); continue; }
    if (!(Number.isInteger(sz.w) && Number.isInteger(sz.h) && sz.w! >= 1 && sz.h! >= 1)) errs.push(`Größenkatalog: ${type} ohne gültige Grundfläche`);
  }
  for (const [id, sz] of Object.entries(c.sizes)) if (!(sz.heightTiles >= 0)) errs.push(`Größenkatalog: ${id} ohne Höhe`);
  for (const o of c.start.objects) {
    if (o.kind !== 'pen') continue;
    const p = c.pens[o.type];
    if (!p) errs.push(`Start: Gehege ${o.type} unbekannt`);
    else if ((o.animals ?? []).length > p.capacity) errs.push(`Start: Gehege ${o.id} zu voll`);
  }
  for (const [id, s] of Object.entries(c.stations)) {
    for (const r of s.recipes) if (c.items[r]?.station !== id) errs.push(`Station ${id}: Rezept ${r} gehört nicht dazu`);
  }
  for (const id of [...c.materials.storage, ...c.materials.land, ...c.materials.fishing, ...c.materials.mine]) {
    if (c.items[id]?.category !== 'material') errs.push(`Baumaterial ${id} fehlt oder ist kein Material`);
  }
  for (const id of c.land.materials) if (c.items[id]?.category !== 'material') errs.push(`Land-Material ${id} fehlt oder ist kein Material`);
  for (const id of c.tools.items) if (c.items[id]?.category !== 'tool') errs.push(`Werkzeug ${id} fehlt oder ist kein Werkzeug`);
  for (const it of Object.values(c.items)) if (it.category === 'tool' && !c.tools.items.includes(it.id)) errs.push(`Werkzeug ${it.id} fehlt in tools.items`);
  for (let i = 1; i < c.tools.prices.length; i++) {
    if (c.tools.prices[i]!.fromLevel <= c.tools.prices[i - 1]!.fromLevel) errs.push('tools.prices: Stufen nicht aufsteigend');
  }
  if (c.tools.prices[0]?.fromLevel !== 1) errs.push('tools.prices: erster Preis muss ab Stufe 1 gelten');
  for (const [id, o] of Object.entries(c.obstacles)) {
    if (o.id !== id) errs.push(`Hindernis-ID passt nicht: ${id}`);
    if (!c.tools.items.includes(o.tool)) errs.push(`Hindernis ${id}: Werkzeug ${o.tool} unbekannt`);
    if (!(o.toolQty >= 1)) errs.push(`Hindernis ${id}: toolQty fehlt`);
    if (o.yieldsDeco) {
      if (!c.decorations[o.yieldsDeco]) errs.push(`Hindernis ${id}: Deko ${o.yieldsDeco} unbekannt`);
      const a = c.sizes[id], b = c.sizes[o.yieldsDeco];
      if (a?.w !== b?.w || a?.h !== b?.h) errs.push(`Hindernis ${id}: Deko ${o.yieldsDeco} hat andere Grundfläche`);
    }
  }
  // Wegflächen (Baustein 6): Beläge eindeutig, höchstens 7 (Abstand + 7 Gewichte in zwei RGBA-Texturen des Boden-Shaders), Zufahrt hat einen Belag
  if (c.paths.surfaces.length === 0 || c.paths.surfaces.length > 7) errs.push('paths.surfaces: 1 bis 7 Beläge');
  if (new Set(c.paths.surfaces).size !== c.paths.surfaces.length) errs.push('paths.surfaces: Belag doppelt');
  if (!c.paths.surfaces.includes(c.paths.road)) errs.push(`paths.road: Belag ${c.paths.road} unbekannt`);
  if (!c.obstacles[c.drifts.type]) errs.push(`drifts.type ${c.drifts.type} ist kein Hindernis`);
  for (const t of c.map.fixed) if (!c.start.objects.some((o) => o.kind === 'prop' && o.type === t)) errs.push(`Feste Station ${t} fehlt im Start-Hof`);
  for (const d of Object.values(c.decorations)) {
    if (d.group === 'path' && (c.sizes[d.id]?.w !== 1 || c.sizes[d.id]?.h !== 1)) errs.push(`Wegplatte ${d.id} muss 1×1 sein`);
    if (d.group === 'path' && !c.paths.surfaces.includes(d.surface ?? '')) errs.push(`Wegplatte ${d.id}: Belag ${d.surface ?? '(fehlt)'} unbekannt`);
    if (d.group !== 'path' && d.surface !== undefined) errs.push(`Deko ${d.id}: Belag nur bei Wegplatten`);
    if ((d.costStep ?? 0) < 0) errs.push(`Deko ${d.id}: costStep negativ`);
  }
  for (let i = 1; i < c.levels.length; i++) {
    if (c.levels[i]!.xpNeeded <= c.levels[i - 1]!.xpNeeded) errs.push(`Level ${i + 1}: XP nicht steigend`);
  }
  const maxLevel = c.levels[c.levels.length - 1]?.level ?? 0;
  if (maxLevel < 1) {
    errs.push('levels: mindestens eine Stufe nötig');
  } else {
    const checkUnlock = (label: string, lvl: number | undefined) => {
      if (lvl !== undefined && lvl > maxLevel) errs.push(`${label}: unlockLevel ${lvl} > maxLevel ${maxLevel}`);
    };
    for (const [id, it] of Object.entries(c.items)) checkUnlock(`Ware ${id}`, it.unlockLevel);
    for (const [id, a] of Object.entries(c.animals)) checkUnlock(`Tier ${id}`, a.unlockLevel);
    for (const [id, p] of Object.entries(c.pens)) {
      for (const l of p.levels) if (l > maxLevel) errs.push(`Gehege ${id}: Stufe ${l} > maxLevel ${maxLevel}`);
    }
    for (const [id, s] of Object.entries(c.stations)) checkUnlock(`Station ${id}`, s.unlockLevel);
    for (const [id, d] of Object.entries(c.decorations)) checkUnlock(`Deko ${id}`, d.unlockLevel);
    checkUnlock('Feld', c.field.unlockLevel);
    checkUnlock('Bergbahn', c.gondola.unlockLevel);
    checkUnlock('Sternsee', c.fishing.unlockLevel);
    checkUnlock('Schneestollen', c.mine.unlockLevel);
    checkUnlock('Fest', c.festival.unlockLevel);
    for (const [plotKey, lvl] of Object.entries(c.map.plots.levels)) {
      if (lvl > maxLevel) errs.push(`Landstück ${plotKey}: Stufe ${lvl} > maxLevel ${maxLevel}`);
    }
  }
  // Produkt darf nicht mehr wert sein als sein Rohwert * 3 und nicht weniger als Rohwert (Wirtschafts-Leitplanke)
  for (const it of Object.values(c.items)) {
    if (it.category !== 'crafted' || !it.ingredients) continue;
    const rawValue = Object.entries(it.ingredients).reduce((s, [ing, q]) => s + (c.items[ing]?.sellPrice ?? 0) * q, 0);
    if (it.sellPrice < rawValue) errs.push(`${it.id}: Verkaufspreis ${it.sellPrice} < Zutatenwert ${rawValue}`);
  }
  if (c.loadingTips.length < 5) errs.push('loadingTips: mindestens 5 Tipps');
  for (const t of c.loadingTips) if (!t.trim() || t.length > 90) errs.push(`loadingTips: Tipp leer oder länger als 90 Zeichen (am Handy nicht lesbar): ${t}`);
  if (!(c.gondola.unlockLevel >= 1 && c.gondola.crates >= 1)) errs.push('gondola: unlockLevel oder crates ungültig');
  const f = c.fishing;
  if (!(f && f.unlockLevel >= 1 && f.startSpots >= 1 && f.maxSpots >= f.startSpots && f.catchSeconds > 0)) {
    errs.push('fishing: Grundregeln ungültig');
  } else {
    if (!c.items[f.spotDrillTool]) errs.push(`fishing: spotDrillTool ${f.spotDrillTool} fehlt`);
    for (const ing of Object.keys(f.baitIngredients)) if (!c.items[ing]) errs.push(`fishing: Köder-Zutat ${ing} fehlt`);
    if (f.catches.length === 0 || f.catches.some((x) => !c.items[x.item] || !(x.weight > 0))) {
      errs.push('fishing: catches ungültig');
    }
  }
  const mn = c.mine;
  if (!(mn && mn.unlockLevel >= 1 && mn.tripSeconds > 0 && mn.minFinds >= 1 && mn.maxFinds >= mn.minFinds)) {
    errs.push('mine: Grundregeln ungültig');
  } else {
    for (const costId of Object.keys(mn.costItems)) if (!c.items[costId]) errs.push(`mine: Kosten-Item ${costId} fehlt`);
    if (mn.loot.length === 0 || mn.loot.some((x) => !c.items[x.item] || !(x.weight > 0))) {
      errs.push('mine: loot ungültig');
    }
  }
  const fv = c.festival;
  if (!(fv && fv.unlockLevel >= 1 && fv.cycleSeconds > 0 && fv.activeSeconds > 0 && fv.activeSeconds < fv.cycleSeconds && fv.taskSlots >= 1)) {
    errs.push('festival: Grundregeln ungültig');
  } else {
    if (fv.booths.length === 0) errs.push('festival: booths fehlen');
    for (const r of fv.rewards) {
      if (!(r.costStars >= 1)) errs.push(`festival: Belohnung ${r.id} ohne Sternpreis`);
      if (r.deco && !c.decorations[r.deco]) errs.push(`festival: Deko ${r.deco} unbekannt`);
    }
  }
  return errs;
}

/** Grundfläche eines Objekt-Typs aus dem Größenkatalog. Fehlt sie, sind die Daten falsch (validateContent meldet es). */
export function footprintOf(obj: { type: string }, c: ContentPack = CONTENT): Footprint {
  const sz = c.sizes[obj.type];
  if (sz?.w === undefined || sz.h === undefined) throw new Error(`Größenkatalog: keine Grundfläche für ${obj.type}`);
  return { w: sz.w, h: sz.h };
}

/** Gehege-Typ einer Tierart */
export function penTypeFor(animal: string, c: ContentPack = CONTENT): string | null {
  return Object.values(c.pens).find((p) => p.animal === animal)?.id ?? null;
}
