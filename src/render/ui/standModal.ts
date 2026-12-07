// ============================================================================
// Hofladen-Menü (Baustein 15, Vorbild Hay Day Straßenverkauf)
// Öffnet beim Antippen des Hofladens: Verkaufsplätze ansehen, neue Waren aus
// Silo/Scheune mit Wunschpreis einstellen & verdiente Münzen abholen.
// ============================================================================
import { CONTENT, type GameState } from '../../core';
import { clockIconSvg, coinIconSvg, itemIconHtml, standIconSvg } from './uiIcons';

/** Berechnet 3 gültige Preisstufen [Normal, Gut, Höchstpreis] im erlaubten Rahmen 1..maxPrice. */
export function standPriceOptions(itemId: string, qty: number): [number, number, number] {
  const sell = CONTENT.items[itemId]?.sellPrice ?? 1;
  const max = Math.max(1, Math.ceil(sell * qty * CONTENT.stand.maxPriceFactor));
  const normal = Math.max(1, Math.min(max, Math.round(sell * qty)));
  const good = Math.max(normal, Math.min(max, Math.round((normal + max) / 2)));
  return [normal, good, max];
}

export interface StandModalCallbacks {
  getState(): Readonly<GameState>;
  getNow(): number;
  onList(slot: number, item: string, qty: number, price: number): { ok: boolean; message?: string };
  onCollect(slot: number): { ok: boolean; message?: string };
  onSyncNeeded?(): void;
  onBeforeOpen?(): void;
}

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return rest === 0 ? `${m}m` : `${m}m ${rest}s`;
}

export class StandModal {
  private readonly backdrop: HTMLElement;
  private readonly modal: HTMLElement;
  private opened = false;
  private pickSlot: number | null = null;
  private pickItem: string | null = null;
  private pickQty = 1;
  private pickPriceIdx: 0 | 1 | 2 = 2;
  private feedbackMsg = '';
  private nextSellAt: number | null = null;

  constructor(private readonly cb: StandModalCallbacks) {
    this.backdrop = document.createElement('div');
    this.backdrop.id = 'hofladen-hintergrund';
    this.backdrop.hidden = true;
    this.backdrop.innerHTML = '<div id="hofladen-modal" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(this.backdrop);
    this.modal = this.backdrop.querySelector('#hofladen-modal') as HTMLElement;

    this.backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === this.backdrop) this.close();
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(): void {
    this.cb.onBeforeOpen?.();
    this.opened = true;
    this.pickSlot = null;
    this.pickItem = null;
    this.feedbackMsg = '';
    this.render();
  }

  close(): void {
    this.opened = false;
    this.pickSlot = null;
    this.pickItem = null;
    this.feedbackMsg = '';
    this.nextSellAt = null;
    this.backdrop.hidden = true;
    this.modal.innerHTML = '';
  }

  refresh(): void {
    if (!this.opened) return;
    this.render();
  }

  tick(now: number): void {
    if (!this.opened) return;
    if (this.nextSellAt !== null && now >= this.nextSellAt) {
      this.cb.onSyncNeeded?.();
      this.render();
      return;
    }
    const state = this.cb.getState();
    for (const el of Array.from(this.modal.querySelectorAll<HTMLElement>('[data-stand-zeit]'))) {
      const idx = Number(el.dataset['standZeit']);
      const slot = state.stand[idx];
      if (slot && !slot.sold) {
        el.textContent = formatDuration(slot.sellAt - now);
      }
    }
  }

  destroy(): void {
    this.backdrop.remove();
  }

  private render(): void {
    if (!this.opened) return;
    const state = this.cb.getState();
    const now = this.cb.getNow();
    this.backdrop.hidden = false;
    this.nextSellAt = null;

    const head = `<div class="hm-kopf">
      <div class="hm-titel">${standIconSvg(28)}<span>Hofladen</span></div>
      <button type="button" class="hm-zu" data-hl-zu aria-label="Hofladen schließen"></button>
    </div>
    ${this.feedbackMsg ? `<div class="hm-meldung">${this.feedbackMsg}</div>` : ''}`;

    if (this.pickSlot !== null) {
      this.renderPicker(head, state, this.pickSlot);
      return;
    }

    const cards = state.stand.map((slot, idx) => {
      if (!slot) {
        return `<div class="hl-kiste leer">
          <div class="hl-k-name">Platz ${idx + 1}</div>
          <span class="hm-sub">Frei für Waren</span>
          <button type="button" class="ob-btn gruen" data-stand-slot="${idx}"><span>Einstellen</span></button>
        </div>`;
      }
      const itemName = CONTENT.items[slot.item]?.name ?? slot.item;
      if (slot.sold) {
        return `<div class="hl-kiste verkauft">
          <div class="hm-ico-kreis">${itemIconHtml(slot.item, 44)}<span class="hm-menge-badge">${slot.qty}×</span></div>
          <div class="hl-k-name">${itemName}</div>
          <span class="hm-sub">Käufer: ${slot.buyer ?? 'Dorf'}</span>
          <button type="button" class="ob-btn gold" data-stand-collect="${idx}">
            <span>Abholen</span>
            <span class="ob-sub">+${slot.price} ${coinIconSvg(11)}</span>
          </button>
        </div>`;
      }
      this.nextSellAt = this.nextSellAt === null ? slot.sellAt : Math.min(this.nextSellAt, slot.sellAt);
      return `<div class="hl-kiste aktiv">
        <div class="hm-ico-kreis">${itemIconHtml(slot.item, 44)}<span class="hm-menge-badge">${slot.qty}×</span></div>
        <div class="hl-k-name">${itemName}</div>
        <div class="hl-k-preis">${slot.price} ${coinIconSvg(12)}</div>
        <span class="hm-sub">${clockIconSvg(12)} <span data-stand-zeit="${idx}">${formatDuration(slot.sellAt - now)}</span></span>
      </div>`;
    }).join('');

    this.modal.innerHTML = `${head}<div class="hl-gitter">${cards}</div>`;

    this.modal.querySelector('[data-hl-zu]')?.addEventListener('click', () => this.close());
    for (const btn of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-stand-slot]'))) {
      btn.addEventListener('click', () => {
        this.pickSlot = Number(btn.dataset['standSlot']);
        this.pickItem = null;
        this.pickQty = 1;
        this.pickPriceIdx = 2;
        this.feedbackMsg = '';
        this.render();
      });
    }
    for (const btn of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-stand-collect]'))) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset['standCollect']);
        const res = this.cb.onCollect(idx);
        this.feedbackMsg = res.ok ? 'Münzen abgeholt!' : (res.message ?? 'Konnte nicht abholen.');
        this.render();
      });
    }
  }

  private renderPicker(head: string, state: Readonly<GameState>, slotIdx: number): void {
    const items = Object.entries(state.inventory)
      .filter(([, q]) => q > 0)
      .sort(([a], [b]) => (CONTENT.items[a]?.name ?? a).localeCompare(CONTENT.items[b]?.name ?? b));

    if (!this.pickItem || (state.inventory[this.pickItem] ?? 0) <= 0) {
      this.pickItem = items[0]?.[0] ?? null;
      this.pickQty = 1;
    }

    if (!this.pickItem) {
      this.modal.innerHTML = `${head}
        <div class="hm-leer">Keine Waren im Lager zum Einstellen.</div>
        <div class="hm-k-tasten"><button type="button" class="ob-btn" data-hl-back><span>Zurück</span></button></div>`;
      this.modal.querySelector('[data-hl-zu]')?.addEventListener('click', () => this.close());
      this.modal.querySelector('[data-hl-back]')?.addEventListener('click', () => { this.pickSlot = null; this.render(); });
      return;
    }

    const have = state.inventory[this.pickItem] ?? 0;
    const maxQty = Math.min(10, have);
    this.pickQty = Math.max(1, Math.min(maxQty, this.pickQty));
    const qtyChoices = [...new Set([1, Math.min(5, maxQty), maxQty])].sort((a, b) => a - b);
    const prices = standPriceOptions(this.pickItem, this.pickQty);
    const chosenPrice = prices[this.pickPriceIdx];
    const pickedName = CONTENT.items[this.pickItem]?.name ?? this.pickItem;

    const itemBtns = items.map(([id, q]) => {
      const name = CONTENT.items[id]?.name ?? id;
      const active = id === this.pickItem ? ' aktiv' : '';
      return `<button type="button" class="bd-tab hl-item-btn${active}" data-hl-item="${id}">${itemIconHtml(id, 24)}<span>${name} (${q})</span></button>`;
    }).join('');

    const qtyBtns = qtyChoices.map((q) => (
      `<button type="button" class="bd-tab${q === this.pickQty ? ' aktiv' : ''}" data-hl-qty="${q}">${q}×</button>`
    )).join('');

    const priceLabels = ['Standard', 'Gut', 'Höchstpreis'] as const;
    const priceBtns = prices.map((p, i) => (
      `<button type="button" class="bd-tab${i === this.pickPriceIdx ? ' aktiv' : ''}" data-hl-pidx="${i}">${priceLabels[i]} (${p} ${coinIconSvg(11)})</button>`
    )).join('');

    this.modal.innerHTML = `${head}
      <div class="hm-sub hm-sub-ico">Platz ${slotIdx + 1}: ${itemIconHtml(this.pickItem, 22)} <strong>${pickedName}</strong></div>
      <div class="hl-waren-liste">${itemBtns}</div>
      <div class="hl-optionen">
        <div class="hl-opt-gruppe"><span class="hm-sub">Menge:</span><div class="hm-tabs">${qtyBtns}</div></div>
        <div class="hl-opt-gruppe"><span class="hm-sub">Preis:</span><div class="hm-tabs">${priceBtns}</div></div>
      </div>
      <div class="hm-k-tasten">
        <button type="button" class="ob-btn" data-hl-back><span>Zurück</span></button>
        <button type="button" class="ob-btn gruen" data-hl-confirm><span>Einstellen</span><span class="ob-sub">${this.pickQty}× für ${chosenPrice} ${coinIconSvg(11)}</span></button>
      </div>`;

    this.modal.querySelector('[data-hl-zu]')?.addEventListener('click', () => this.close());
    this.modal.querySelector('[data-hl-back]')?.addEventListener('click', () => { this.pickSlot = null; this.render(); });
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-hl-item]'))) {
      b.addEventListener('click', () => {
        this.pickItem = b.dataset['hlItem'] ?? null;
        this.pickQty = 1;
        this.render();
      });
    }
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-hl-qty]'))) {
      b.addEventListener('click', () => {
        this.pickQty = Number(b.dataset['hlQty'] ?? '1');
        this.render();
      });
    }
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-hl-pidx]'))) {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset['hlPidx'] ?? '2');
        this.pickPriceIdx = idx === 0 ? 0 : idx === 1 ? 1 : 2;
        this.render();
      });
    }
    this.modal.querySelector('[data-hl-confirm]')?.addEventListener('click', () => {
      if (!this.pickItem) return;
      const res = this.cb.onList(slotIdx, this.pickItem, this.pickQty, chosenPrice);
      if (res.ok) {
        this.pickSlot = null;
        this.feedbackMsg = 'Ware eingestellt!';
      } else {
        this.feedbackMsg = res.message ?? 'Einstellen fehlgeschlagen.';
      }
      this.render();
    });
  }
}
