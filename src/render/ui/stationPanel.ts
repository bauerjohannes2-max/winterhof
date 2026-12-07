// ============================================================================
// Werkstatt-Produktions-Panel (Baustein 15, Vorbild Hay Day / Alpen-Holz-UI)
// Öffnet beim Antippen einer ausgepackten Werkstatt: zeigt Warteschlange,
// fertige Produkte zum Abholen sowie alle Rezepte mit Zutaten & Freischaltstufe.
// ============================================================================
import {
  CONTENT, craftSeconds, type GameState, type StationObject
} from '../../core';
import { bakeryIconSvg, clockIconSvg, coinIconSvg, itemIconHtml, moveIconSvg, spriteThumbnailUrl } from './uiIcons';

export interface StationRecipeIngredient {
  readonly id: string;
  readonly name: string;
  readonly have: number;
  readonly need: number;
  readonly ok: boolean;
}

export interface StationRecipeView {
  readonly itemId: string;
  readonly name: string;
  readonly unlocked: boolean;
  readonly unlockLevel: number;
  readonly canAfford: boolean;
  readonly queueFull: boolean;
  readonly seconds: number;
  readonly xp: number;
  readonly ingredients: readonly StationRecipeIngredient[];
}

/** Reine Statusberechnung je Rezept (ohne DOM), für Panel-Darstellung & Unit-Tests. */
export function stationRecipeState(
  state: Readonly<GameState>,
  station: Readonly<StationObject>,
  itemId: string
): StationRecipeView {
  const it = CONTENT.items[itemId];
  const stDef = CONTENT.stations[station.type];
  const unlockLevel = it?.unlockLevel ?? 1;
  const unlocked = state.level >= unlockLevel;
  const ingredients: StationRecipeIngredient[] = Object.entries(it?.ingredients ?? {}).map(([id, need]) => {
    const have = state.inventory[id] ?? 0;
    return {
      id,
      name: CONTENT.items[id]?.name ?? id,
      have,
      need,
      ok: have >= need
    };
  });
  const canAfford = ingredients.every((ing) => ing.ok);
  const queueFull = station.queue.length >= (stDef?.queueSlots ?? 2);
  return {
    itemId,
    name: it?.name ?? itemId,
    unlocked,
    unlockLevel,
    canAfford,
    queueFull,
    seconds: craftSeconds(station, itemId),
    xp: it?.xp ?? 0,
    ingredients
  };
}

export interface StationPanelCallbacks {
  getState(): Readonly<GameState>;
  getNow(): number;
  onStartCraft(station: StationObject, itemId: string): { ok: boolean; message?: string };
  onCollect(station: StationObject): { ok: boolean; message?: string };
  onMove(station: StationObject): void;
  onSyncNeeded?(): void;
  onBeforeOpen?(): void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return rest === 0 ? `${m}m` : `${m}m ${rest}s`;
}

export class StationPanel {
  private readonly root: HTMLElement;
  private stationId: string | null = null;
  private feedbackMsg = '';
  private nextFinishAt: number | null = null;
  private activeStartAt = 0;
  private activeEndAt = 0;
  private liveTimeEl: HTMLElement | null = null;
  private liveBarEl: HTMLElement | null = null;

  constructor(private readonly cb: StationPanelCallbacks) {
    this.root = document.createElement('div');
    this.root.id = 'werkstatt-panel';
    this.root.hidden = true;
    document.body.appendChild(this.root);

    this.root.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => e.stopPropagation());
  }

  get isOpen(): boolean {
    return this.stationId !== null;
  }

  open(station: StationObject): void {
    this.cb.onBeforeOpen?.();
    this.stationId = station.id;
    this.feedbackMsg = '';
    this.render();
  }

  close(): void {
    this.stationId = null;
    this.feedbackMsg = '';
    this.nextFinishAt = null;
    this.liveTimeEl = null;
    this.liveBarEl = null;
    this.root.hidden = true;
    this.root.innerHTML = '';
    delete this.root.dataset['stationId'];
    delete this.root.dataset['stationType'];
  }

  refresh(): void {
    if (!this.stationId) return;
    this.render();
  }

  tick(now: number): void {
    if (!this.stationId) return;
    if (this.nextFinishAt !== null && now >= this.nextFinishAt) {
      this.cb.onSyncNeeded?.();
      this.render();
      return;
    }
    if (this.liveTimeEl && this.activeEndAt > now) {
      this.liveTimeEl.textContent = formatDuration((this.activeEndAt - now) / 1000);
      if (this.liveBarEl && this.activeEndAt > this.activeStartAt) {
        const pct = Math.max(0, Math.min(100, Math.round(((now - this.activeStartAt) / (this.activeEndAt - this.activeStartAt)) * 100)));
        this.liveBarEl.style.width = `${pct}%`;
      }
    }
  }

  destroy(): void {
    this.root.remove();
  }

  private currentStation(): StationObject | null {
    if (!this.stationId) return null;
    const obj = this.cb.getState().objects.find((o) => o.id === this.stationId);
    return obj && obj.kind === 'station' ? obj : null;
  }

  private render(): void {
    const st = this.currentStation();
    if (!st || st.wrapped) {
      this.close();
      return;
    }
    const state = this.cb.getState();
    const now = this.cb.getNow();
    const def = CONTENT.stations[st.type];
    if (!def) {
      this.close();
      return;
    }

    this.root.hidden = false;
    this.root.dataset['stationId'] = st.id;
    this.root.dataset['stationType'] = st.type;
    this.nextFinishAt = null;
    this.liveTimeEl = null;
    this.liveBarEl = null;

    const thumb = spriteThumbnailUrl(st.type);
    const iconHtml = thumb
      ? `<img class="st-thumb" src="${thumb}" alt="" />`
      : bakeryIconSvg(26);

    const readyCount = st.ready.length;
    const readyFirst = readyCount > 0 ? (CONTENT.items[st.ready[0] ?? '']?.name ?? st.ready[0] ?? '') : '';
    const collectBtn = readyCount > 0
      ? `<button type="button" class="ob-btn gold" data-st-collect><span>Abholen</span><span class="ob-sub">${itemIconHtml(st.ready[0] ?? '', 18)}<span>${readyCount}× ${readyFirst}</span></span></button>`
      : '';

    const slotsHtml: string[] = [];
    for (let i = 0; i < def.queueSlots; i++) {
      const job = st.queue[i];
      if (!job) {
        slotsHtml.push('<div class="st-slot leer">Frei</div>');
        continue;
      }
      const name = CONTENT.items[job.item]?.name ?? job.item;
      if (i === 0 && job.endAt !== null && job.startAt !== null) {
        this.nextFinishAt = job.endAt;
        this.activeStartAt = job.startAt;
        this.activeEndAt = job.endAt;
        const pct = Math.max(0, Math.min(100, Math.round(((now - job.startAt) / Math.max(1, job.endAt - job.startAt)) * 100)));
        slotsHtml.push(`<div class="st-slot aktiv">
          <div class="st-slot-kopf">
            ${itemIconHtml(job.item, 30)}
            <div class="st-slot-meta">
              <div class="st-slot-name">${name}</div>
              <div class="st-slot-zeit" data-st-zeit>${formatDuration((job.endAt - now) / 1000)}</div>
            </div>
          </div>
          <div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div>
        </div>`);
      } else {
        slotsHtml.push(`<div class="st-slot wartet">
          <div class="st-slot-kopf">
            ${itemIconHtml(job.item, 28)}
            <div class="st-slot-meta">
              <div class="st-slot-name">${name}</div>
              <span class="hm-sub">Wartet</span>
            </div>
          </div>
        </div>`);
      }
    }

    const recipesHtml = def.recipes.map((itemId) => {
      const r = stationRecipeState(state, st, itemId);
      const ingHtml = r.ingredients.map((ing) => (
        `<span class="hm-ware ${ing.ok ? 'da' : 'fehlt'}" title="${ing.name}">${itemIconHtml(ing.id, 18)}<span>${ing.have}/${ing.need}</span></span>`
      )).join('');
      const actionBtn = !r.unlocked
        ? `<button type="button" class="ob-btn knapp" disabled><span>Stufe ${r.unlockLevel}</span></button>`
        : `<button type="button" class="ob-btn ${r.canAfford && !r.queueFull ? 'gruen' : 'knapp'}" data-st-craft="${r.itemId}">
            <span>Herstellen</span>
            <span class="ob-sub">+${r.xp} XP</span>
          </button>`;
      return `<div class="st-rezept${!r.unlocked ? ' gesperrt' : ''}">
        <div class="st-r-kopf">
          <div class="hm-ico-kreis klein">${itemIconHtml(r.itemId, 38)}</div>
          <div class="st-r-titel">
            <strong>${r.name}</strong>
            <span class="st-r-zeit">${clockIconSvg(12)} ${formatDuration(r.seconds)}</span>
          </div>
        </div>
        <div class="hm-waren">${ingHtml || `<span class="hm-sub">${coinIconSvg(11)} Frei</span>`}</div>
        ${actionBtn}
      </div>`;
    }).join('');

    this.root.innerHTML = `<div class="st-kopf">
      <div class="st-titel-wrap">${iconHtml}<div><div class="ob-titel">${def.name}</div><div class="ob-status">${st.queue.length}/${def.queueSlots} in Arbeit · ${readyCount} fertig</div></div></div>
      ${collectBtn}
      <button type="button" class="ob-btn" data-st-move aria-label="Verschieben">${moveIconSvg(20)}<span class="ob-sub">Schieben</span></button>
      <button type="button" class="hm-zu" data-st-zu aria-label="Schließen"></button>
    </div>
    ${this.feedbackMsg ? `<div class="hm-meldung">${this.feedbackMsg}</div>` : ''}
    <div class="st-schlange">${slotsHtml.join('')}</div>
    <div class="st-rezepte">${recipesHtml}</div>`;

    this.liveTimeEl = this.root.querySelector('[data-st-zeit]');
    this.liveBarEl = this.root.querySelector('.fw-balken');

    this.root.querySelector('[data-st-zu]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-st-move]')?.addEventListener('click', () => {
      const cur = this.currentStation();
      if (!cur) return;
      this.close();
      this.cb.onMove(cur);
    });
    this.root.querySelector('[data-st-collect]')?.addEventListener('click', () => {
      const cur = this.currentStation();
      if (!cur) return;
      const res = this.cb.onCollect(cur);
      this.feedbackMsg = res.ok ? '' : (res.message ?? 'Konnte nicht abholen.');
      this.render();
    });
    for (const btn of Array.from(this.root.querySelectorAll<HTMLButtonElement>('[data-st-craft]'))) {
      btn.addEventListener('click', () => {
        const cur = this.currentStation();
        const itemId = btn.dataset['stCraft'];
        if (!cur || !itemId) return;
        const res = this.cb.onStartCraft(cur, itemId);
        this.feedbackMsg = res.ok ? '' : (res.message ?? 'Herstellung nicht möglich.');
        this.render();
      });
    }
  }
}
