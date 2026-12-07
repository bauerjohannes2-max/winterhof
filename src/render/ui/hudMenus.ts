// ============================================================================
// HUD-Menüs (Baustein 13, Entsch. 80):
// - Silo & Scheune: Füllstand, gelagerte Waren inkl. Sofortverkauf & Lagerausbau
// - Aufträge & Ziele: Lieferschlitten-Aufträge liefern/ablehnen + Kapitel-/Hof-Ziele abholen
// - Einstellungen: Hof umbenennen, Ton/Musik-Schalter, Hilfsraster & Hofstatistik
// ============================================================================
import {
  allGoals, CONTENT, festivalClaimableCount, festivalFulfillableCount, festivalPhaseRemainingMs, fishingReadyCount,
  goalReady, gondolaFilledCount, isGondolaFull, isMineReady, levelProgress, mineMissingCost, sledDogBonusFactor,
  storageFree, storageOf, storageUpgradeCost, storageUpgradeMaterials, storageUsed,
  type Command, type CommandResult, type GameState, type StorageKind
} from '../../core';
import type { HudMenuKind } from './hud';
import {
  barnIconSvg, coinIconSvg, festivalIconSvg, fishingIconSvg, gondolaIconSvg, itemIconHtml, mineIconSvg,
  ordersIconSvg, settingsIconSvg, siloIconSvg, spriteThumbnailUrl, starLevelIconSvg, visitorIconSvg
} from './uiIcons';

function itemChipHtml(itemId: string, text: string, ok: boolean, iconSize = 20): string {
  return `<span class="hm-ware ${ok ? 'da' : 'fehlt'}">${itemIconHtml(itemId, iconSize)}<span>${text}</span></span>`;
}

export interface HudMenusDeps {
  getState(): Readonly<GameState>;
  getNow(): number;
  isGridShown(): boolean;
  toggleGrid(): void;
  isGuideDismissed?(): boolean;
  toggleGuide?(): void;
  dispatch(cmd: Command): CommandResult;
  onBeforeOpen?(): void;
}

export interface OrderTabBadges {
  readonly auftraege: number;
  readonly bergbahn: number;
  readonly sternsee: number;
  readonly stollen: number;
  readonly fest: number;
  readonly ziele: number;
}

/** Berechnet Live-Status-Zähler für alle 6 Tabs der Wunschtafel deterministisch aus dem Spielstand. */
export function computeOrderTabBadges(state: Readonly<GameState>, now: number): OrderTabBadges {
  const auftraege = state.orders.filter(
    (o) => now >= o.availableAt && o.lines.every((l) => (state.inventory[l.item] ?? 0) >= l.qty)
  ).length + (state.villagerOffer && now < state.villagerOffer.expiresAt ? 1 : 0);

  let bergbahn = 0;
  if (state.gondola?.status === 'docked') {
    bergbahn = isGondolaFull(state.gondola)
      ? 1
      : state.gondola.crates.filter((c) => !c.filled && (state.inventory[c.item] ?? 0) >= c.qty).length;
  }

  return {
    auftraege,
    bergbahn,
    sternsee: fishingReadyCount(state.fishing, now),
    stollen: isMineReady(state.mine, now) ? 1 : 0,
    fest: festivalFulfillableCount(state, now) + festivalClaimableCount(state),
    ziele: allGoals().filter((g) => goalReady(state, g)).length
  };
}

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) {
    const rest = s % 60;
    return rest === 0 ? `${m}m` : `${m}m ${rest}s`;
  }
  const h = Math.floor(m / 60);
  const rm = m % 60;
  if (h < 24) return rm === 0 ? `${h}h` : `${h}h ${rm}m`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh === 0 ? `${d}T` : `${d}T ${rh}h`;
}

export class HudMenus {
  private readonly backdrop: HTMLElement;
  private readonly modal: HTMLElement;
  private openKind: HudMenuKind | null = null;
  private feedbackMsg = '';

  constructor(private readonly deps: HudMenusDeps) {
    this.backdrop = document.createElement('div');
    this.backdrop.id = 'hud-modal-hintergrund';
    this.backdrop.hidden = true;
    this.backdrop.innerHTML = '<div id="hud-modal" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(this.backdrop);
    this.modal = this.backdrop.querySelector('#hud-modal') as HTMLElement;

    this.backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === this.backdrop) this.close();
    });
  }

  get isOpen(): boolean {
    return this.openKind !== null;
  }

  open(kind: HudMenuKind): void {
    this.deps.onBeforeOpen?.();
    this.feedbackMsg = '';
    this.openKind = kind;
    this.render();
  }

  close(): void {
    this.openKind = null;
    this.feedbackMsg = '';
    this.backdrop.hidden = true;
    this.modal.innerHTML = '';
    delete this.backdrop.dataset['hudMenu'];
  }

  refresh(): void {
    if (!this.openKind) return;
    this.render();
  }

  destroy(): void {
    this.backdrop.remove();
  }

  private run(cmd: Command, okText?: string): void {
    const res = this.deps.dispatch(cmd);
    this.feedbackMsg = res.ok ? (okText ?? '') : res.error.message;
    this.render();
  }

  private render(): void {
    if (!this.openKind) return;
    const state = this.deps.getState();
    const now = this.deps.getNow();
    const kind = this.openKind;

    this.backdrop.hidden = false;
    this.backdrop.dataset['hudMenu'] = kind;

    if (kind === 'silo' || kind === 'scheune') {
      this.renderStorage(kind === 'silo' ? 'silo' : 'barn', state);
      return;
    }
    if (kind === 'auftraege' || kind === 'bergbahn' || kind === 'sternsee' || kind === 'stollen' || kind === 'fest' || kind === 'ziele') {
      this.renderOrdersOrGoals(kind, state, now);
      return;
    }
    this.renderSettings(state);
  }

  private headerHtml(iconHtml: string, title: string, tabsHtml = ''): string {
    return `<div class="hm-kopf">
      <div class="hm-titel">${iconHtml}<span>${title}</span></div>
      ${tabsHtml}
      <button type="button" class="hm-zu" data-hm-zu aria-label="Menü schließen"></button>
    </div>
    ${this.feedbackMsg ? `<div class="hm-meldung">${this.feedbackMsg}</div>` : ''}`;
  }

  private renderStorage(storage: StorageKind, state: Readonly<GameState>): void {
    const used = storageUsed(state, storage);
    const cap = state.storage[storage];
    const free = storageFree(state, storage);
    const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 100;
    const icon = storage === 'silo' ? siloIconSvg(24) : barnIconSvg(24);
    const title = storage === 'silo' ? 'Ernte-Silo' : 'Hof-Scheune';

    const tabs = `<div class="hm-tabs">
      <button type="button" class="bd-tab${storage === 'silo' ? ' aktiv' : ''}" data-hm-open="silo">Silo</button>
      <button type="button" class="bd-tab${storage === 'barn' ? ' aktiv' : ''}" data-hm-open="scheune">Scheune</button>
    </div>`;

    const entries = Object.entries(state.inventory)
      .filter(([id, q]) => q > 0 && storageOf(id) === storage)
      .sort(([a], [b]) => (CONTENT.items[a]?.name ?? a).localeCompare(CONTENT.items[b]?.name ?? b));

    const rowsHtml = entries.length === 0
      ? '<div class="hm-leer">Noch nichts eingelagert.</div>'
      : `<div class="hm-lager-grid">${entries.map(([id, q]) => {
        const it = CONTENT.items[id];
        const sellOne = Math.max(1, Math.floor((it?.sellPrice ?? 1) * CONTENT.market.sellFactor));
        return `<div class="hm-lager-karte">
          <div class="hm-ico-kreis">
            ${itemIconHtml(id, 46)}
            <span class="hm-menge-badge">${q}×</span>
          </div>
          <strong class="hm-lager-name">${it?.name ?? id}</strong>
          <button type="button" class="ob-btn" data-sell="${id}">
            <span>Verkaufen</span>
            <span class="ob-sub">+${sellOne} ${coinIconSvg(12)}</span>
          </button>
        </div>`;
      }).join('')}</div>`;

    const upCost = storageUpgradeCost(state, storage);
    const mats = storageUpgradeMaterials(state, storage);
    const matList = Object.entries(mats);
    const matOk = matList.every(([id, q]) => (state.inventory[id] ?? 0) >= q);
    const canUpgrade = upCost !== null && state.coins >= upCost && matOk;
    const matChips = matList.map(([id, q]) => {
      const have = state.inventory[id] ?? 0;
      const name = CONTENT.items[id]?.name ?? id;
      return itemChipHtml(id, `${name} ${have}/${q}`, have >= q, 18);
    }).join('');

    const upHtml = upCost === null
      ? '<div class="hm-ausbau-voll">Maximale Größe erreicht</div>'
      : `<div class="hm-ausbau">
          <div class="hm-ausbau-info">
            <strong>Nächste Größe (+${CONTENT.storage[storage].stepCapacity} Plätze)</strong>
            <div class="hm-sub">Frei: ${free}</div>
            ${matChips ? `<div class="hm-waren">${matChips}</div>` : ''}
          </div>
          <button type="button" class="ob-btn gruen${canUpgrade ? '' : ' knapp'}" data-upgrade="${storage}">
            <span>Ausbauen</span>
            <span class="ob-sub">${upCost} ${coinIconSvg(12)}</span>
          </button>
        </div>`;

    this.modal.innerHTML = `${this.headerHtml(icon, title, tabs)}
      <div class="hm-kapazitaet">
        <span>Belegt: ${used} / ${cap}</span>
        <div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div>
      </div>
      <div class="hm-inhalt">${rowsHtml}</div>
      ${upHtml}`;

    this.wireCommon();
    for (const btn of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-sell]'))) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['sell'];
        if (id) this.run({ type: 'sellItem', item: id, qty: 1 }, 'Verkauft');
      });
    }
    this.modal.querySelector('[data-upgrade]')?.addEventListener('click', () => {
      this.run({ type: 'upgradeStorage', storage }, 'Lager ausgebaut!');
    });
  }

  private renderOrdersOrGoals(tab: 'auftraege' | 'bergbahn' | 'sternsee' | 'stollen' | 'fest' | 'ziele', state: Readonly<GameState>, now: number): void {
    const badges = computeOrderTabBadges(state, now);
    const tabDefs: readonly { id: 'auftraege' | 'bergbahn' | 'sternsee' | 'stollen' | 'fest' | 'ziele'; label: string; badge: number; locked: boolean }[] = [
      { id: 'auftraege', label: 'Aufträge', badge: badges.auftraege, locked: false },
      { id: 'bergbahn', label: 'Bergbahn', badge: badges.bergbahn, locked: state.level < CONTENT.gondola.unlockLevel },
      { id: 'sternsee', label: 'Sternsee', badge: badges.sternsee, locked: state.level < CONTENT.fishing.unlockLevel },
      { id: 'stollen', label: 'Stollen', badge: badges.stollen, locked: state.level < CONTENT.mine.unlockLevel },
      { id: 'fest', label: 'Fest', badge: badges.fest, locked: state.level < CONTENT.festival.unlockLevel },
      { id: 'ziele', label: 'Ziele', badge: badges.ziele, locked: false }
    ];
    const renderTab = (t: typeof tabDefs[number]): string => {
      const dot = !t.locked && t.badge > 0
        ? `<span class="hm-tab-dot" aria-label="${t.badge} bereit">${t.badge}</span>`
        : '';
      return `<button type="button" class="bd-tab${tab === t.id ? ' aktiv' : ''}${t.locked ? ' gesperrt' : ''}" data-hm-open="${t.id}"><span>${t.label}</span>${dot}</button>`;
    };
    const tabs = `<div class="hm-tabs">${tabDefs.map(renderTab).join('')}</div>`;

    if (tab === 'auftraege') {
      const offer = state.villagerOffer && now < state.villagerOffer.expiresAt ? state.villagerOffer : null;
      let offerHtml = '';
      if (offer) {
        const npcName = CONTENT.npcs.find((n) => n.id === offer.npc)?.name ?? offer.npc;
        const have = state.inventory[offer.item] ?? 0;
        const itemName = CONTENT.items[offer.item]?.name ?? offer.item;
        const canSell = have >= offer.qty;
        offerHtml = `<div class="hm-karte hm-besuch">
          <div class="hm-k-kopf">
            <strong>${visitorIconSvg(20)} Hof-Besuch: ${npcName}</strong>
            <span class="hm-belohnung">${offer.coins} ${coinIconSvg(13)} · +${offer.xp} XP · noch ${formatDuration(offer.expiresAt - now)}</span>
          </div>
          <div class="hm-besuch-fuss">
            <div class="hm-waren">${itemChipHtml(offer.item, `${itemName}: ${have}/${offer.qty}`, canSell, 24)}</div>
            <div class="hm-k-tasten">
              <button type="button" class="ob-btn" data-offer-decline><span>Nein, danke</span></button>
              <button type="button" class="ob-btn gruen${canSell ? '' : ' knapp'}" data-offer-accept><span>Verkaufen</span></button>
            </div>
          </div>
        </div>`;
      }

      const cards = state.orders.map((ord) => {
        const npcName = CONTENT.npcs.find((n) => n.id === ord.npc)?.name ?? ord.npc;
        if (now < ord.availableAt) {
          return `<div class="hm-karte warten">
            <strong>${npcName}</strong>
            <span class="hm-sub">Neuer Auftrag in ${formatDuration(ord.availableAt - now)}</span>
          </div>`;
        }
        const canDeliver = ord.lines.every((l) => (state.inventory[l.item] ?? 0) >= l.qty);
        const linesHtml = ord.lines.map((l) => {
          const have = state.inventory[l.item] ?? 0;
          const name = CONTENT.items[l.item]?.name ?? l.item;
          return itemChipHtml(l.item, `${name}: ${have}/${l.qty}`, have >= l.qty, 22);
        }).join('');
        return `<div class="hm-karte">
          <div class="hm-k-kopf">
            <strong>${npcName}</strong>
            <span class="hm-belohnung">${ord.coins} ${coinIconSvg(13)} · +${ord.xp} XP</span>
          </div>
          <div class="hm-waren">${linesHtml}</div>
          <div class="hm-k-tasten">
            <button type="button" class="ob-btn" data-skip="${ord.id}"><span>Wegwerfen</span></button>
            <button type="button" class="ob-btn gruen${canDeliver ? '' : ' knapp'}" data-fulfill="${ord.id}"><span>Liefern</span></button>
          </div>
        </div>`;
      }).join('');

      const tipPct = Math.round(sledDogBonusFactor(state) * 100);
      const tipHtml = tipPct > 0
        ? `<div class="hm-meldung">+${tipPct} % Schlittenhunde-Trinkgeld auf alle Wunschzettel aktiv</div>`
        : '';
      const ordersGrid = cards ? `<div class="hm-auftraege-grid">${cards}</div>` : '<div class="hm-leer">Keine offenen Aufträge.</div>';

      this.modal.innerHTML = `${this.headerHtml(ordersIconSvg(24), 'Wunschtafel', tabs)}
        <div class="hm-inhalt">${tipHtml}${offerHtml}${ordersGrid}</div>`;

      this.wireCommon();
      this.modal.querySelector('[data-offer-accept]')?.addEventListener('click', () => {
        this.run({ type: 'acceptOffer' }, 'Hof-Besucher bedient!');
      });
      this.modal.querySelector('[data-offer-decline]')?.addEventListener('click', () => {
        this.run({ type: 'declineOffer' }, 'Besucher verabschiedet');
      });
      for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-fulfill]'))) {
        b.addEventListener('click', () => {
          const id = b.dataset['fulfill'];
          if (id) this.run({ type: 'fulfillOrder', orderId: id }, 'Auftrag geliefert!');
        });
      }
      for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-skip]'))) {
        b.addEventListener('click', () => {
          const id = b.dataset['skip'];
          if (id) this.run({ type: 'skipOrder', orderId: id }, 'Neuer Auftrag kommt bald');
        });
      }
      return;
    }

    if (tab === 'bergbahn') {
      this.renderGondola(state, now, tabs);
      return;
    }

    if (tab === 'sternsee') {
      this.renderFishing(state, now, tabs);
      return;
    }

    if (tab === 'stollen') {
      this.renderMine(state, now, tabs);
      return;
    }

    if (tab === 'fest') {
      this.renderFestival(state, now, tabs);
      return;
    }

    // Tab: Ziele
    const goals = allGoals().filter((g) => !state.claimedGoals.includes(g.id)).slice(0, 8);
    const listHtml = goals.map((g) => {
      const ready = goalReady(state, g);
      return `<div class="hm-karte${ready ? ' bereit' : ''}">
        <div class="hm-k-kopf">
          <strong>${g.title}</strong>
          <span class="hm-belohnung">${g.coins} ${coinIconSvg(13)} · +${g.xp} XP</span>
        </div>
        <div class="hm-k-tasten">
          ${ready
            ? `<button type="button" class="ob-btn gold" data-claim="${g.id}"><span>Abholen</span></button>`
            : '<span class="hm-sub">Noch in Arbeit</span>'}
        </div>
      </div>`;
    }).join('');

    this.modal.innerHTML = `${this.headerHtml(starLevelIconSvg(state.level, 26), 'Hof-Ziele', tabs)}
      <div class="hm-inhalt">${listHtml || '<div class="hm-leer">Alle Ziele geschafft!</div>'}</div>`;

    this.wireCommon();
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-claim]'))) {
      b.addEventListener('click', () => {
        const id = b.dataset['claim'];
        if (id) this.run({ type: 'claimGoal', goalId: id }, 'Belohnung abgeholt!');
      });
    }
  }

  private renderGondola(state: Readonly<GameState>, now: number, tabs: string): void {
    const cfg = CONTENT.gondola;
    if (state.level < cfg.unlockLevel) {
      this.modal.innerHTML = `${this.headerHtml(gondolaIconSvg(26), 'Bergbahn-Lieferungen', tabs)}
        <div class="hm-inhalt">
          <div class="hm-karte">
            <div class="hm-k-kopf">
              <strong>Ab Stufe ${cfg.unlockLevel} freigeschaltet</strong>
              <span class="hm-belohnung">${cfg.bonusMaterialsMin}–${cfg.bonusMaterialsMax} Baumaterial + ${cfg.bonusXp} XP Bonus</span>
            </div>
            <div class="hm-sub">Belade 6 Geschenk-Kisten für das Bergdorf. Jede Kiste zahlt sofort Münzen & XP – sind alle 6 voll, wartet ein seltenes Baumaterial-Paket!</div>
          </div>
        </div>`;
      this.wireCommon();
      return;
    }

    const g = state.gondola;
    if (!g || g.status === 'away') {
      const rest = g ? formatDuration(g.untilAt - now) : 'bald';
      this.modal.innerHTML = `${this.headerHtml(gondolaIconSvg(26), 'Bergbahn-Lieferungen', tabs)}
        <div class="hm-inhalt">
          <div class="hm-karte warten">
            <strong>Die Bergbahn fährt durchs Bergdorf</strong>
            <span class="hm-sub">Nächste Gondel in ${rest} · Bisherige Fahrten: ${g?.deliveries ?? 0}</span>
          </div>
        </div>`;
      this.wireCommon();
      return;
    }

    const filled = gondolaFilledCount(g);
    const total = g.crates.length;
    const full = isGondolaFull(g);
    const pct = total > 0 ? Math.round((filled / total) * 100) : 0;

    const cratesHtml = g.crates.map((crate, i) => {
      const name = CONTENT.items[crate.item]?.name ?? crate.item;
      const have = state.inventory[crate.item] ?? 0;
      const ok = have >= crate.qty;
      return `<div class="hm-kiste${crate.filled ? ' voll' : ''}">
        <div class="hm-kiste-haupt">
          <div class="hm-ico-kreis klein">${itemIconHtml(crate.item, 38)}</div>
          <div class="hm-kiste-info">
            <strong>${name}</strong>
            <span class="hm-belohnung">${crate.coins} ${coinIconSvg(12)} · +${crate.xp} XP</span>
          </div>
        </div>
        ${crate.filled
          ? '<span class="hm-ware da">Verladen ✓</span>'
          : `<div class="hm-kiste-fuss">
              <span class="hm-ware ${ok ? 'da' : 'fehlt'}">${have}/${crate.qty}</span>
              <button type="button" class="ob-btn gruen${ok ? '' : ' knapp'}" data-gondola-fill="${i}"><span>Einladen</span></button>
            </div>`}
      </div>`;
    }).join('');

    const tipPct = Math.round(sledDogBonusFactor(state) * 100);
    const tipNote = tipPct > 0 ? ` · +${tipPct} % Schlittenhunde-Trinkgeld` : '';

    this.modal.innerHTML = `${this.headerHtml(gondolaIconSvg(26), 'Bergbahn-Lieferungen', tabs)}
      <div class="hm-kapazitaet">
        <span>Geladen: ${filled} / ${total} Kisten · Abfahrt in ${formatDuration(g.untilAt - now)}</span>
        <div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div>
      </div>
      <div class="hm-inhalt"><div class="hm-gondel-grid">${cratesHtml}</div></div>
      <div class="hm-ausbau">
        <div>
          <strong>${full ? 'Alle 6 Kisten bereit!' : `Bonus bei 6/6: ${cfg.bonusMaterialsMin}–${cfg.bonusMaterialsMax} Baumaterial + ${cfg.bonusXp} XP`}</strong>
          <div class="hm-sub">Bisherige Bergdorf-Lieferungen: ${g.deliveries}${tipNote}</div>
        </div>
        <button type="button" class="ob-btn ${full ? 'gold' : ''}" data-gondola-launch>
          <span>${full ? 'Gondel absenden & Bonus!' : 'Vorzeitig absenden'}</span>
        </button>
      </div>`;

    this.wireCommon();
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-gondola-fill]'))) {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset['gondolaFill']);
        if (Number.isInteger(idx)) this.run({ type: 'fillGondolaCrate', crateIndex: idx }, 'Kiste verladen!');
      });
    }
    this.modal.querySelector('[data-gondola-launch]')?.addEventListener('click', () => {
      this.run({ type: 'launchGondola' }, full ? 'Gondel unterwegs! Bonus erhalten!' : 'Gondel auf dem Weg');
    });
  }

  private renderFishing(state: Readonly<GameState>, now: number, tabs: string): void {
    const cfg = CONTENT.fishing;
    if (state.level < cfg.unlockLevel) {
      const fishNames = cfg.catches.map((c) => CONTENT.items[c.item]?.name ?? c.item).join(', ');
      this.modal.innerHTML = `${this.headerHtml(fishingIconSvg(24), 'Sternsee', tabs)}
        <div class="hm-inhalt">
          <div class="hm-karte">
            <div class="hm-k-kopf">
              <strong>Ab Stufe ${cfg.unlockLevel} freigeschaltet</strong>
              <span class="hm-belohnung">Fische &amp; Schatzfunde</span>
            </div>
            <div class="hm-sub">Am zugefrorenen Sternsee fängst du mit Teigködern (${Object.entries(cfg.baitIngredients).map(([id, q]) => `${q}× ${CONTENT.items[id]?.name ?? id}`).join(' + ')}) seltene Fische (${fishNames}) – mit etwas Glück hängt sogar ein verlorenes Geschenk oder eine Flaschenpost am Haken!</div>
          </div>
        </div>`;
      this.wireCommon();
      return;
    }

    const f = state.fishing ?? {
      unlockedSpots: cfg.startSpots,
      spots: Array.from({ length: cfg.startSpots }, (_, i) => ({
        id: i + 1, status: 'idle' as const, readyAt: 0, catchItem: null, treasure: null
      })),
      totalCaught: 0,
      treasuresFound: 0
    };

    const baitEntries = Object.entries(cfg.baitIngredients);
    const hasBait = baitEntries.every(([id, q]) => (state.inventory[id] ?? 0) >= q);
    const baitTxt = baitEntries.map(([id, q]) => {
      const have = state.inventory[id] ?? 0;
      const name = CONTENT.items[id]?.name ?? id;
      return itemChipHtml(id, `${name}: ${have}/${q}`, have >= q, 18);
    }).join('');
    const augerHave = state.inventory[cfg.spotDrillTool] ?? 0;
    const augerName = CONTENT.items[cfg.spotDrillTool]?.name ?? cfg.spotDrillTool;

    const totalMs = cfg.catchSeconds * 1000;
    const spotsHtml = f.spots.map((spot) => {
      const ready = spot.status === 'ready' || (spot.status === 'fishing' && now >= spot.readyAt);
      if (ready && spot.catchItem) {
        const fishName = CONTENT.items[spot.catchItem]?.name ?? spot.catchItem;
        const fishXp = CONTENT.items[spot.catchItem]?.xp ?? 0;
        const treasureTag = spot.treasure
          ? `<span class="hm-see-schatz">${itemIconHtml(spot.treasure.kind === 'lost_gift' ? 'mega_gift' : 'xmas_card', 16)}<span>${spot.treasure.kind === 'lost_gift' ? 'Verlorenes Geschenk' : 'Flaschenpost'} (+${spot.treasure.coins} ${coinIconSvg(11)})</span></span>`
          : '';
        return `<div class="hm-kiste voll">
          <div class="hm-kiste-kopf">
            <strong>Eisloch #${spot.id}</strong>
            <span class="hm-belohnung">+${fishXp} XP</span>
          </div>
          <div class="hm-see-fang-wrap">
            <div class="hm-ico-kreis klein">${itemIconHtml(spot.catchItem, 40)}</div>
            <div class="hm-see-fang"><strong>${fishName}</strong>${treasureTag}</div>
          </div>
          <div class="hm-kiste-fuss">
            <span class="hm-ware da">Angebissen!</span>
            <button type="button" class="ob-btn gold" data-fish-collect="${spot.id}"><span>Einholen</span></button>
          </div>
        </div>`;
      }
      if (spot.status === 'fishing') {
        const rem = Math.max(0, spot.readyAt - now);
        const pct = totalMs > 0 ? Math.min(100, Math.round(((totalMs - rem) / totalMs) * 100)) : 100;
        return `<div class="hm-kiste">
          <div class="hm-kiste-kopf">
            <strong>Eisloch #${spot.id}</strong>
            <span class="hm-sub">Noch ${formatDuration(rem)}</span>
          </div>
          <div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div>
          <div class="hm-sub">Angel hängt im Eiswasser…</div>
        </div>`;
      }
      return `<div class="hm-kiste">
        <div class="hm-kiste-kopf">
          <strong>Eisloch #${spot.id}</strong>
          <span class="hm-sub">${Math.round(cfg.catchSeconds / 60)} min</span>
        </div>
        <div class="hm-kiste-fuss">
          <span class="hm-sub">Frei für Köder</span>
          <button type="button" class="ob-btn gruen${hasBait ? '' : ' knapp'}" data-fish-cast="${spot.id}"><span>Auswerfen</span></button>
        </div>
      </div>`;
    }).join('');

    const canDrillMore = f.unlockedSpots < cfg.maxSpots;
    const drillHtml = canDrillMore
      ? `<div class="hm-ausbau">
          <div class="hm-ausbau-info">
            <strong>Neues Eisloch #${f.unlockedSpots + 1} (${f.unlockedSpots}/${cfg.maxSpots})</strong>
            <div class="hm-sub hm-sub-ico">${itemIconHtml(cfg.spotDrillTool, 18)}<span>${augerName}: ${augerHave}/1 · oder Sofortkauf ${cfg.spotInstantCoins} ${coinIconSvg(11)}</span></div>
          </div>
          <div class="hm-k-tasten">
            ${augerHave >= 1
              ? '<button type="button" class="ob-btn gruen" data-fish-unlock><span>Bohren</span></button>'
              : `<button type="button" class="ob-btn gold${state.coins >= cfg.spotInstantCoins ? '' : ' knapp'}" data-fish-unlock-buy><span>${cfg.spotInstantCoins} ${coinIconSvg(12)}</span></button>`}
          </div>
        </div>`
      : `<div class="hm-ausbau-voll">Alle ${cfg.maxSpots} Eislöcher am Sternsee geöffnet</div>`;

    this.modal.innerHTML = `${this.headerHtml(fishingIconSvg(26), 'Sternsee', tabs)}
      <div class="hm-kapazitaet">
        <div class="hm-see-kopfzeile">
          <span class="hm-sub-ico">Gefangen: ${f.totalCaught} · Schätze: ${f.treasuresFound} · ${itemIconHtml(cfg.spotDrillTool, 16)} ${augerName}: ${augerHave}×</span>
          <div class="hm-waren">${baitTxt}</div>
        </div>
      </div>
      <div class="hm-inhalt"><div class="hm-gondel-grid">${spotsHtml}</div></div>
      ${drillHtml}`;

    this.wireCommon();
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-fish-cast]'))) {
      b.addEventListener('click', () => {
        const spotId = Number(b.dataset['fishCast']);
        if (Number.isInteger(spotId)) this.run({ type: 'castFishingLine', spotId }, 'Köder ausgeworfen!');
      });
    }
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-fish-collect]'))) {
      b.addEventListener('click', () => {
        const spotId = Number(b.dataset['fishCollect']);
        if (Number.isInteger(spotId)) this.run({ type: 'collectFishingSpot', spotId }, 'Fang eingeholt!');
      });
    }
    this.modal.querySelector('[data-fish-unlock]')?.addEventListener('click', () => {
      this.run({ type: 'unlockFishingSpot' }, 'Neues Eisloch gebohrt!');
    });
    this.modal.querySelector('[data-fish-unlock-buy]')?.addEventListener('click', () => {
      this.run({ type: 'unlockFishingSpot', buyTool: true }, 'Neues Eisloch gebohrt!');
    });
  }

  private renderMine(state: Readonly<GameState>, now: number, tabs: string): void {
    const cfg = CONTENT.mine;
    const lootNames = cfg.loot.map((l) => CONTENT.items[l.item]?.name ?? l.item).join(', ');
    if (state.level < cfg.unlockLevel) {
      this.modal.innerHTML = `${this.headerHtml(mineIconSvg(24), 'Schneestollen', tabs)}
        <div class="hm-inhalt">
          <div class="hm-karte">
            <div class="hm-k-kopf">
              <strong>Ab Stufe ${cfg.unlockLevel} freigeschaltet</strong>
              <span class="hm-belohnung">${cfg.minFinds}–${cfg.maxFinds} Erze je Fahrt</span>
            </div>
            <div class="hm-sub">Schicke eine Lore mit Spitzhacke und Grubenlampe in den Nordhang-Stollen und fördere wertvolle Rohstoffe (${lootNames}).</div>
          </div>
        </div>`;
      this.wireCommon();
      return;
    }

    const m = state.mine ?? { status: 'idle' as const, readyAt: 0, pendingLoot: {}, tripsCompleted: 0, totalFinds: 0 };
    const ready = isMineReady(m, now);
    const cost = mineMissingCost(state);
    const hasAll = Object.keys(cost.missing).length === 0;
    const costChips = Object.entries(cfg.costItems).map(([id, qty]) => {
      const have = state.inventory[id] ?? 0;
      const name = CONTENT.items[id]?.name ?? id;
      return itemChipHtml(id, `${name}: ${have}/${qty}`, have >= qty, 20);
    }).join('');
    const oreStock = cfg.loot.map((l) => {
      const name = CONTENT.items[l.item]?.name ?? l.item;
      return itemChipHtml(l.item, `${name}: ${state.inventory[l.item] ?? 0}×`, true, 18);
    }).join('');

    let cardHtml = '';
    if (ready) {
      const lootHtml = Object.entries(m.pendingLoot).map(([id, q]) => {
        const name = CONTENT.items[id]?.name ?? id;
        return itemChipHtml(id, `${q}× ${name}`, true, 22);
      }).join('');
      cardHtml = `<div class="hm-karte bereit">
        <div class="hm-k-kopf">
          <strong>Lore ist zurückgekehrt!</strong>
          <span class="hm-belohnung">+${cfg.tripXp} XP + Erz-XP</span>
        </div>
        <div class="hm-waren">${lootHtml}</div>
        <div class="hm-k-tasten">
          <button type="button" class="ob-btn gold" data-mine-collect><span>Funde ausladen</span></button>
        </div>
      </div>`;
    } else if (m.status === 'mining') {
      const totalMs = cfg.tripSeconds * 1000;
      const rem = Math.max(0, m.readyAt - now);
      const pct = totalMs > 0 ? Math.min(100, Math.round(((totalMs - rem) / totalMs) * 100)) : 100;
      cardHtml = `<div class="hm-karte warten">
        <div class="hm-k-kopf">
          <strong>Lore fährt durch den Schneestollen…</strong>
          <span class="hm-sub">Noch ${formatDuration(rem)}</span>
        </div>
        <div class="fw-balken-spur"><div class="fw-balken" style="width:${pct}%"></div></div>
      </div>`;
    } else {
      cardHtml = `<div class="hm-karte">
        <div class="hm-k-kopf">
          <strong>Nächste Stollenfahrt (${Math.round(cfg.tripSeconds / 60)} min)</strong>
          <span class="hm-belohnung">${cfg.minFinds}–${cfg.maxFinds} Funde</span>
        </div>
        <div class="hm-waren">${costChips}</div>
        <div class="hm-k-tasten">
          ${hasAll
            ? '<button type="button" class="ob-btn gruen" data-mine-start><span>Lore losschicken</span></button>'
            : `<button type="button" class="ob-btn gold${state.coins >= cost.coins ? '' : ' knapp'}" data-mine-start-buy><span>Mit Sofortkauf (${cost.coins} ${coinIconSvg(12)})</span></button>`}
        </div>
      </div>`;
    }

    this.modal.innerHTML = `${this.headerHtml(mineIconSvg(26), 'Schneestollen', tabs)}
      <div class="hm-kapazitaet">
        <div class="hm-see-kopfzeile">
          <span>Fahrten: ${m.tripsCompleted} · Funde gesamt: ${m.totalFinds}</span>
          <div class="hm-waren">${oreStock}</div>
        </div>
      </div>
      <div class="hm-inhalt">${cardHtml}</div>`;

    this.wireCommon();
    this.modal.querySelector('[data-mine-start]')?.addEventListener('click', () => {
      this.run({ type: 'startMineTrip' }, 'Lore in den Schneestollen geschickt!');
    });
    this.modal.querySelector('[data-mine-start-buy]')?.addEventListener('click', () => {
      this.run({ type: 'startMineTrip', buyMissing: true }, 'Lore in den Schneestollen geschickt!');
    });
    this.modal.querySelector('[data-mine-collect]')?.addEventListener('click', () => {
      this.run({ type: 'collectMineTrip' }, 'Stollen-Funde ausgeladen!');
    });
  }

  private renderFestival(state: Readonly<GameState>, now: number, tabs: string): void {
    const cfg = CONTENT.festival;
    if (state.level < cfg.unlockLevel) {
      this.modal.innerHTML = `${this.headerHtml(festivalIconSvg(24), 'Weihnachtsmarkt', tabs)}
        <div class="hm-inhalt">
          <div class="hm-karte">
            <div class="hm-k-kopf">
              <strong>Ab Stufe ${cfg.unlockLevel} freigeschaltet</strong>
              <span class="hm-belohnung">Alle 7 Tage · 3 Festtage</span>
            </div>
            <div class="hm-sub">Beliefere 4 festliche Marktbuden mit deinen Hofwaren, sammle Fest-Sterne und tausche sie gegen exklusive Weihnachtsmarkt-Dekos und den großen Weihnachtsmarkt-Platz!</div>
          </div>
        </div>`;
      this.wireCommon();
      return;
    }

    const f = state.festival;
    const remMs = festivalPhaseRemainingMs(f, now);
    const active = f?.status === 'active';
    const remTxt = formatDuration(remMs);
    const tipPct = Math.round(sledDogBonusFactor(state) * 100);
    const tipBanner = tipPct > 0
      ? `<div class="hm-meldung">+${tipPct} % Schlittenhunde-Trinkgeld auf alle Fest-Lieferungen aktiv</div>`
      : '';

    const tasksHtml = !f || !active
      ? `<div class="hm-karte warten">
          <strong>Marktbuden werden geschmückt</strong>
          <span class="hm-sub">Das nächste 3-tägige Weihnachtsmarkt-Fest öffnet in ${remTxt}.</span>
        </div>`
      : `<div class="hm-fest-grid">${f.tasks.map((task) => {
          const boothName = cfg.booths.find((b) => b.id === task.booth)?.name ?? task.booth;
          if (now < task.availableAt) {
            return `<div class="hm-kiste warten">
              <strong>${boothName}</strong>
              <span class="hm-sub">Neue Aufgabe in ${formatDuration(task.availableAt - now)}</span>
            </div>`;
          }
          const canDeliver = task.lines.every((l) => (state.inventory[l.item] ?? 0) >= l.qty);
          const linesHtml = task.lines.map((l) => {
            const have = state.inventory[l.item] ?? 0;
            const name = CONTENT.items[l.item]?.name ?? l.item;
            return itemChipHtml(l.item, `${name}: ${have}/${l.qty}`, have >= l.qty, 20);
          }).join('');
          return `<div class="hm-kiste${canDeliver ? ' voll' : ''}">
            <div class="hm-kiste-kopf">
              <strong>${boothName}</strong>
              <span class="hm-belohnung">+${task.stars} Sterne</span>
            </div>
            <div class="hm-waren">${linesHtml}</div>
            <div class="hm-kiste-fuss">
              <span class="hm-belohnung">${task.coins} ${coinIconSvg(12)} · +${task.xp} XP</span>
              <div class="hm-k-tasten">
                <button type="button" class="ob-btn" data-fest-skip="${task.id}"><span>Tausch</span></button>
                <button type="button" class="ob-btn gruen${canDeliver ? '' : ' knapp'}" data-fest-do="${task.id}"><span>Liefern</span></button>
              </div>
            </div>
          </div>`;
        }).join('')}</div>`;

    const rewardsHtml = cfg.rewards.map((rw) => {
      const stars = f?.stars ?? 0;
      const owned = f?.claimedRewards.includes(rw.id) ?? false;
      const done = !rw.repeatable && rw.deco === undefined && owned;
      const canClaim = !done && stars >= rw.costStars;
      const thumbUrl = rw.deco ? spriteThumbnailUrl(rw.deco) : null;
      const thumb = thumbUrl
        ? `<img class="hm-fest-thumb" src="${thumbUrl}" alt="" />`
        : `<span class="hm-fest-thumb hm-fest-thumb-ico">${itemIconHtml('mega_gift', 32)}</span>`;
      const infoTxt = rw.deco
        ? `Exklusive Deko · +${rw.xp} XP${owned ? ' (Im Besitz)' : ''}`
        : `${rw.materialsCount ?? 2}× Baumaterial · ${rw.coins ?? 0} Münzen · +${rw.xp} XP`;
      return `<div class="hm-zeile hm-fest-belohnung">
        <div class="hm-fest-bel-info">
          ${thumb}
          <div class="hm-z-info">
            <strong>${rw.name}</strong>
            <span>${infoTxt}</span>
          </div>
        </div>
        <button type="button" class="ob-btn gold${canClaim ? '' : ' knapp'}" data-fest-claim="${rw.id}" ${done ? 'disabled' : ''}>
          <span>${done ? 'Abgeholt' : `${rw.costStars} Sterne`}</span>
        </button>
      </div>`;
    }).join('');

    this.modal.innerHTML = `${this.headerHtml(festivalIconSvg(24), 'Weihnachtsmarkt', tabs)}
      <div class="hm-kapazitaet">
        <div class="hm-see-kopfzeile">
          <span>${active ? `Festtage aktiv · noch ${remTxt}` : `Nächstes Fest in ${remTxt}`}</span>
          <span class="hm-belohnung">Fest-Sterne: ${f?.stars ?? 0} · Aufgaben: ${f?.tasksDone ?? 0}</span>
        </div>
      </div>
      <div class="hm-inhalt">
        ${tipBanner}
        ${tasksHtml}
        <div class="hm-fest-sektion">Fest-Belohnungen (landen im Bau-Lager)</div>
        ${rewardsHtml}
      </div>`;

    this.wireCommon();
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-fest-do]'))) {
      b.addEventListener('click', () => {
        const taskId = b.dataset['festDo'];
        if (taskId) this.run({ type: 'fulfillFestivalTask', taskId }, 'Fest-Sterne gesammelt!');
      });
    }
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-fest-skip]'))) {
      b.addEventListener('click', () => {
        const taskId = b.dataset['festSkip'];
        if (taskId) this.run({ type: 'skipFestivalTask', taskId }, 'Neue Fest-Aufgabe unterwegs');
      });
    }
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-fest-claim]'))) {
      b.addEventListener('click', () => {
        const rewardId = b.dataset['festClaim'];
        if (rewardId) this.run({ type: 'claimFestivalReward', rewardId }, 'Fest-Belohnung erhalten!');
      });
    }
  }

  private renderSettings(state: Readonly<GameState>): void {
    const gridOn = this.deps.isGridShown();
    const showGuideToggle = state.level < 3 && !state.claimedGoals.includes('ch_1') && Boolean(this.deps.toggleGuide);
    const guideOn = showGuideToggle ? !(this.deps.isGuideDismissed?.() ?? false) : false;
    const guideHtml = showGuideToggle
      ? `<div class="hm-zeile">
          <div class="hm-z-info"><strong>Starthilfe</strong><span>Kurze Tipps für den Start</span></div>
          <button type="button" class="ob-btn ${guideOn ? 'gruen' : ''}" data-toggle-guide>${guideOn ? 'An' : 'Aus'}</button>
        </div>`
      : '';
    const lightOptions: readonly ['day' | 'dusk' | 'night' | 'auto', string][] = [
      ['day', 'Tag'], ['dusk', 'Abend'], ['night', 'Nacht'], ['auto', 'Auto']
    ];
    const lightHtml = lightOptions.map(([val, label]) => (
      `<button type="button" class="ob-btn ${state.settings.lighting === val ? 'gold' : ''}" data-lighting="${val}">${label}</button>`
    )).join('');

    this.modal.innerHTML = `${this.headerHtml(settingsIconSvg(24), 'Hof & Einstellungen')}
      <div class="hm-inhalt">
        <div class="hm-zeile">
          <div class="hm-z-info">
            <strong>Hofname</strong>
            <span>${state.villageName}</span>
          </div>
          <div class="hm-name-form">
            <input type="text" class="hm-input" maxlength="24" value="${state.villageName.replace(/"/g, '&quot;')}" aria-label="Hofname" />
            <button type="button" class="ob-btn gold" data-rename><span>Speichern</span></button>
          </div>
        </div>
        <div class="hm-zeile">
          <div class="hm-z-info"><strong>Lichtstimmung</strong><span>Tageszeit auf dem Hof</span></div>
          <div class="hm-licht-gruppe">${lightHtml}</div>
        </div>
        <div class="hm-zeile">
          <div class="hm-z-info"><strong>Ton-Effekte</strong><span>Rückmeldung beim Spielen</span></div>
          <button type="button" class="ob-btn ${state.settings.sfx ? 'gruen' : ''}" data-setting="sfx">${state.settings.sfx ? 'An' : 'Aus'}</button>
        </div>
        <div class="hm-zeile">
          <div class="hm-z-info"><strong>Winter-Musik</strong><span>Gemütliche Spieluhr</span></div>
          <button type="button" class="ob-btn ${state.settings.music ? 'gruen' : ''}" data-setting="music">${state.settings.music ? 'An' : 'Aus'}</button>
        </div>
        <div class="hm-zeile">
          <div class="hm-z-info"><strong>Hilfsraster</strong><span>Kacheln dauerhaft einblenden</span></div>
          <button type="button" class="ob-btn ${gridOn ? 'gruen' : ''}" data-toggle-grid>${gridOn ? 'An' : 'Aus'}</button>
        </div>
        ${guideHtml}
        <div class="hm-stats">
          <span>Stufe ${state.level}${levelProgress(state.xp).nextXp === null ? ' (Meister)' : ''}</span> · <span>Landstücke: ${state.ownedPlots.length}</span> · <span>Objekte: ${state.objects.length}</span>${state.stats.gondolaSent > 0 ? ` · <span>Bergbahn: ${state.stats.gondolaSent}</span>` : ''}${state.stats.villagerDeals > 0 ? ` · <span>Hof-Besuche: ${state.stats.villagerDeals}</span>` : ''}
        </div>
      </div>`;

    this.wireCommon();
    const input = this.modal.querySelector<HTMLInputElement>('.hm-input');
    this.modal.querySelector('[data-rename]')?.addEventListener('click', () => {
      if (input) this.run({ type: 'rename', villageName: input.value }, 'Hofname gespeichert');
    });
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-lighting]'))) {
      b.addEventListener('click', () => {
        const val = b.dataset['lighting'];
        if (val) this.run({ type: 'setSetting', key: 'lighting', value: val });
      });
    }
    for (const b of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-setting]'))) {
      b.addEventListener('click', () => {
        const key = b.dataset['setting'] as 'sfx' | 'music';
        const cur = this.deps.getState().settings[key];
        this.run({ type: 'setSetting', key, value: !cur });
      });
    }
    this.modal.querySelector('[data-toggle-grid]')?.addEventListener('click', () => {
      this.deps.toggleGrid();
      this.render();
    });
    this.modal.querySelector('[data-toggle-guide]')?.addEventListener('click', () => {
      this.deps.toggleGuide?.();
      this.render();
    });
  }

  private wireCommon(): void {
    this.modal.querySelector('[data-hm-zu]')?.addEventListener('click', () => this.close());
    for (const t of Array.from(this.modal.querySelectorAll<HTMLButtonElement>('[data-hm-open]'))) {
      t.addEventListener('click', () => {
        const next = t.dataset['hmOpen'] as HudMenuKind | undefined;
        if (next) this.open(next);
      });
    }
  }
}
