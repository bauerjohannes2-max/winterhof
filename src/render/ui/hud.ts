// ============================================================================
// HUD-Ansicht im Hay-Day-Querformat-Maßstab (Baustein 13, Entsch. 80)
// - Oben links: Erfahrungs-Stern, Hofname & XP-Balken
// - Oben rechts: Münzen, klickbare Silo- & Scheunen-Füllstand-Pillen
// - Unten links: daumengroße Knöpfe für Aufträge/Ziele (mit Zähler) & Einstellungen
// - Reine Funktion `computeHudSnapshot` unabhängig vom DOM testbar
// ============================================================================
import {
  allGoals, CONTENT, festivalClaimableCount, festivalFulfillableCount, fishingReadyCount, goalReady, isMineReady,
  levelProgress, storageUsed, type GameState
} from '../../core';
import {
  barnIconSvg, coinIconSvg, ordersIconSvg, settingsIconSvg, siloIconSvg, starLevelIconSvg, visitorIconSvg
} from './uiIcons';

export type HudMenuKind = 'silo' | 'scheune' | 'auftraege' | 'bergbahn' | 'sternsee' | 'stollen' | 'fest' | 'ziele' | 'menue';
export type StorageStatus = 'ok' | 'warn' | 'full';

export interface HudSnapshot {
  readonly level: number;
  readonly xpProgress: number;
  readonly xp: number;
  readonly nextXp: number | null;
  readonly coins: number;
  readonly villageName: string;
  readonly siloUsed: number;
  readonly siloCap: number;
  readonly siloStatus: StorageStatus;
  readonly barnUsed: number;
  readonly barnCap: number;
  readonly barnStatus: StorageStatus;
  readonly readyGoalsCount: number;
  readonly fulfillableOrdersCount: number;
  readonly hasVillagerOffer: boolean;
  readonly gondolaFillableCount: number;
  readonly fishingReadyCount: number;
  readonly mineReady: boolean;
  readonly festivalReadyCount: number;
}

function storageStatus(used: number, cap: number): StorageStatus {
  if (cap <= 0 || used >= cap) return 'full';
  if (used / cap >= 0.85) return 'warn';
  return 'ok';
}

/** Berechnet alle HUD-Anzeigewerte deterministisch aus dem reinen Spielstand. */
export function computeHudSnapshot(state: Readonly<GameState>, now: number): HudSnapshot {
  const lp = levelProgress(state.xp);
  const siloUsed = storageUsed(state, 'silo');
  const siloCap = state.storage.silo;
  const barnUsed = storageUsed(state, 'barn');
  const barnCap = state.storage.barn;
  const readyGoalsCount = allGoals().filter((g) => goalReady(state, g)).length;
  const fulfillableOrdersCount = state.orders.filter(
    (o) => now >= o.availableAt && o.lines.every((l) => (state.inventory[l.item] ?? 0) >= l.qty)
  ).length;
  const hasVillagerOffer = Boolean(state.villagerOffer && now < state.villagerOffer.expiresAt);
  const gondolaFillableCount = state.gondola?.status === 'docked'
    ? state.gondola.crates.filter((c) => !c.filled && (state.inventory[c.item] ?? 0) >= c.qty).length
    : 0;
  const fishReady = fishingReadyCount(state.fishing, now);
  const mineReady = isMineReady(state.mine, now);
  const festivalReadyCount = festivalFulfillableCount(state, now) + festivalClaimableCount(state);

  return {
    level: lp.level,
    xpProgress: lp.progress,
    xp: state.xp,
    nextXp: lp.nextXp,
    coins: state.coins,
    villageName: state.villageName,
    siloUsed,
    siloCap,
    siloStatus: storageStatus(siloUsed, siloCap),
    barnUsed,
    barnCap,
    barnStatus: storageStatus(barnUsed, barnCap),
    readyGoalsCount,
    fulfillableOrdersCount,
    hasVillagerOffer,
    gondolaFillableCount,
    fishingReadyCount: fishReady,
    mineReady,
    festivalReadyCount
  };
}

export interface HudCallbacks {
  onOpenMenu(kind: HudMenuKind): void;
}

export class HudView {
  private readonly root: HTMLElement;
  private readonly levelBtn: HTMLButtonElement;
  private readonly starEl: HTMLElement;
  private readonly nameEl: HTMLElement;
  private readonly xpBarEl: HTMLElement;
  private readonly coinsPill: HTMLElement;
  private readonly coinsValEl: HTMLElement;
  private readonly siloBtn: HTMLButtonElement;
  private readonly siloValEl: HTMLElement;
  private readonly barnBtn: HTMLButtonElement;
  private readonly barnValEl: HTMLElement;
  private readonly ordersBtn: HTMLButtonElement;
  private readonly ordersBadgeEl: HTMLElement;
  private readonly menuBtn: HTMLButtonElement;
  private readonly visitorBtn: HTMLButtonElement;
  private readonly levelBanner: HTMLElement;

  private suppressed = false;
  private lastCoins: number | null = null;
  private coinPulseTimer = 0;
  private bannerTimer = 0;

  constructor(initialState: Readonly<GameState>, now: number, cb: HudCallbacks) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.innerHTML = `
      <button type="button" id="hud-links" data-hud="ziele" aria-label="Stufe und Hof-Ziele öffnen">
        <span class="hud-stern" data-hud-level></span>
        <span class="hud-lv-info">
          <span class="hud-hofname" data-hud-name></span>
          <span class="hud-xp-spur"><span class="hud-xp-balken" data-hud-xpbar></span></span>
        </span>
      </button>
      <div id="hud-rechts">
        <div class="hud-pille hud-muenzen" data-hud-coinbox aria-label="Münzen">
          ${coinIconSvg(19)}
          <span class="hud-wert" data-hud-coins>0</span>
        </div>
        <button type="button" class="hud-pille hud-lager" data-hud="silo" aria-label="Ernte-Silo öffnen">
          ${siloIconSvg(19)}
          <span class="hud-wert" data-hud-silo>0/0</span>
        </button>
        <button type="button" class="hud-pille hud-lager" data-hud="scheune" aria-label="Scheune öffnen">
          ${barnIconSvg(19)}
          <span class="hud-wert" data-hud-barn>0/0</span>
        </button>
      </div>
      <div id="hud-unten-links">
        <button type="button" class="hud-eckbtn gold" data-hud="auftraege" aria-label="Aufträge und Ziele öffnen">
          ${ordersIconSvg(28)}
          <span class="hud-eck-label">Aufträge</span>
          <span class="hud-badge" data-hud-badge hidden>0</span>
        </button>
        <button type="button" class="hud-eckbtn" data-hud="menue" aria-label="Einstellungen öffnen">
          ${settingsIconSvg(24)}
          <span class="hud-eck-label">Hof</span>
        </button>
        <button type="button" id="hud-besuch" class="hud-eckbtn gold" data-hud-besuch hidden aria-label="Hof-Besuch ansehen">
          ${visitorIconSvg(24)}
          <span class="hud-eck-label">Besuch</span>
        </button>
      </div>
      <div id="hud-levelup" hidden role="status"></div>
    `;
    document.body.appendChild(this.root);

    this.levelBtn = this.root.querySelector('#hud-links') as HTMLButtonElement;
    this.starEl = this.root.querySelector('[data-hud-level]') as HTMLElement;
    this.nameEl = this.root.querySelector('[data-hud-name]') as HTMLElement;
    this.xpBarEl = this.root.querySelector('[data-hud-xpbar]') as HTMLElement;
    this.coinsPill = this.root.querySelector('[data-hud-coinbox]') as HTMLElement;
    this.coinsValEl = this.root.querySelector('[data-hud-coins]') as HTMLElement;
    this.siloBtn = this.root.querySelector('[data-hud="silo"]') as HTMLButtonElement;
    this.siloValEl = this.root.querySelector('[data-hud-silo]') as HTMLElement;
    this.barnBtn = this.root.querySelector('[data-hud="scheune"]') as HTMLButtonElement;
    this.barnValEl = this.root.querySelector('[data-hud-barn]') as HTMLElement;
    this.ordersBtn = this.root.querySelector('[data-hud="auftraege"]') as HTMLButtonElement;
    this.ordersBadgeEl = this.root.querySelector('[data-hud-badge]') as HTMLElement;
    this.menuBtn = this.root.querySelector('[data-hud="menue"]') as HTMLButtonElement;
    this.visitorBtn = this.root.querySelector('[data-hud-besuch]') as HTMLButtonElement;
    this.levelBanner = this.root.querySelector('#hud-levelup') as HTMLElement;

    for (const btn of [this.levelBtn, this.siloBtn, this.barnBtn, this.ordersBtn, this.menuBtn]) {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const kind = btn.dataset['hud'] as HudMenuKind | undefined;
        if (kind) cb.onOpenMenu(kind);
      });
    }
    this.visitorBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.visitorBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cb.onOpenMenu('auftraege');
    });
    this.levelBanner.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.levelBanner.addEventListener('click', (e) => {
      e.stopPropagation();
      this.levelBanner.hidden = true;
    });

    this.update(initialState, now);
  }

  update(state: Readonly<GameState>, now: number): void {
    const snap = computeHudSnapshot(state, now);
    this.starEl.innerHTML = starLevelIconSvg(snap.level, 36);
    this.nameEl.textContent = snap.villageName;
    this.xpBarEl.style.width = `${Math.round(snap.xpProgress * 100)}%`;
    this.coinsValEl.textContent = String(snap.coins);

    if (this.lastCoins !== null && this.lastCoins !== snap.coins) {
      this.coinsPill.classList.remove('puls');
      void this.coinsPill.offsetWidth;
      this.coinsPill.classList.add('puls');
      window.clearTimeout(this.coinPulseTimer);
      this.coinPulseTimer = window.setTimeout(() => this.coinsPill.classList.remove('puls'), 320);
    }
    this.lastCoins = snap.coins;

    this.siloValEl.textContent = `${snap.siloUsed}/${snap.siloCap}`;
    this.siloBtn.dataset['stand'] = snap.siloStatus;
    this.barnValEl.textContent = `${snap.barnUsed}/${snap.barnCap}`;
    this.barnBtn.dataset['stand'] = snap.barnStatus;

    this.visitorBtn.hidden = !snap.hasVillagerOffer;

    const totalReady = snap.readyGoalsCount + snap.fulfillableOrdersCount + snap.gondolaFillableCount + snap.fishingReadyCount + (snap.mineReady ? 1 : 0) + snap.festivalReadyCount + (snap.hasVillagerOffer ? 1 : 0);
    if (totalReady > 0) {
      this.ordersBadgeEl.hidden = false;
      this.ordersBadgeEl.textContent = String(totalReady);
    } else {
      this.ordersBadgeEl.hidden = true;
    }
  }

  setSuppressed(hidden: boolean): void {
    this.suppressed = hidden;
    this.root.hidden = hidden;
  }

  showLevelUp(level: number, coinBonus: number): void {
    if (this.suppressed) return;
    const unlockText = CONTENT.levels.find((l) => l.level === level)?.unlockText;
    const detail = unlockText
      ? (coinBonus > 0 ? `+${coinBonus} Münzen · ${unlockText}` : unlockText)
      : (coinBonus > 0 ? `+${coinBonus} Münzen Bonus` : 'Neue Möglichkeiten auf dem Hof');
    this.levelBanner.hidden = false;
    this.levelBanner.innerHTML = `${starLevelIconSvg(level, 38)}
      <div class="hud-lu-text">
        <strong>Stufe ${level} erreicht!</strong>
        <span>${detail}</span>
      </div>`;
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => { this.levelBanner.hidden = true; }, 3400);
  }

  destroy(): void {
    window.clearTimeout(this.coinPulseTimer);
    window.clearTimeout(this.bannerTimer);
    this.root.remove();
  }
}
