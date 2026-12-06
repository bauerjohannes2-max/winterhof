// ============================================================================
// Winterhof Core – Typen
// Reiner Logik-Kern: kein DOM, kein Pixi, kein Audio, keine globale Zeit/Zufall.
// ============================================================================

export type ItemId = string;
export type ObjectId = string;
export type Inventory = Record<ItemId, number>;

export type StorageKind = 'silo' | 'barn';
export type ItemCategory = 'crop' | 'animal' | 'crafted' | 'material' | 'tool' | 'fish' | 'ore';
export type MaterialGroup = 'storage' | 'land' | 'fishing' | 'mine';

// ---------------------------------------------------------------- Inhalte
export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  storage: StorageKind;
  sellPrice: number;
  xp: number;
  unlockLevel: number;
  // Feldfrüchte
  growTime?: number;      // Sekunden
  seedCost?: number;      // Münzen, falls kein Saatgut im Silo
  harvestYield?: number;  // Ernte pro Feld (Saatgut kommt zurück)
  // Produkte
  station?: string;
  craftTime?: number;     // Sekunden
  ingredients?: Inventory;
  // Baumaterial
  materialGroup?: MaterialGroup;
}

export interface AnimalDef {
  id: string;
  name: string;
  feedItem: ItemId;
  feedQty: number;
  produceItem: ItemId;
  produceTime: number;
  /** Preis des ersten Tiers; jedes weitere derselben Art kostet mehr (animalCostStep) */
  cost: number;
  unlockLevel: number;
}

/** Gehege einer Tierart wie Hay Day (Entsch. 44, 45, 48): Gehege kaufen, dann Tiere einzeln bis capacity. */
export interface PenDef {
  id: string;
  name: string;
  animal: string;
  capacity: number;
  /** levels[i]: ab dieser Stufe ist das (i+1)-te Gehege dieser Art erlaubt */
  levels: number[];
  /** costs[i]: Preis des (i+1)-ten Geheges */
  costs: number[];
}

/**
 * Eintrag im Größenkatalog (winterhof.json → sizes, Baustein 5b, Regeln docs/GROESSEN_KATALOG.md).
 * Schlüssel = Objekt-Typ. w × h = Grundfläche im Raster; ohne w/h nicht platzierbar (Tier, Person, Pflanze).
 */
export interface SizeDef {
  group: 'building' | 'landmark' | 'prop' | 'field' | 'pen' | 'animal' | 'person' | 'crop' | 'deco' | 'path' | 'obstacle';
  w?: number;
  h?: number;
  /** ganze Bildhöhe in Kacheln inkl. Grundfläche; 0 = flach */
  heightTiles: number;
}

export interface StationDef {
  id: string;
  name: string;
  cost: number;
  unlockLevel: number;
  recipes: ItemId[];
  queueSlots: number;
  readySlots: number;
}

export interface DecoDef {
  id: string;
  name: string;
  cost: number;
  /** Preis steigt je Stück, das man schon besitzt (Wegplatten, Hay Day) */
  costStep?: number;
  /** 'path' = Wegplatte des Spielers */
  group?: 'path';
  /** Belag einer Wegplatte (ContentPack.paths.surfaces), Pflicht bei group 'path' */
  surface?: string;
  /** Nur als Belohnung beim Weihnachtsmarkt-Fest erhältlich (nicht direkt kaufbar) */
  festivalOnly?: boolean;
  xp: number;
  unlockLevel: number;
}

/** Landstücke kaufen (KARTEN_KONZEPT.md) */
export interface LandRules {
  fromLevel: number;
  /** Preis des k-ten gekauften Stücks: baseCost * costGrowth^k, auf 10 gerundet */
  baseCost: number;
  costGrowth: number;
  /** Ab dem so vielten gekauften Stück (k, ab 0) zusätzlich Land-Material */
  materialsFromPlot: number;
  /** Menge je Material: 1 + floor((k - materialsFromPlot) / materialStep) */
  materialStep: number;
  materials: ItemId[];
}

/** Hindernis auf dem Land: braucht Werkzeug × toolQty zum Räumen */
export interface ObstacleDef {
  id: string;
  name: string;
  tool: ItemId;
  toolQty: number;
  xp: number;
  /** Tanne: wird ausgegraben und landet als diese Deko im Lager */
  yieldsDeco?: string;
}

export interface ToolRules {
  items: ItemId[];
  /** Sofortkauf beim Räumen, Preis je Stück nach Spielerstufe (aufsteigend nach fromLevel) */
  prices: { fromLevel: number; coins: number }[];
  /** Chance auf einen Fund beim Räumen */
  clearFindChance: number;
}

/** Schneewehen wachsen nach (nur auf freiem eigenem Land) */
export interface DriftRules {
  type: string;
  everySeconds: number;
  max: number;
}

export interface LevelDef {
  level: number;
  xpNeeded: number;
  coinBonus: number;
  unlockText?: string;
}

export type Condition =
  | { kind: 'stat'; stat: StatKey; goal: number }
  | { kind: 'hasObject'; objectKind: MapObject['kind']; type: string; ready?: boolean }
  | { kind: 'hasAnimal'; type: string };

export interface GoalDef {
  id: string;
  title: string;
  conditions: Condition[];
  coins: number;
  xp: number;
}

export interface StorageDef {
  baseCapacity: number;
  stepCapacity: number;
  maxCapacity: number;
  baseCost: number;
  costStep: number;
  /** Ab dieser Spielerstufe braucht jeder Ausbau Baumaterial */
  materialsFromLevel?: number;
}

export interface MaterialRules {
  fromLevel: number;
  /** Chance je Ernte/Abholen auf 1 Baumaterial */
  dropChance: number;
  storage: ItemId[];
  land: ItemId[];
  fishing: ItemId[];
  mine: ItemId[];
  /** Lagerausbau: je Material 1 + floor(Ausbaustufe / storageQtyEvery) */
  storageQtyEvery: number;
}

export type OrderTier = 'easy' | 'medium' | 'hard';
export type OrderReward = 'coins' | 'xp';
export interface OrderRules {
  slots: number;
  coinFactor: number;   // Belohnung = Warenwert * Faktor * Lohn-Art
  xpFactor: number;
  refillSeconds: number; // Wartezeit nach Ablehnen
  /** Zielwert (Warenwert) eines Auftrags = valueBase * Stufe^valueExp * tiers[t].mult */
  valueBase: number;
  valueExp: number;
  maxQtyRaw: number;
  maxQtyCrafted: number;
  /** Mischung: leicht (Rohware), mittel (einfach verarbeitet), anspruchsvoll (mehrstufig) */
  tiers: Record<OrderTier, { weight: number; mult: number; minLines: number; maxLines: number }>;
  /** Lohn-Art: Münz- oder Erfahrungs-Auftrag (Hay Day) */
  rewards: Record<OrderReward, { weight: number; coinMult: number; xpMult: number }>;
}

/** Bergbahn-Lieferungen ab Stufe 9 (docs/INHALTSPLAN.md) */
export interface GondolaRules {
  unlockLevel: number;
  crates: number;
  windowSeconds: number;
  cooldownSeconds: number;
  bonusMaterialsMin: number;
  bonusMaterialsMax: number;
  bonusXp: number;
  crateCoinFactor: number;
  crateXpFactor: number;
}

export interface GondolaCrate {
  item: ItemId;
  qty: number;
  coins: number;
  xp: number;
  filled: boolean;
}

export interface GondolaState {
  status: 'docked' | 'away';
  untilAt: number;
  crates: GondolaCrate[];
  bonusClaimed: boolean;
  deliveries: number;
}

/** Eisfischen am Sternsee ab Stufe 13 (docs/INHALTSPLAN.md) */
export interface FishingCatchDef {
  item: ItemId;
  weight: number;
}

export interface FishingRules {
  unlockLevel: number;
  startSpots: number;
  maxSpots: number;
  spotDrillTool: ItemId;
  spotInstantCoins: number;
  baitIngredients: Inventory;
  catchSeconds: number;
  treasureChance: number;
  treasureCoinsMin: number;
  treasureCoinsMax: number;
  treasureXp: number;
  catches: FishingCatchDef[];
}

export interface FishingTreasure {
  kind: 'lost_gift' | 'bottle_mail';
  coins: number;
  xp: number;
  item?: ItemId;
}

export interface FishingSpot {
  id: number;
  status: 'idle' | 'fishing' | 'ready';
  readyAt: number;
  catchItem: ItemId | null;
  treasure: FishingTreasure | null;
}

export interface FishingState {
  unlockedSpots: number;
  spots: FishingSpot[];
  totalCaught: number;
  treasuresFound: number;
}

/** Schneestollen ab Stufe 16 (docs/INHALTSPLAN.md) */
export interface MineLootDef {
  item: ItemId;
  weight: number;
}

export interface MineRules {
  unlockLevel: number;
  tripSeconds: number;
  minFinds: number;
  maxFinds: number;
  costItems: Inventory;
  instantLampCoins: number;
  tripXp: number;
  loot: MineLootDef[];
}

export interface MineState {
  status: 'idle' | 'mining' | 'ready';
  readyAt: number;
  pendingLoot: Inventory;
  tripsCompleted: number;
  totalFinds: number;
}

/** Weihnachtsmarkt-Fest ab Stufe 20 (docs/INHALTSPLAN.md) */
export interface FestivalBoothDef {
  id: string;
  name: string;
}

export interface FestivalRewardDef {
  id: string;
  name: string;
  costStars: number;
  deco?: string;
  materialsCount?: number;
  coins?: number;
  xp: number;
  repeatable?: boolean;
}

export interface FestivalRules {
  unlockLevel: number;
  cycleSeconds: number;
  activeSeconds: number;
  taskSlots: number;
  skipRefillSeconds: number;
  coinFactor: number;
  xpFactor: number;
  booths: FestivalBoothDef[];
  rewards: FestivalRewardDef[];
}

export interface FestivalTask {
  id: string;
  booth: string;
  lines: OrderLine[];
  stars: number;
  coins: number;
  xp: number;
  availableAt: number;
}

export interface FestivalState {
  cycleIndex: number;
  cycleStartedAt: number;
  status: 'active' | 'countdown';
  stars: number;
  cycleStars: number;
  totalStars: number;
  tasksDone: number;
  tasks: FestivalTask[];
  claimedRewards: string[];
}

// ---------------------------------------------------------------- Karte
export type Footprint = { w: number; h: number };

interface MapObjectBase {
  id: ObjectId;
  type: string;
  gx: number;
  gy: number;
}

export interface FieldObject extends MapObjectBase {
  kind: 'field';
  crop: ItemId | null;
  plantedAt: number;
}

/** Ein Tier im Gehege (kein eigenes Kartenobjekt, Entsch. 44) */
export interface PenAnimal {
  id: ObjectId;
  nick: string;
  /** hungry = muss gefüttert werden, producing = arbeitet bis readyAt, ready = Produkt abholbar */
  state: 'hungry' | 'producing' | 'ready';
  readyAt: number;
  lastPet: number;
}

/** Gehege: belegt seine Grundfläche, hält bis capacity Tiere einer Art (type = Gehege-Typ) */
export interface PenObject extends MapObjectBase {
  kind: 'pen';
  animals: PenAnimal[];
}

export interface ProductionJob {
  item: ItemId;
  /** null = wartet in der Schlange */
  startAt: number | null;
  endAt: number | null;
}

export interface StationObject extends MapObjectBase {
  kind: 'station';
  wrapped: boolean;
  queue: ProductionJob[];
  ready: ItemId[];
  craftedCount: number;
}

export interface DecoObject extends MapObjectBase {
  kind: 'deco';
}

/** Hof-Gebäude ohne eigene Produktion (Chalet, Baum, Auftragstafel, Schlitten, Hofladen, Briefkasten, Truhe) */
export interface PropObject extends MapObjectBase {
  kind: 'prop';
}

/** Hindernis (Schneewehe, Fels, Eis, Tanne): belegt Felder, nicht verschiebbar, darf auf fremdem Land liegen */
export interface ObstacleObject extends MapObjectBase {
  kind: 'obstacle';
}

export type MapObject = FieldObject | PenObject | StationObject | DecoObject | PropObject | ObstacleObject;

// ---------------------------------------------------------------- Spielstand
export interface OrderLine { item: ItemId; qty: number }
export interface Order {
  id: string;
  npc: string;
  lines: OrderLine[];
  coins: number;
  xp: number;
  /** Schwierigkeit und Lohn-Art (fehlt bei Aufträgen aus älteren Spielständen) */
  tier?: OrderTier;
  reward?: OrderReward;
  /** Auftrag erst ab diesem Zeitpunkt sichtbar (nach Ablehnen) */
  availableAt: number;
}

export interface StandSlot {
  item: ItemId;
  qty: number;
  price: number;
  sellAt: number;
  sold: boolean;
  buyer: string | null;
}

export interface VillagerOffer {
  npc: string;
  item: ItemId;
  qty: number;
  coins: number;
  xp: number;
  expiresAt: number;
}

export const STAT_KEYS = [
  'harvests', 'planted', 'crafted', 'collected', 'pets', 'fed', 'ordersDone',
  'standSales', 'landsUnlocked', 'chestsOpened', 'villagerDeals', 'storageUpgrades', 'obstaclesCleared',
  'gondolaCrates', 'gondolaSent', 'fishCaught', 'mineTrips', 'festivalTasks'
] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

export interface GameState {
  schemaVersion: number;
  createdAt: number;
  /** Höchster je gesehener Zeitpunkt – Uhr-Rücksprünge werden darauf geklemmt */
  clockMaxMs: number;
  rngState: number;
  nextId: number;

  villageName: string;
  playerName: string;
  coins: number;
  xp: number;
  level: number;

  inventory: Inventory;
  storage: Record<StorageKind, number>; // Kapazität
  objects: MapObject[];
  storedDecos: Record<string, number>;
  /** Kartenstapel für die Auftragsmischung (Shuffle Bag): gleicht Glücks- und Pechsträhnen aus. Fehlt in älteren Ständen. */
  orderBag?: { tiers: OrderTier[]; rewards: OrderReward[] };
  /** Eigene Landstücke (IDs "Spalte,Reihe", inkl. Start) */
  ownedPlots: string[];
  /** Nächster Zeitpunkt, an dem eine Schneewehe nachwachsen darf */
  nextDriftAt: number;

  orders: Order[];
  stand: (StandSlot | null)[];
  villagerOffer: VillagerOffer | null;
  nextOfferAt: number;
  gondola?: GondolaState | null;
  fishing?: FishingState | null;
  mine?: MineState | null;
  festival?: FestivalState | null;

  daily: { lastDay: string | null; streak: number };
  discovered: ItemId[];
  stats: Stats;
  claimedGoals: string[];
  /** Bereits ausgepackte Winterpost-Päckchen (Schutz vor doppeltem Einlösen) */
  claimedGifts: string[];
  /** Letztes Trinkgeld eines Dorfbewohners */
  lastTipAt: number;

  settings: { sfx: boolean; music: boolean; lighting: 'day' | 'dusk' | 'night' | 'auto' };
}

// ---------------------------------------------------------------- Befehle & Ereignisse
export type Command =
  | { type: 'plant'; fieldId: ObjectId; crop: ItemId }
  | { type: 'harvest'; fieldId: ObjectId }
  | { type: 'harvestAll' }
  /** Ein Tippen füttert alle hungrigen Tiere im Gehege, so weit das Futter reicht */
  | { type: 'feedPen'; penId: ObjectId }
  /** Ein Tippen holt alle fertigen Produkte ab, so weit das Lager reicht */
  | { type: 'collectPen'; penId: ObjectId }
  | { type: 'petAnimal'; penId: ObjectId; animalId: ObjectId }
  | { type: 'startProduction'; stationId: ObjectId; item: ItemId }
  | { type: 'collectProduct'; stationId: ObjectId }
  | { type: 'unwrapStation'; stationId: ObjectId }
  | { type: 'buyStation'; stationType: string; gx: number; gy: number }
  | { type: 'buyPen'; penType: string; gx: number; gy: number }
  | { type: 'buyAnimal'; penId: ObjectId }
  | { type: 'buyField'; gx: number; gy: number }
  | { type: 'buyDeco'; decoType: string; gx: number; gy: number }
  | { type: 'placeStoredDeco'; decoType: string; gx: number; gy: number }
  | { type: 'storeDeco'; decoId: ObjectId }
  | { type: 'moveObject'; objectId: ObjectId; gx: number; gy: number }
  | { type: 'sellItem'; item: ItemId; qty: number }
  | { type: 'fulfillOrder'; orderId: string }
  | { type: 'skipOrder'; orderId: string }
  | { type: 'listOnStand'; slot: number; item: ItemId; qty: number; price: number }
  | { type: 'collectStand'; slot: number }
  | { type: 'acceptOffer' }
  | { type: 'declineOffer' }
  | { type: 'upgradeStorage'; storage: StorageKind }
  | { type: 'unlockPlot'; plotId: string }
  | { type: 'clearObstacle'; obstacleId: ObjectId; buyMissing?: boolean }
  | { type: 'claimDaily' }
  | { type: 'claimGoal'; goalId: string }
  | { type: 'setSetting'; key: keyof GameState['settings']; value: unknown }
  | { type: 'rename'; villageName?: string; playerName?: string }
  | { type: 'renameAnimal'; penId: ObjectId; animalId: ObjectId; nick: string }
  | { type: 'greetVillager' }
  | { type: 'packGift'; items: Inventory }
  | { type: 'receiveGift'; parcelId: string; items: Inventory }
  | { type: 'fillGondolaCrate'; crateIndex: number }
  | { type: 'launchGondola' }
  | { type: 'castFishingLine'; spotId: number }
  | { type: 'collectFishingSpot'; spotId: number }
  | { type: 'unlockFishingSpot'; buyTool?: boolean }
  | { type: 'startMineTrip'; buyMissing?: boolean }
  | { type: 'collectMineTrip' }
  | { type: 'fulfillFestivalTask'; taskId: string }
  | { type: 'skipFestivalTask'; taskId: string }
  | { type: 'claimFestivalReward'; rewardId: string };

export type GameEvent =
  | { type: 'itemsGained'; items: Inventory; at?: ObjectId }
  | { type: 'itemsSpent'; items: Inventory }
  | { type: 'coinsChanged'; delta: number; at?: ObjectId }
  | { type: 'xpGained'; amount: number; at?: ObjectId }
  | { type: 'levelUp'; level: number; coinBonus: number }
  | { type: 'planted'; fieldId: ObjectId; crop: ItemId }
  | { type: 'harvested'; fieldId: ObjectId; crop: ItemId; qty: number }
  | { type: 'animalsFed'; penId: ObjectId; animalIds: ObjectId[] }
  | { type: 'animalsCollected'; penId: ObjectId; animalIds: ObjectId[]; item: ItemId; qty: number }
  | { type: 'animalPetted'; penId: ObjectId; animalId: ObjectId }
  | { type: 'animalAdded'; penId: ObjectId; animalId: ObjectId }
  | { type: 'productionStarted'; stationId: ObjectId; item: ItemId }
  | { type: 'productionFinished'; stationId: ObjectId; item: ItemId }
  | { type: 'productCollected'; stationId: ObjectId; item: ItemId }
  | { type: 'animalReady'; penId: ObjectId; animalId: ObjectId }
  | { type: 'objectPlaced'; objectId: ObjectId }
  | { type: 'objectMoved'; objectId: ObjectId }
  | { type: 'objectStored'; objectId: ObjectId }
  | { type: 'stationUnwrapped'; stationId: ObjectId }
  | { type: 'orderFulfilled'; orderId: string }
  | { type: 'orderSkipped'; orderId: string }
  | { type: 'standSold'; slot: number; buyer: string }
  | { type: 'standCollected'; slot: number; coins: number }
  | { type: 'offerArrived'; npc: string }
  | { type: 'offerClosed'; accepted: boolean }
  | { type: 'storageUpgraded'; storage: StorageKind; capacity: number }
  | { type: 'plotUnlocked'; plotId: string }
  | { type: 'obstacleCleared'; obstacleId: ObjectId; obstacleType: string; gx: number; gy: number; deco?: string }
  | { type: 'obstacleSpawned'; obstacleId: ObjectId }
  | { type: 'toolsBought'; items: Inventory; coins: number }
  | { type: 'dailyClaimed'; streak: number; coins: number; items: Inventory }
  | { type: 'goalClaimed'; goalId: string }
  | { type: 'goalReady'; goalId: string }
  | { type: 'discovered'; item: ItemId }
  | { type: 'itemFound'; item: ItemId; at?: ObjectId }
  | { type: 'villagerTipped'; coins: number }
  | { type: 'giftPacked'; items: Inventory }
  | { type: 'giftReceived'; parcelId: string; items: Inventory }
  | { type: 'gondolaArrived' }
  | { type: 'gondolaDeparted'; deliveries: number }
  | { type: 'gondolaCrateFilled'; crateIndex: number; item: ItemId; qty: number }
  | { type: 'gondolaBonusClaimed'; items: Inventory; xp: number }
  | { type: 'fishingLineCast'; spotId: number; readyAt: number }
  | { type: 'fishCaught'; spotId: number; item: ItemId; treasure: FishingTreasure | null }
  | { type: 'fishingSpotUnlocked'; unlockedSpots: number }
  | { type: 'mineTripStarted'; readyAt: number }
  | { type: 'mineTripCollected'; items: Inventory; xp: number }
  | { type: 'festivalTaskDone'; taskId: string; stars: number; coins: number }
  | { type: 'festivalTaskSkipped'; taskId: string }
  | { type: 'festivalRewardClaimed'; rewardId: string; deco?: string; items?: Inventory; coins?: number };

export type ErrorCode =
  | 'not_found' | 'invalid' | 'locked' | 'no_coins' | 'missing_items' | 'storage_full'
  | 'not_ready' | 'busy' | 'blocked' | 'limit' | 'already_done';

export interface CommandError { code: ErrorCode; message: string; detail?: unknown }

export type CommandResult =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; error: CommandError };
