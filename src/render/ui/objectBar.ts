// ============================================================================
// Objekt-Aktionsleiste (Baustein 12, Vorbild Hay Day / Clash of Clans)
// Öffnet beim Antippen von Tiergehegen, Werkstätten, Deko, Hof-Gebäuden & Hindernissen.
// Alle Tippziele ≥ 48×48 px, Viewport-geklemmt, automatische Status-Aktualisierung.
// ============================================================================
import {
  animalPrice, clearCost, CONTENT, dayKey, isPlotOwned, obstacleDef, plotIdAt, sledDogBonusFactor, terrainMap,
  type GameState, type MapObject, type PenObject, type StationObject
} from '../../core';
import type { Camera } from '../camera/camera';
import { placement } from '../scene/objects';
import { isMovableObject } from '../scene/placement';
import { coinIconSvg, itemIconHtml, landPlotIconSvg, moveIconSvg, plusBadgeIconSvg, storeCrateIconSvg } from './uiIcons';

export interface ObjectBarCallbacks {
  getState(): Readonly<GameState>;
  getNow(): number;
  onFeedPen(pen: PenObject): void;
  onCollectPen(pen: PenObject): void;
  onBuyAnimal?(pen: PenObject): void;
  onUnwrapStation(station: StationObject): void;
  onCollectStation(station: StationObject): void;
  onClaimDaily(): void;
  onClearObstacle(obj: MapObject, buyMissing: boolean): void;
  onInspectPlot?(plotId: string): void;
  onMove(obj: MapObject): void;
  onStoreDeco(obj: MapObject): void;
  onOpenOrders?(): void;
  onOpenGondola?(): void;
}

const PROP_NAMES: Record<string, string> = {
  chalet: 'Winter-Chalet',
  christmasTree: 'Weihnachtsbaum',
  farmStand: 'Hofladen',
  wishlistBoard: 'Wunschtafel',
  sleigh: 'Lieferschlitten',
  mailbox: 'Briefkasten',
  dailyChest: 'Tagestruhe'
};

export function objectLabel(obj: Pick<MapObject, 'kind' | 'type'>): string {
  if (obj.kind === 'field') return 'Ackerfeld';
  if (obj.kind === 'pen') return CONTENT.pens[obj.type]?.name ?? obj.type;
  if (obj.kind === 'station') return CONTENT.stations[obj.type]?.name ?? obj.type;
  if (obj.kind === 'deco') return CONTENT.decorations[obj.type]?.name ?? obj.type;
  if (obj.kind === 'obstacle') return CONTENT.obstacles[obj.type]?.name ?? obj.type;
  return PROP_NAMES[obj.type] ?? obj.type;
}

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return rest === 0 ? `${m}m` : `${m}m ${rest}s`;
}

export class ObjectBar {
  private readonly root: HTMLElement;
  private readonly camera: Camera;
  private readonly cb: ObjectBarCallbacks;

  private selectedId: string | null = null;
  private nextReadyAt: number | null = null;
  private liveTimeEl: HTMLElement | null = null;
  private liveBarEl: HTMLElement | null = null;
  private liveStartAt = 0;
  private liveEndAt = 0;

  constructor(camera: Camera, cb: ObjectBarCallbacks) {
    this.camera = camera;
    this.cb = cb;
    this.root = document.createElement('div');
    this.root.id = 'objekt-leiste';
    this.root.hidden = true;
    document.body.appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.selectedId !== null;
  }

  open(obj: MapObject): void {
    this.selectedId = obj.id;
    this.render();
  }

  close(): void {
    this.selectedId = null;
    this.nextReadyAt = null;
    this.liveTimeEl = null;
    this.liveBarEl = null;
    this.root.hidden = true;
    this.root.innerHTML = '';
    delete this.root.dataset['objektId'];
    delete this.root.dataset['objektArt'];
    delete this.root.dataset['objektTyp'];
  }

  refresh(): void {
    if (!this.selectedId) return;
    this.render();
  }

  tick(now: number): void {
    if (!this.selectedId) return;
    const obj = this.currentObject();
    if (!obj) { this.close(); return; }
    this.positionAt(obj);

    if (this.nextReadyAt !== null && now >= this.nextReadyAt) {
      this.render();
      return;
    }
    if (this.liveTimeEl && this.liveEndAt > now) {
      this.liveTimeEl.textContent = formatDuration(this.liveEndAt - now);
      if (this.liveBarEl && this.liveEndAt > this.liveStartAt) {
        const p = Math.max(0, Math.min(1, (now - this.liveStartAt) / (this.liveEndAt - this.liveStartAt)));
        this.liveBarEl.style.width = `${Math.round(p * 100)}%`;
      }
    }
  }

  destroy(): void {
    this.root.remove();
  }

  private currentObject(): MapObject | null {
    if (!this.selectedId) return null;
    return this.cb.getState().objects.find((o) => o.id === this.selectedId) ?? null;
  }

  private render(): void {
    const obj = this.currentObject();
    if (!obj) { this.close(); return; }
    const state = this.cb.getState();
    const now = this.cb.getNow();

    this.root.hidden = false;
    this.root.dataset['objektId'] = obj.id;
    this.root.dataset['objektArt'] = obj.kind;
    this.root.dataset['objektTyp'] = obj.type;
    this.nextReadyAt = null;
    this.liveTimeEl = null;
    this.liveBarEl = null;

    let sub = '';
    let progressHtml = '';
    const buttons: string[] = [];

    if (obj.kind === 'pen') {
      const pdef = CONTENT.pens[obj.type];
      const adef = pdef ? CONTENT.animals[pdef.animal] : undefined;
      const ready = obj.animals.filter((a) => a.state === 'ready').length;
      const hungry = obj.animals.filter((a) => a.state === 'hungry').length;
      const producing = obj.animals.filter((a) => a.state === 'producing');
      const tipPct = obj.type === 'husky_pen' ? Math.round(sledDogBonusFactor(state) * 100) : 0;
      sub = `${obj.animals.length}/${pdef?.capacity ?? 6} ${adef?.name ?? 'Tiere'}${tipPct > 0 ? ` · +${tipPct} % Trinkgeld` : ''}`;

      if (ready > 0 && adef) {
        const prodName = CONTENT.items[adef.produceItem]?.name ?? adef.produceItem;
        buttons.push(`<button type="button" class="ob-btn gold" data-aktion="abholen"><span>Abholen</span><span class="ob-sub">${itemIconHtml(adef.produceItem, 16)}<span>${ready}× ${prodName}</span></span></button>`);
      }
      if (hungry > 0 && adef) {
        const feedName = CONTENT.items[adef.feedItem]?.name ?? adef.feedItem;
        const have = state.inventory[adef.feedItem] ?? 0;
        const need = adef.feedQty;
        buttons.push(`<button type="button" class="ob-btn gruen${have < need ? ' knapp' : ''}" data-aktion="fuettern"><span>Füttern</span><span class="ob-sub">${itemIconHtml(adef.feedItem, 16)}<span>${feedName} ${have}/${need}</span></span></button>`);
      }
      if (ready === 0 && hungry === 0 && producing.length > 0 && adef) {
        const nextEnd = Math.min(...producing.map((a) => a.readyAt));
        const durMs = adef.produceTime * 1000;
        this.nextReadyAt = nextEnd;
        this.liveStartAt = nextEnd - durMs;
        this.liveEndAt = nextEnd;
        const pct = Math.max(0, Math.min(100, Math.round(((now - this.liveStartAt) / Math.max(1, durMs)) * 100)));
        progressHtml = `<div class="ob-fortschritt"><span data-ob-zeit>${formatDuration(nextEnd - now)}</span><div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div></div>`;
      } else if (obj.animals.length === 0) {
        sub = 'Gehege leer';
      }
      if (adef && pdef && obj.animals.length < pdef.capacity && state.level >= adef.unlockLevel && this.cb.onBuyAnimal) {
        const price = animalPrice(state, adef.id);
        const cls = obj.animals.length === 0 && state.coins >= price
          ? 'ob-btn gold'
          : `ob-btn${state.coins < price ? ' knapp' : ''}`;
        buttons.push(`<button type="button" class="${cls}" data-aktion="tier-kaufen">${plusBadgeIconSvg(16)}<span>${adef.name}</span><span class="ob-sub">${price} ${coinIconSvg(11)}</span></button>`);
      }
    } else if (obj.kind === 'station') {
      const def = CONTENT.stations[obj.type];
      if (obj.wrapped) {
        sub = 'Bereit zum Auspacken';
        buttons.push('<button type="button" class="ob-btn gold" data-aktion="auspacken"><span>Auspacken</span><span class="ob-sub">+20 XP</span></button>');
      } else if (obj.ready.length > 0) {
        const first = CONTENT.items[obj.ready[0] ?? '']?.name ?? obj.ready[0] ?? '';
        sub = `${obj.ready.length} fertig`;
        buttons.push(`<button type="button" class="ob-btn gold" data-aktion="station-abholen"><span>Abholen</span><span class="ob-sub">${itemIconHtml(obj.ready[0] ?? '', 16)}<span>${obj.ready.length}× ${first}</span></span></button>`);
      } else if (obj.queue[0]?.endAt) {
        const job = obj.queue[0];
        const name = CONTENT.items[job.item]?.name ?? job.item;
        sub = `${name} in Arbeit`;
        this.nextReadyAt = job.endAt;
        this.liveStartAt = job.startAt ?? now;
        this.liveEndAt = job.endAt ?? now;
        const pct = Math.max(0, Math.min(100, Math.round(((now - this.liveStartAt) / Math.max(1, this.liveEndAt - this.liveStartAt)) * 100)));
        progressHtml = `<div class="ob-fortschritt"><span data-ob-zeit>${formatDuration(this.liveEndAt - now)}</span><div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div></div>`;
      } else {
        sub = def ? `Bereit (${def.recipes.length} Rezepte)` : 'Bereit';
      }
    } else if (obj.kind === 'prop') {
      if (obj.type === 'dailyChest') {
        const claimed = state.daily.lastDay === dayKey(now);
        sub = claimed ? 'Heute schon geöffnet' : 'Tägliche Überraschung';
        if (!claimed) {
          buttons.push('<button type="button" class="ob-btn gold" data-aktion="oeffnen"><span>Öffnen</span><span class="ob-sub">Geschenk</span></button>');
        }
      } else if (obj.type === 'wishlistBoard' && this.cb.onOpenOrders) {
        sub = 'Lieferungen';
        buttons.push('<button type="button" class="ob-btn gold" data-aktion="auftraege"><span>Aufträge</span><span class="ob-sub">Öffnen</span></button>');
      } else if (obj.type === 'sleigh' && (this.cb.onOpenOrders || this.cb.onOpenGondola)) {
        sub = 'Fest am Hofplatz';
        if (this.cb.onOpenOrders) buttons.push('<button type="button" class="ob-btn gold" data-aktion="auftraege"><span>Aufträge</span><span class="ob-sub">Liefern</span></button>');
        if (this.cb.onOpenGondola) {
          const unlocked = state.level >= CONTENT.gondola.unlockLevel;
          buttons.push(`<button type="button" class="ob-btn${unlocked ? ' gruen' : ' knapp'}" data-aktion="bergbahn"><span>Bergbahn</span><span class="ob-sub">${unlocked ? 'Gondel' : `Ab St. ${CONTENT.gondola.unlockLevel}`}</span></button>`);
        }
      } else if (obj.type === 'mailbox' && this.cb.onOpenOrders) {
        sub = 'Fest am Hofplatz';
        buttons.push('<button type="button" class="ob-btn gold" data-aktion="auftraege"><span>Aufträge</span><span class="ob-sub">Öffnen</span></button>');
      } else {
        sub = isMovableObject(obj) ? 'Tippen oder lang halten' : 'Fest am Hofplatz';
      }
    } else if (obj.kind === 'deco') {
      sub = CONTENT.decorations[obj.type]?.group === 'path' ? 'Wegplatte' : 'Dekoration';
    } else if (obj.kind === 'obstacle') {
      const def = obstacleDef(obj);
      const zone = terrainMap().tileAt(obj.gx, obj.gy)?.zone ?? '';
      const owned = isPlotOwned(zone, state);
      if (!owned) {
        sub = 'Erst das Land kaufen';
        const pid = plotIdAt(obj.gx, obj.gy);
        if (pid && this.cb.onInspectPlot) {
          buttons.push(`<button type="button" class="ob-btn gold" data-aktion="land-ansehen" data-plot-id="${pid}">${landPlotIconSvg(18)}<span class="ob-sub">Land</span></button>`);
        }
      } else if (def) {
        const cost = clearCost(state, def);
        const toolName = CONTENT.items[def.tool]?.name ?? def.tool;
        const lack = cost.missing[def.tool] ?? 0;
        sub = `${def.toolQty}× ${toolName} · +${def.xp} XP`;
        const label = lack > 0 ? `${cost.coins} Münzen` : 'Bereit';
        buttons.push(`<button type="button" class="ob-btn ${lack > 0 ? 'gold' : 'gruen'}" data-aktion="raeumen" data-buy="${lack > 0 ? '1' : '0'}"><span>Räumen</span><span class="ob-sub">${itemIconHtml(def.tool, 16)}<span>${label}</span></span></button>`);
      }
    }

    if (isMovableObject(obj)) {
      buttons.push(`<button type="button" class="ob-btn" data-aktion="verschieben" aria-label="Verschieben">${moveIconSvg(20)}<span class="ob-sub">Schieben</span></button>`);
    }
    if (obj.kind === 'deco') {
      buttons.push(`<button type="button" class="ob-btn" data-aktion="einlagern" aria-label="Einlagern">${storeCrateIconSvg(20)}<span class="ob-sub">Lager</span></button>`);
    }

    this.root.innerHTML = `<div class="ob-karte">
      <div class="ob-kopf">
        <div class="ob-titel">${objectLabel(obj)}</div>
        ${sub ? `<div class="ob-status">${sub}</div>` : ''}
        ${progressHtml}
      </div>
      ${buttons.length > 0 ? `<div class="ob-tasten">${buttons.join('')}</div>` : ''}
    </div>`;

    this.liveTimeEl = this.root.querySelector('[data-ob-zeit]');
    this.liveBarEl = this.root.querySelector('.fw-balken');

    for (const btn of Array.from(this.root.querySelectorAll<HTMLButtonElement>('[data-aktion]'))) {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cur = this.currentObject();
        if (!cur) return;
        const act = btn.dataset['aktion'];
        if (act === 'abholen' && cur.kind === 'pen') this.cb.onCollectPen(cur);
        else if (act === 'fuettern' && cur.kind === 'pen') this.cb.onFeedPen(cur);
        else if (act === 'tier-kaufen' && cur.kind === 'pen') this.cb.onBuyAnimal?.(cur);
        else if (act === 'auspacken' && cur.kind === 'station') this.cb.onUnwrapStation(cur);
        else if (act === 'station-abholen' && cur.kind === 'station') this.cb.onCollectStation(cur);
        else if (act === 'oeffnen') this.cb.onClaimDaily();
        else if (act === 'auftraege') { this.close(); this.cb.onOpenOrders?.(); }
        else if (act === 'bergbahn') { this.close(); this.cb.onOpenGondola?.(); }
        else if (act === 'raeumen') this.cb.onClearObstacle(cur, btn.dataset['buy'] === '1');
        else if (act === 'land-ansehen') {
          const pid = btn.dataset['plotId'];
          if (pid) { this.close(); this.cb.onInspectPlot?.(pid); }
        }
        else if (act === 'verschieben') this.cb.onMove(cur);
        else if (act === 'einlagern') this.cb.onStoreDeco(cur);
      });
    }

    this.positionAt(obj);
  }

  private positionAt(obj: MapObject): void {
    const p = placement(obj);
    const sc = this.camera.worldToScreen(p.ground.x, p.ground.y);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = this.root.offsetWidth || 210;
    const h = this.root.offsetHeight || 86;
    const pad = 12;
    const lift = Math.min(110, Math.max(46, p.height * this.camera.view.zoom * 0.65));
    let x = sc.x - w / 2;
    let y = sc.y - h - lift;
    if (y < pad) y = sc.y + 42;
    x = Math.max(pad, Math.min(vw - w - pad, x));
    y = Math.max(pad, Math.min(vh - h - pad, y));
    this.root.style.left = `${Math.round(x)}px`;
    this.root.style.top = `${Math.round(y)}px`;
  }
}
