// ============================================================================
// Flache, schmale Hay-Day-Kontextleiste (Baustein 3D-4)
// Immer knapp, einzeilig/kompakt unten mittig (<= 96 px hoch auf Handy-Quer),
// damit die 3D-Welt beim Backen, Ernten, Füttern & Platzieren frei bleibt.
// ============================================================================
import {
  CONTENT,
  animalPrice,
  craftSeconds,
  dayKey,
  fieldGrowth,
  footprintOf,
  type FieldObject,
  type GameState,
  type MapObject,
  type PenObject,
  type StationObject
} from '../../core';
import { iconChicken, iconCoin, iconItem, iconMove, iconSickle, iconWheat } from './icons3d';

export type ContextMode =
  | { kind: 'none' }
  | { kind: 'object'; objectId: string }
  | { kind: 'build' }
  | { kind: 'place'; label: string; valid: boolean; reason: string; isNew: boolean };

export interface ContextActionCallbacks {
  onHarvest(fieldId: string): void;
  onPlant(fieldId: string, crop: string): void;
  onCollectPen(penId: string): void;
  onFeedPen(penId: string): void;
  onBuyAnimal(penId: string): void;
  onCraft(stationId: string, item: string): void;
  onCollectStation(stationId: string): void;
  onFulfillOrder(orderId: string): void;
  onClaimDaily(): void;
  onStartMove(objectId: string): void;
  onStartBuild(kind: 'field' | 'lantern' | 'snowman'): void;
  onConfirmPlace(): void;
  onCancelPlace(): void;
  onClose(): void;
}

function fmtSec(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r > 0 ? `${m}m ${r}s` : `${m}m`;
}

export class ContextBar3D {
  private readonly el: HTMLDivElement;
  private lastKey = '';
  private mode: ContextMode = { kind: 'none' };

  constructor(private readonly cb: ContextActionCallbacks) {
    this.el = document.createElement('div');
    this.el.id = 'kontext-leiste';
    this.el.hidden = true;
    document.body.appendChild(this.el);

    this.el.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      const act = target.dataset['action'];
      if (!act) return;
      const id = target.dataset['id'] ?? '';
      switch (act) {
        case 'close':
          this.cb.onClose();
          break;
        case 'harvest':
          this.cb.onHarvest(id);
          break;
        case 'plant':
          this.cb.onPlant(id, target.dataset['crop'] ?? 'wheat');
          break;
        case 'collect-pen':
          this.cb.onCollectPen(id);
          break;
        case 'feed-pen':
          this.cb.onFeedPen(id);
          break;
        case 'buy-animal':
          this.cb.onBuyAnimal(id);
          break;
        case 'craft':
          this.cb.onCraft(id, target.dataset['item'] ?? '');
          break;
        case 'collect-station':
          this.cb.onCollectStation(id);
          break;
        case 'deliver-order':
          this.cb.onFulfillOrder(id);
          break;
        case 'claim-daily':
          this.cb.onClaimDaily();
          break;
        case 'move':
          this.cb.onStartMove(id);
          break;
        case 'start-build':
          this.cb.onStartBuild((target.dataset['build'] as 'field' | 'lantern' | 'snowman') ?? 'field');
          break;
        case 'confirm-place':
          this.cb.onConfirmPlace();
          break;
        case 'cancel-place':
          this.cb.onCancelPlace();
          break;
      }
    });
  }

  get currentMode(): ContextMode {
    return this.mode;
  }

  setMode(mode: ContextMode, state: Readonly<GameState>, nowMs: number): void {
    this.mode = mode;
    if (mode.kind === 'none') {
      this.el.hidden = true;
      this.lastKey = '';
      return;
    }
    this.el.hidden = false;

    if (mode.kind === 'place') {
      const key = `place:${mode.label}:${mode.valid}:${mode.reason}`;
      if (key === this.lastKey) return;
      this.lastKey = key;
      this.el.innerHTML = `
        <div class="kb-row">
          <div class="kb-title">
            <strong>${mode.label}</strong>
            <span class="kb-sub ${mode.valid ? 'ok' : 'err'}">${mode.valid ? 'Frei – Wiese antippen' : mode.reason}</span>
          </div>
          <div class="kb-actions">
            <button type="button" class="kb-btn kb-green" data-action="confirm-place" ${mode.valid ? '' : 'disabled'}>✓ Fertig</button>
            <button type="button" class="kb-btn kb-cream" data-action="cancel-place">✕</button>
          </div>
        </div>
      `;
      return;
    }

    if (mode.kind === 'build') {
      const fieldCount = state.objects.filter((o) => o.kind === 'field').length;
      const fieldCost = CONTENT.field.cost + CONTENT.field.costStep * fieldCount;
      const lanternCost = CONTENT.decorations['lantern']?.cost ?? 40;
      const snowmanCost = CONTENT.decorations['snowman']?.cost ?? 60;
      const key = `build:${state.coins}:${fieldCount}`;
      if (key === this.lastKey) return;
      this.lastKey = key;
      this.el.innerHTML = `
        <div class="kb-row">
          <div class="kb-title"><strong>Bauen</strong><span class="kb-sub">Antippen &amp; setzen</span></div>
          <div class="kb-scroll">
            <button type="button" class="kb-btn kb-gold" data-action="start-build" data-build="field" ${state.coins < fieldCost || fieldCount >= CONTENT.field.maxCount ? 'disabled' : ''}>
              ${iconWheat(18)}<span>Feld</span><span class="kb-cost">${iconCoin(13)}${fieldCost}</span>
            </button>
            <button type="button" class="kb-btn kb-cream" data-action="start-build" data-build="lantern" ${state.coins < lanternCost ? 'disabled' : ''}>
              <span>Laterne</span><span class="kb-cost">${iconCoin(13)}${lanternCost}</span>
            </button>
            <button type="button" class="kb-btn kb-cream" data-action="start-build" data-build="snowman" ${state.coins < snowmanCost ? 'disabled' : ''}>
              <span>Schneemann</span><span class="kb-cost">${iconCoin(13)}${snowmanCost}</span>
            </button>
          </div>
          <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
        </div>
      `;
      return;
    }

    const obj = state.objects.find((o) => o.id === mode.objectId);
    if (!obj) {
      this.el.hidden = true;
      this.mode = { kind: 'none' };
      return;
    }

    if (obj.kind === 'field') {
      this.renderField(obj, state, nowMs);
    } else if (obj.kind === 'pen') {
      this.renderPen(obj, state);
    } else if (obj.kind === 'station') {
      this.renderStation(obj, state, nowMs);
    } else if (obj.type === 'wishlistBoard') {
      this.renderOrders(state, nowMs);
    } else if (obj.type === 'dailyChest') {
      this.renderDaily(state, nowMs);
    } else {
      this.renderSimpleProp(obj);
    }
  }

  private renderField(f: FieldObject, state: Readonly<GameState>, nowMs: number): void {
    const g = fieldGrowth(f, nowMs);
    if (g && g.ready) {
      const name = CONTENT.items[g.crop]?.name ?? g.crop;
      const key = `field:${f.id}:ready:${g.crop}`;
      if (key === this.lastKey) return;
      this.lastKey = key;
      this.el.innerHTML = `
        <div class="kb-row">
          <div class="kb-title">
            <strong>${name} (Reif)</strong>
            <span class="kb-sub">Tippen oder über Felder wischen</span>
          </div>
          <div class="kb-actions">
            <button type="button" class="kb-btn kb-green" data-action="harvest" data-id="${f.id}">
              ${iconSickle(18)}<span>Ernten</span>
            </button>
            <button type="button" class="kb-btn kb-cream" data-action="move" data-id="${f.id}" aria-label="Schieben">
              ${iconMove(16)}
            </button>
            <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
          </div>
        </div>
      `;
      return;
    }

    if (g && !g.ready) {
      const name = CONTENT.items[g.crop]?.name ?? g.crop;
      const pct = Math.round(g.progress * 100);
      const left = fmtSec(g.remainingMs);
      const timerEl = this.el.querySelector<HTMLElement>('[data-field-timer]');
      const fillEl = this.el.querySelector<HTMLElement>('[data-field-fill]');
      const key = `field:${f.id}:grow:${g.crop}`;
      if (key === this.lastKey && timerEl && fillEl) {
        timerEl.textContent = left;
        fillEl.style.width = `${pct}%`;
        return;
      }
      this.lastKey = key;
      this.el.innerHTML = `
        <div class="kb-row">
          <div class="kb-title">
            <strong>${name} wächst</strong>
            <div class="kb-prog"><div class="kb-prog-fill" data-field-fill style="width:${pct}%"></div></div>
          </div>
          <span class="kb-timer" data-field-timer>${left}</span>
          <div class="kb-actions">
            <button type="button" class="kb-btn kb-cream" data-action="move" data-id="${f.id}" aria-label="Schieben">
              ${iconMove(16)}
            </button>
            <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
          </div>
        </div>
      `;
      return;
    }

    // Leeres Feld: Saat-Chips (kompakt)
    const crops = Object.values(CONTENT.items)
      .filter((it) => it.category === 'crop' && it.unlockLevel <= state.level)
      .slice(0, 4);
    const invKey = crops.map((c) => `${c.id}:${state.inventory[c.id] ?? 0}`).join(',');
    const key = `field:${f.id}:empty:${invKey}:${state.coins}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const btns = crops
      .map((c) => {
        const have = state.inventory[c.id] ?? 0;
        const costLabel = have > 0 ? `×${have}` : `${iconCoin(12)}${c.seedCost ?? 0}`;
        const can = have > 0 || state.coins >= (c.seedCost ?? 0);
        return `
          <button type="button" class="kb-btn kb-gold" data-action="plant" data-id="${f.id}" data-crop="${c.id}" ${can ? '' : 'disabled'}>
            ${iconItem(c.id, 18)}<span>${c.name}</span><span class="kb-cost">${costLabel}</span>
          </button>
        `;
      })
      .join('');

    this.el.innerHTML = `
      <div class="kb-row">
        <div class="kb-title"><strong>Ackerfeld</strong><span class="kb-sub">Wischen sät in Serie</span></div>
        <div class="kb-scroll">${btns}</div>
        <button type="button" class="kb-btn kb-cream" data-action="move" data-id="${f.id}" aria-label="Schieben">${iconMove(16)}</button>
        <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
      </div>
    `;
  }

  private renderPen(pen: PenObject, state: Readonly<GameState>): void {
    const def = CONTENT.pens[pen.type];
    const aDef = def ? CONTENT.animals[def.animal] : undefined;
    if (!def || !aDef) return;
    const readyCount = pen.animals.filter((a) => a.state === 'ready').length;
    const hungryCount = pen.animals.filter((a) => a.state === 'hungry').length;
    const wheatHave = state.inventory[aDef.feedItem] ?? 0;
    const nextPrice = animalPrice(state, aDef.id);
    const canBuy = pen.animals.length < def.capacity && state.coins >= nextPrice;

    const key = `pen:${pen.id}:${pen.animals.length}:${readyCount}:${hungryCount}:${wheatHave}:${state.coins}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.el.innerHTML = `
      <div class="kb-row">
        <div class="kb-title">
          <strong>${def.name}</strong>
          <span class="kb-sub">${pen.animals.length}/${def.capacity} Hühner</span>
        </div>
        <div class="kb-scroll">
          ${readyCount > 0 ? `<button type="button" class="kb-btn kb-green" data-action="collect-pen" data-id="${pen.id}">${iconItem(aDef.produceItem, 18)}<span>Eier holen (${readyCount})</span></button>` : ''}
          ${hungryCount > 0 ? `<button type="button" class="kb-btn kb-gold" data-action="feed-pen" data-id="${pen.id}" ${wheatHave < aDef.feedQty ? 'disabled' : ''}>${iconWheat(17)}<span>Füttern (${hungryCount})</span></button>` : ''}
          ${pen.animals.length < def.capacity ? `<button type="button" class="kb-btn kb-cream" data-action="buy-animal" data-id="${pen.id}" ${canBuy ? '' : 'disabled'}>${iconChicken(17)}<span>+ Huhn</span><span class="kb-cost">${iconCoin(12)}${nextPrice}</span></button>` : ''}
        </div>
        <button type="button" class="kb-btn kb-cream" data-action="move" data-id="${pen.id}" aria-label="Schieben">${iconMove(16)}</button>
        <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
      </div>
    `;
  }

  private renderStation(st: StationObject, state: Readonly<GameState>, nowMs: number): void {
    const def = CONTENT.stations[st.type];
    if (!def) return;
    const activeJob = st.queue[0];
    const remMs = activeJob?.endAt ? Math.max(0, activeJob.endAt - nowMs) : 0;

    // Timer-Text ohne Rebuild aktualisieren, wenn Struktur unverändert ist
    const queueKey = `${st.ready.join(',')}|${st.queue.map((q) => q.item).join(',')}`;
    const invSig = def.recipes
      .filter((r) => (CONTENT.items[r]?.unlockLevel ?? 99) <= state.level)
      .map((r) => `${r}:${Object.entries(CONTENT.items[r]?.ingredients ?? {}).map(([k, v]) => `${k}=${state.inventory[k] ?? 0}/${v}`).join(';')}`)
      .join('|');
    const key = `station:${st.id}:${queueKey}:${invSig}:${state.level}`;

    const timerEl = this.el.querySelector<HTMLElement>('[data-station-timer]');
    if (key === this.lastKey && timerEl) {
      timerEl.textContent = activeJob ? fmtSec(remMs) : 'Bereit';
      return;
    }
    this.lastKey = key;

    const statusBadge =
      st.ready.length > 0
        ? `<button type="button" class="kb-btn kb-green" data-action="collect-station" data-id="${st.id}">${iconItem(st.ready[0] ?? 'butterplaetzchen', 18)}<span>Abholen (${st.ready.length})</span></button>`
        : activeJob
          ? `<div class="kb-slot-chip">${iconItem(activeJob.item, 17)}<span data-station-timer>${fmtSec(remMs)}</span>${st.queue.length > 1 ? `<small>+${st.queue.length - 1}</small>` : ''}</div>`
          : `<span class="kb-sub">1 Tipp startet</span>`;

    const recipes = def.recipes
      .map((id) => CONTENT.items[id])
      .filter((it): it is NonNullable<typeof it> => Boolean(it))
      .filter((it) => it.unlockLevel <= state.level)
      .slice(0, 3);

    const recipeBtns = recipes
      .map((it) => {
        const ingList = Object.entries(it.ingredients ?? {});
        const canMake =
          st.queue.length < def.queueSlots &&
          ingList.every(([reqId, qty]) => (state.inventory[reqId] ?? 0) >= qty);
        const ingChips = ingList
          .map(([reqId, qty]) => {
            const have = state.inventory[reqId] ?? 0;
            const cls = have >= qty ? 'ok' : 'miss';
            return `<span class="kb-ing ${cls}">${iconItem(reqId, 13)}${have}/${qty}</span>`;
          })
          .join('');
        const sec = craftSeconds(st, it.id);
        return `
          <button type="button" class="kb-btn kb-gold kb-recipe" data-action="craft" data-id="${st.id}" data-item="${it.id}" ${canMake ? '' : 'disabled'}>
            ${iconItem(it.id, 18)}
            <div class="kb-rec-info">
              <span>${it.name} <small>(${sec}s)</small></span>
              <div class="kb-ings">${ingChips}</div>
            </div>
          </button>
        `;
      })
      .join('');

    this.el.innerHTML = `
      <div class="kb-row">
        <div class="kb-title"><strong>${def.name}</strong>${statusBadge}</div>
        <div class="kb-scroll">${recipeBtns}</div>
        <button type="button" class="kb-btn kb-cream" data-action="move" data-id="${st.id}" aria-label="Schieben">${iconMove(16)}</button>
        <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
      </div>
    `;
  }

  private renderOrders(state: Readonly<GameState>, nowMs: number): void {
    const visible = state.orders.filter((o) => o.availableAt <= nowMs).slice(0, 3);
    const key = `orders:${visible.map((o) => `${o.id}:${o.lines.map((l) => `${l.item}=${state.inventory[l.item] ?? 0}/${l.qty}`).join(',')}`).join('|')}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const cards =
      visible.length === 0
        ? `<span class="kb-sub">Neue Wünsche kommen gleich</span>`
        : visible
            .map((o) => {
              const ok = o.lines.every((l) => (state.inventory[l.item] ?? 0) >= l.qty);
              const lines = o.lines
                .map((l) => `${iconItem(l.item, 15)}<span>${state.inventory[l.item] ?? 0}/${l.qty}</span>`)
                .join('');
              return `
                <button type="button" class="kb-btn ${ok ? 'kb-green' : 'kb-cream'}" data-action="deliver-order" data-id="${o.id}" ${ok ? '' : 'disabled'}>
                  <div class="kb-ings">${lines}</div>
                  <span class="kb-cost">${iconCoin(13)}${o.coins}</span>
                </button>
              `;
            })
            .join('');

    this.el.innerHTML = `
      <div class="kb-row">
        <div class="kb-title"><strong>Wunschtafel</strong><span class="kb-sub">1 Tipp liefert</span></div>
        <div class="kb-scroll">${cards}</div>
        <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
      </div>
    `;
  }

  private renderDaily(state: Readonly<GameState>, nowMs: number): void {
    const today = dayKey(nowMs);
    const ready = state.daily.lastDay !== today;
    const key = `daily:${ready}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.el.innerHTML = `
      <div class="kb-row">
        <div class="kb-title">
          <strong>Tagestruhe</strong>
          <span class="kb-sub">${ready ? 'Tägliches Geschenk wartet!' : 'Heute schon abgeholt'}</span>
        </div>
        <div class="kb-actions">
          ${ready ? `<button type="button" class="kb-btn kb-gold" data-action="claim-daily">${iconCoin(16)}<span>Öffnen</span></button>` : ''}
          <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
        </div>
      </div>
    `;
  }

  private renderSimpleProp(obj: MapObject): void {
    const name =
      CONTENT.decorations[obj.type]?.name ??
      (obj.type === 'chalet'
        ? 'Winter-Chalet'
        : obj.type === 'christmasTree'
          ? 'Weihnachtsbaum'
          : obj.type === 'farmStand'
            ? 'Hofladen'
            : obj.type === 'sleigh'
              ? 'Rentier-Schlitten'
              : obj.type === 'mailbox'
                ? 'Winterpost'
                : obj.type);
    const movable = !CONTENT.map.fixed.includes(obj.type);
    const fp = footprintOf(obj);
    const key = `prop:${obj.id}:${movable}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.el.innerHTML = `
      <div class="kb-row">
        <div class="kb-title"><strong>${name}</strong><span class="kb-sub">${fp.w}×${fp.h} Kacheln</span></div>
        <div class="kb-actions">
          ${movable ? `<button type="button" class="kb-btn kb-cream" data-action="move" data-id="${obj.id}">${iconMove(16)}<span>Schieben</span></button>` : ''}
          <button type="button" class="kb-close" data-action="close" aria-label="Schließen">✕</button>
        </div>
      </div>
    `;
  }

  destroy(): void {
    this.el.remove();
  }
}
