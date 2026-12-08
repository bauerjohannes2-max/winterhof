// ============================================================================
// Einheitliches, modernes Supercell-HUD (Baustein 3D-4)
// Kein Überstand, keine schweren Holzboxen: helle Creme-Pillen, runde Icons,
// sauberes Bestands-Popover und runder Bauen-Knopf unten rechts.
// ============================================================================
import { CONTENT, levelProgress, storageUsed, type GameState, type StorageKind } from '../../core';
import { iconBarn, iconBuild, iconCoin, iconItem, iconSilo, iconSound, iconStar } from './icons3d';

export type HudPulseTarget = 'coins' | 'silo' | 'barn' | 'level';

export interface HudCallbacks {
  onToggleBuild(): void;
  onToggleSound(): void;
}

export class Hud3D {
  private readonly root: HTMLDivElement;
  private readonly levelEl: HTMLDivElement;
  private readonly levelNumEl: HTMLSpanElement;
  private readonly xpFillEl: HTMLDivElement;
  private readonly coinsEl: HTMLDivElement;
  private readonly coinsValEl: HTMLSpanElement;
  private readonly siloEl: HTMLButtonElement;
  private readonly siloValEl: HTMLSpanElement;
  private readonly barnEl: HTMLButtonElement;
  private readonly barnValEl: HTMLSpanElement;
  private readonly soundBtn: HTMLButtonElement;
  private readonly buildBtn: HTMLButtonElement;
  private readonly popover: HTMLDivElement;
  private openStorage: StorageKind | null = null;
  private lastState: Readonly<GameState> | null = null;

  constructor(private readonly cb: HudCallbacks) {
    this.root = document.createElement('div');
    this.root.id = 'hud3d';
    this.root.innerHTML = `
      <div class="hud-top">
        <div id="hud-level" class="hud-pill hud-level">
          <span class="hud-ico hud-ico-gold">${iconStar(18)}</span>
          <div class="hud-lvl-col">
            <span id="hud-lvl-num" class="hud-val">Stufe 1</span>
            <div class="hud-xp-track"><div id="hud-xp-fill" class="hud-xp-fill"></div></div>
          </div>
        </div>
        <div class="hud-res">
          <div id="hud-coins" class="hud-pill">
            <span class="hud-ico hud-ico-gold">${iconCoin(18)}</span>
            <span id="hud-coins-val" class="hud-val">0</span>
          </div>
          <button id="hud-silo" type="button" class="hud-pill hud-btn-pill" aria-label="Silo öffnen">
            <span class="hud-ico hud-ico-red">${iconSilo(18)}</span>
            <span id="hud-silo-val" class="hud-val">0/0</span>
          </button>
          <button id="hud-barn" type="button" class="hud-pill hud-btn-pill" aria-label="Scheune öffnen">
            <span class="hud-ico hud-ico-red">${iconBarn(18)}</span>
            <span id="hud-barn-val" class="hud-val">0/0</span>
          </button>
        </div>
      </div>
      <div id="lager-popover" class="lager-pop" hidden></div>
      <div class="hud-bottom-right">
        <button id="btn-sound" type="button" class="hud-circle hud-circle-soft" aria-label="Ton umschalten"></button>
        <button id="btn-build" type="button" class="hud-circle hud-circle-green" aria-label="Bauen öffnen">${iconBuild(24)}</button>
      </div>
    `;
    document.body.appendChild(this.root);

    this.levelEl = this.root.querySelector('#hud-level') as HTMLDivElement;
    this.levelNumEl = this.root.querySelector('#hud-lvl-num') as HTMLSpanElement;
    this.xpFillEl = this.root.querySelector('#hud-xp-fill') as HTMLDivElement;
    this.coinsEl = this.root.querySelector('#hud-coins') as HTMLDivElement;
    this.coinsValEl = this.root.querySelector('#hud-coins-val') as HTMLSpanElement;
    this.siloEl = this.root.querySelector('#hud-silo') as HTMLButtonElement;
    this.siloValEl = this.root.querySelector('#hud-silo-val') as HTMLSpanElement;
    this.barnEl = this.root.querySelector('#hud-barn') as HTMLButtonElement;
    this.barnValEl = this.root.querySelector('#hud-barn-val') as HTMLSpanElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;
    this.buildBtn = this.root.querySelector('#btn-build') as HTMLButtonElement;
    this.popover = this.root.querySelector('#lager-popover') as HTMLDivElement;

    this.siloEl.addEventListener('click', () => this.toggleStorage('silo'));
    this.barnEl.addEventListener('click', () => this.toggleStorage('barn'));
    this.buildBtn.addEventListener('click', () => {
      this.closePopover();
      this.cb.onToggleBuild();
    });
    this.soundBtn.addEventListener('click', () => this.cb.onToggleSound());
  }

  private toggleStorage(kind: StorageKind): void {
    this.openStorage = this.openStorage === kind ? null : kind;
    this.renderPopover();
  }

  closePopover(): void {
    if (this.openStorage === null) return;
    this.openStorage = null;
    this.popover.hidden = true;
  }

  getTargetEl(target: HudPulseTarget): HTMLElement {
    switch (target) {
      case 'coins':
        return this.coinsEl;
      case 'silo':
        return this.siloEl;
      case 'barn':
        return this.barnEl;
      case 'level':
        return this.levelEl;
    }
  }

  pulse(target: HudPulseTarget): void {
    const el = this.getTargetEl(target);
    el.classList.remove('pop');
    // Reflow für sauberes Neustarten der CSS-Animation
    void el.offsetWidth;
    el.classList.add('pop');
  }

  update(state: Readonly<GameState>, buildOpen: boolean): void {
    this.lastState = state;
    const prog = levelProgress(state.xp);
    this.levelNumEl.textContent = `Stufe ${state.level}`;
    this.xpFillEl.style.width = `${Math.round(prog.progress * 100)}%`;

    this.coinsValEl.textContent = state.coins.toLocaleString('de-DE');
    const siloUsed = storageUsed(state, 'silo');
    const barnUsed = storageUsed(state, 'barn');
    this.siloValEl.textContent = `${siloUsed}/${state.storage.silo}`;
    this.barnValEl.textContent = `${barnUsed}/${state.storage.barn}`;
    this.siloEl.classList.toggle('voll', siloUsed >= state.storage.silo);
    this.barnEl.classList.toggle('voll', barnUsed >= state.storage.barn);

    this.soundBtn.innerHTML = iconSound(state.settings.sfx, 20);
    this.buildBtn.classList.toggle('aktiv', buildOpen);

    if (this.openStorage) this.renderPopover();
  }

  private renderPopover(): void {
    const s = this.lastState;
    if (!this.openStorage || !s) {
      this.popover.hidden = true;
      return;
    }
    const kind = this.openStorage;
    const title = kind === 'silo' ? 'Silo' : 'Scheune';
    const used = storageUsed(s, kind);
    const cap = s.storage[kind];
    const items = Object.entries(s.inventory)
      .filter(([id, qty]) => qty > 0 && (CONTENT.items[id]?.storage ?? 'barn') === kind)
      .sort((a, b) => b[1] - a[1]);

    const chips =
      items.length === 0
        ? `<div class="lager-leer">Noch leer</div>`
        : items
            .map(([id, qty]) => {
              const name = CONTENT.items[id]?.name ?? id;
              return `<div class="lager-chip">${iconItem(id, 18)}<span>${name}</span><strong>${qty}</strong></div>`;
            })
            .join('');

    this.popover.innerHTML = `
      <div class="lager-kopf">
        <strong>${title} (${used}/${cap})</strong>
        <button type="button" class="kb-close" aria-label="Schließen">✕</button>
      </div>
      <div class="lager-grid">${chips}</div>
    `;
    this.popover.hidden = false;
    this.popover.querySelector('.kb-close')?.addEventListener('click', () => this.closePopover());
  }

  destroy(): void {
    this.root.remove();
  }
}
