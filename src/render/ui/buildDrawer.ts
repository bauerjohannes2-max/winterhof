// ============================================================================
// Bau-Schublade & Signatur-Werkstatt-Medaillon „Bauen“ (Baustein 12, Entsch. 79)
// - Geschnitztes Holz-&-Pergament-Design mit Schneehaube & Stechpalme
// - Jede Baukarte zeigt ihr echtes Spiel-Sprite-Thumbnail aus dem Atlas
// ============================================================================
import { CONTENT, countObjects, decoPrice, nextPen, type GameState } from '../../core';
import type { PlaceTarget } from './placementController';
import {
  buildMedallionIconSvg, coinIconSvg, crossIconSvg, hollyCornerSvg, pathTileIconSvg, snowCapSvg, spriteThumbnailUrl
} from './uiIcons';

export interface BuildDrawerCallbacks {
  getState(): Readonly<GameState>;
  onSelect(target: PlaceTarget): void;
  onBeforeOpen?(): void;
}

type TabId = 'stored' | 'hof' | 'deco';

interface DrawerCard {
  readonly target: PlaceTarget;
  readonly title: string;
  readonly sub: string;
  readonly badge: string;
  readonly locked: boolean;
}

export class BuildDrawer {
  private readonly fab: HTMLButtonElement;
  private readonly drawer: HTMLElement;
  private readonly cb: BuildDrawerCallbacks;

  private openState = false;
  private tab: TabId = 'deco';
  private suppressed = false;

  constructor(cb: BuildDrawerCallbacks) {
    this.cb = cb;

    this.fab = document.createElement('button');
    this.fab.type = 'button';
    this.fab.id = 'bau-knopf';
    this.fab.setAttribute('aria-label', 'Bauen und Platzieren öffnen');
    this.fab.innerHTML = `<span class="bau-schnee" aria-hidden="true"></span>${buildMedallionIconSvg()}<span class="bau-band">Bauen</span>`;
    document.body.appendChild(this.fab);

    this.drawer = document.createElement('div');
    this.drawer.id = 'bau-schublade';
    this.drawer.hidden = true;
    this.drawer.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(this.drawer);

    this.fab.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.fab.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.openState) this.close();
      else this.open();
    });
  }

  get isOpen(): boolean {
    return this.openState;
  }

  open(): void {
    this.cb.onBeforeOpen?.();
    const state = this.cb.getState();
    const hasStored = Object.values(state.storedDecos).some((n) => n > 0);
    if (this.tab === 'stored' && !hasStored) this.tab = 'deco';
    if (hasStored) this.tab = 'stored';
    this.openState = true;
    this.render();
  }

  close(): void {
    this.openState = false;
    this.drawer.hidden = true;
    this.drawer.innerHTML = '';
  }

  /** Blendet den Bau-Knopf aus, während ein Objekt verschoben/platziert wird. */
  setSuppressed(hidden: boolean): void {
    this.suppressed = hidden;
    this.fab.hidden = hidden;
    if (hidden) this.close();
  }

  refresh(): void {
    if (!this.openState || this.suppressed) return;
    this.render();
  }

  destroy(): void {
    this.fab.remove();
    this.drawer.remove();
  }

  private cardsForTab(tab: TabId, state: Readonly<GameState>): DrawerCard[] {
    if (tab === 'stored') {
      return Object.entries(state.storedDecos)
        .filter(([, q]) => q > 0)
        .map(([type, q]) => ({
          target: { action: 'placeStoredDeco' as const, type },
          title: CONTENT.decorations[type]?.name ?? type,
          sub: CONTENT.decorations[type]?.group === 'path' ? 'Wegplatte' : 'Aus Lager',
          badge: `${q}×`,
          locked: false
        }));
    }

    if (tab === 'hof') {
      const cards: DrawerCard[] = [];
      const fCfg = CONTENT.field;
      const fCount = countObjects(state, 'field');
      const fCost = fCfg.cost + fCfg.costStep * fCount;
      const fMax = fCount >= fCfg.maxCount;
      cards.push({
        target: { action: 'buyField', type: 'field' },
        title: `Ackerfeld (${fCount}/${fCfg.maxCount})`,
        sub: fMax ? 'Maximum' : state.level < fCfg.unlockLevel ? `Ab Stufe ${fCfg.unlockLevel}` : '2×2 Acker',
        badge: fMax ? 'Voll' : `${fCost} ${coinIconSvg(13)}`,
        locked: fMax || state.level < fCfg.unlockLevel || state.coins < fCost
      });

      for (const pen of Object.values(CONTENT.pens)) {
        const nxt = nextPen(state, pen.id);
        const locked = !nxt || state.level < nxt.level || state.coins < nxt.cost;
        cards.push({
          target: { action: 'buyPen', type: pen.id },
          title: pen.name,
          sub: !nxt ? 'Alle gebaut' : state.level < nxt.level ? `Ab Stufe ${nxt.level}` : `${pen.capacity} Plätze`,
          badge: !nxt ? 'Voll' : `${nxt.cost} ${coinIconSvg(13)}`,
          locked
        });
      }

      for (const st of Object.values(CONTENT.stations)) {
        if (countObjects(state, 'station', st.id) > 0) continue;
        cards.push({
          target: { action: 'buyStation', type: st.id },
          title: st.name,
          sub: state.level < st.unlockLevel ? `Ab Stufe ${st.unlockLevel}` : 'Werkstatt',
          badge: `${st.cost} ${coinIconSvg(13)}`,
          locked: state.level < st.unlockLevel || state.coins < st.cost
        });
      }
      return cards;
    }

    return Object.values(CONTENT.decorations)
      .slice()
      .sort((a, b) => a.unlockLevel - b.unlockLevel || a.cost - b.cost)
      .map((d) => {
        const price = decoPrice(state, d.id);
        const locked = state.level < d.unlockLevel || state.coins < price;
        return {
          target: { action: 'buyDeco' as const, type: d.id },
          title: d.name,
          sub: state.level < d.unlockLevel ? `Ab Stufe ${d.unlockLevel}` : d.group === 'path' ? 'Wegplatte' : 'Deko',
          badge: `${price} ${coinIconSvg(13)}`,
          locked
        };
      });
  }

  private thumbHtml(type: string): string {
    if (CONTENT.decorations[type]?.group === 'path') {
      return pathTileIconSvg(type);
    }
    const url = spriteThumbnailUrl(type);
    if (url) return `<img src="${url}" alt="" />`;
    return pathTileIconSvg(type);
  }

  private render(): void {
    const state = this.cb.getState();
    const storedCount = Object.values(state.storedDecos).reduce((s, n) => s + n, 0);
    const cards = this.cardsForTab(this.tab, state);

    this.drawer.hidden = false;
    this.drawer.innerHTML = `${snowCapSvg()}${hollyCornerSvg()}<div class="bd-kopf">
      <div class="bd-tabs">
        <button type="button" class="bd-tab${this.tab === 'stored' ? ' aktiv' : ''}" data-bd-tab="stored">Gelagert (${storedCount})</button>
        <button type="button" class="bd-tab${this.tab === 'hof' ? ' aktiv' : ''}" data-bd-tab="hof">Hof</button>
        <button type="button" class="bd-tab${this.tab === 'deco' ? ' aktiv' : ''}" data-bd-tab="deco">Deko &amp; Wege</button>
      </div>
      <div class="bd-muenzen">${state.coins} ${coinIconSvg(15)}</div>
      <button type="button" class="bd-zu" data-bd-zu aria-label="Bau-Schublade schließen">${crossIconSvg(18)}</button>
    </div>
    <div class="bd-liste">
      ${cards.length === 0
        ? '<div class="bd-leer">Noch keine Deko im Lager.</div>'
        : cards.map((c, idx) => `<button type="button" class="bd-karte${c.locked ? ' knapp' : ''}" data-bd-idx="${idx}" ${c.locked ? 'disabled' : ''}>
          <span class="bd-thumb">${this.thumbHtml(c.target.type)}</span>
          <span class="bd-name">${c.title}</span>
          <span class="bd-sub">${c.sub}</span>
          <span class="bd-badge">${c.badge}</span>
        </button>`).join('')}
    </div>`;

    this.drawer.querySelector('[data-bd-zu]')?.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    for (const tabBtn of Array.from(this.drawer.querySelectorAll<HTMLButtonElement>('[data-bd-tab]'))) {
      tabBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = tabBtn.dataset['bdTab'] as TabId | undefined;
        if (next) { this.tab = next; this.render(); }
      });
    }
    for (const cardBtn of Array.from(this.drawer.querySelectorAll<HTMLButtonElement>('[data-bd-idx]'))) {
      cardBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(cardBtn.dataset['bdIdx']);
        const picked = cards[idx];
        if (!picked || picked.locked) return;
        this.close();
        this.cb.onSelect(picked.target);
      });
    }
  }
}
