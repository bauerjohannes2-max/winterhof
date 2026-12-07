// ============================================================================
// Landerweiterungs-Leiste (Baustein 15, Vorbild Hay Day Landkauf)
// Zeigt beim Antippen eines fremden 6×6-Landstücks Preis, Land-Materialien
// (Grundbrief, Holzhammer, Grenzpflock) und den Kaufbutton (+40 XP).
// ============================================================================
import {
  CONTENT, nextPlotPrice, plotStatus, terrainMap,
  type GameState, type Plot, type PlotStatus
} from '../../core';
import { coinIconSvg, itemIconHtml, landPlotIconSvg } from './uiIcons';

export interface PlotMaterialNeed {
  readonly id: string;
  readonly name: string;
  readonly have: number;
  readonly need: number;
  readonly ok: boolean;
}

export interface PlotPurchaseSummary {
  readonly status: PlotStatus;
  readonly coins: number;
  readonly canAffordCoins: boolean;
  readonly materials: readonly PlotMaterialNeed[];
  readonly canBuy: boolean;
  readonly hint: string;
}

/** Reine Kauf-Auswertung für UI und Unit-Tests. */
export function plotPurchaseSummary(state: Readonly<GameState>, plot: Plot): PlotPurchaseSummary {
  const status = plotStatus(state, plot);
  const price = nextPlotPrice(state);
  const canAffordCoins = state.coins >= price.coins;
  const materials: PlotMaterialNeed[] = Object.entries(price.materials).map(([id, need]) => {
    const have = state.inventory[id] ?? 0;
    return { id, name: CONTENT.items[id]?.name ?? id, have, need, ok: have >= need };
  });
  const canBuy = status === 'buyable' && canAffordCoins && materials.every((m) => m.ok);
  let hint = '';
  if (status === 'owned') hint = 'Dieses Land gehört bereits zu deinem Hof.';
  else if (status === 'not_adjacent') hint = 'Nur Land, das direkt an deinen Hof grenzt.';
  else if (status === 'level') hint = `Verfügbar ab Stufe ${plot.minLevel}.`;
  return { status, coins: price.coins, canAffordCoins, materials, canBuy, hint };
}

export interface PlotBarCallbacks {
  getState(): Readonly<GameState>;
  onBuy(plot: Plot): { ok: boolean; message?: string };
  onClose?(): void;
  onBeforeOpen?(): void;
}

export class PlotBar {
  private readonly root: HTMLElement;
  private plotId: string | null = null;
  private feedbackMsg = '';

  constructor(private readonly cb: PlotBarCallbacks) {
    this.root = document.createElement('div');
    this.root.id = 'land-leiste';
    this.root.hidden = true;
    document.body.appendChild(this.root);

    this.root.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => e.stopPropagation());
  }

  get isOpen(): boolean {
    return this.plotId !== null;
  }

  open(plot: Plot): void {
    this.cb.onBeforeOpen?.();
    this.plotId = plot.id;
    this.feedbackMsg = '';
    this.render();
  }

  close(notify = false): void {
    if (!this.plotId && !notify) return;
    this.plotId = null;
    this.feedbackMsg = '';
    this.root.hidden = true;
    this.root.innerHTML = '';
    delete this.root.dataset['plotId'];
    if (notify) this.cb.onClose?.();
  }

  refresh(): void {
    if (!this.plotId) return;
    const plot = terrainMap().plotById(this.plotId);
    if (!plot || this.cb.getState().ownedPlots.includes(plot.id)) {
      this.close(true);
      return;
    }
    this.render();
  }

  destroy(): void {
    this.root.remove();
  }

  private render(): void {
    if (!this.plotId) return;
    const plot = terrainMap().plotById(this.plotId);
    if (!plot) {
      this.close(true);
      return;
    }
    const state = this.cb.getState();
    const sum = plotPurchaseSummary(state, plot);

    this.root.hidden = false;
    this.root.dataset['plotId'] = plot.id;

    const matsHtml = sum.materials.map((m) => (
      `<span class="hm-ware ${m.ok ? 'da' : 'fehlt'}">${itemIconHtml(m.id, 18)}<span>${m.name} ${m.have}/${m.need}</span></span>`
    )).join('');

    const actionHtml = sum.status === 'buyable'
      ? `<button type="button" class="ob-btn ${sum.canBuy ? 'gruen' : 'knapp'}" data-plot-buy>
          <span>Land kaufen</span>
          <span class="ob-sub">${sum.coins} ${coinIconSvg(11)} · +40 XP</span>
        </button>`
      : `<div class="hm-sub">${sum.hint}</div>`;

    this.root.innerHTML = `<div class="ob-karte">
      <div class="land-info">
        <div class="hm-titel">${landPlotIconSvg(26)}<span>Neues Landstück (6×6)</span></div>
        ${matsHtml ? `<div class="hm-waren">${matsHtml}</div>` : `<div class="ob-status">Erweitert dein Bauland · ab Stufe ${plot.minLevel}</div>`}
        ${this.feedbackMsg ? `<div class="hm-meldung">${this.feedbackMsg}</div>` : ''}
      </div>
      <div class="ob-tasten">
        ${actionHtml}
        <button type="button" class="hm-zu" data-plot-zu aria-label="Schließen"></button>
      </div>
    </div>`;

    this.root.querySelector('[data-plot-zu]')?.addEventListener('click', () => this.close(true));
    this.root.querySelector('[data-plot-buy]')?.addEventListener('click', () => {
      const res = this.cb.onBuy(plot);
      if (res.ok) {
        this.close(true);
      } else {
        this.feedbackMsg = res.message ?? 'Kauf nicht möglich.';
        this.render();
      }
    });
  }
}
