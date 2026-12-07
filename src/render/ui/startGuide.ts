// ============================================================================
// 60-Sekunden-Starthilfe für Erstspieler (Baustein 25, Vorbild Hay Day)
// - Unaufdringliche, nicht-blockierende Leit-Pille im oberen freien HUD-Bereich
// - Leitet den aktuellen ersten Hof-Schritt deterministisch aus GameState ab
// - Verschwindet automatisch nach Kapitel 1 / Stufe 3 oder per Schließen-Knopf
// ============================================================================
import {
  CONTENT, goalReady, isFieldReady, type FieldObject, type GameState, type StationObject
} from '../../core';
import { bellImgHtml } from './uiIcons';

export type GuideTarget = 'ripe_field' | 'empty_field' | 'pen_chicken' | 'bakery' | 'open_ziele' | 'open_auftraege';

export interface GuideStep {
  readonly step: 1 | 2 | 3 | 4;
  readonly total: 4;
  readonly id: string;
  readonly title: string;
  readonly hint: string;
  readonly target: GuideTarget;
}

export const GUIDE_DISMISSED_KEY = 'winterhof_guide_dismissed';

/** Ermittelt den nächsten sinnvollen Erstspieler-Schritt rein aus dem Spielstand. */
export function computeGuideStep(state: Readonly<GameState>, now: number): GuideStep | null {
  if (state.level >= 3 || state.claimedGoals.includes('ch_1')) return null;
  if (state.stats.harvests >= 4 && state.stats.crafted >= 1 && state.stats.ordersDone >= 1) return null;

  if (state.stats.harvests < 4) {
    const fields = state.objects.filter((o): o is FieldObject => o.kind === 'field');
    if (fields.some((f) => isFieldReady(f, now))) {
      return {
        step: 1,
        total: 4,
        id: 'harvest',
        title: `Erste Ernte (${state.stats.harvests}/4)`,
        hint: 'Feld antippen & mit der Sichel wischen',
        target: 'ripe_field'
      };
    }
    if (fields.some((f) => !f.crop)) {
      return {
        step: 1,
        total: 4,
        id: 'plant',
        title: `Goldweizen säen (${state.stats.harvests}/4)`,
        hint: 'Leeres Feld antippen & Saat ziehen',
        target: 'empty_field'
      };
    }
    return {
      step: 1,
      total: 4,
      id: 'wait_crop',
      title: `Weizen wächst (${state.stats.harvests}/4)`,
      hint: 'Gleich reif – schau bei den Hühnern vorbei',
      target: 'pen_chicken'
    };
  }

  if (state.stats.collected === 0) {
    const hasReadyAnimal = state.objects.some(
      (o) => o.kind === 'pen' && o.animals.some((a) => a.state === 'ready')
    );
    if (hasReadyAnimal) {
      return {
        step: 2,
        total: 4,
        id: 'collect_egg',
        title: 'Frisches Ei abholen',
        hint: 'Hühnergehege antippen, Ei holen & füttern',
        target: 'pen_chicken'
      };
    }
  }

  if (state.stats.crafted === 0) {
    const bakery = state.objects.find(
      (o): o is StationObject => o.kind === 'station' && o.type === 'bakery'
    );
    if (bakery && bakery.ready.length > 0) {
      return {
        step: 3,
        total: 4,
        id: 'collect_bake',
        title: 'Plätzchen fertig!',
        hint: 'Backstube antippen & Butterplätzchen abholen',
        target: 'bakery'
      };
    }
    if (bakery && bakery.queue.length > 0) {
      return {
        step: 3,
        total: 4,
        id: 'wait_bake',
        title: 'Backstube duftet…',
        hint: 'Butterplätzchen backen – gleich abholen',
        target: 'bakery'
      };
    }
    return {
      step: 3,
      total: 4,
      id: 'start_bake',
      title: 'Butterplätzchen backen',
      hint: 'Backstube links antippen & Rezept starten',
      target: 'bakery'
    };
  }

  const ch1 = CONTENT.chapters.find((c) => c.id === 'ch_1');
  if (ch1 && goalReady(state, ch1)) {
    return {
      step: 4,
      total: 4,
      id: 'claim_ch1',
      title: 'Belohnung wartet!',
      hint: 'Hier tippen für dein Kapitel-1-Geschenk',
      target: 'open_ziele'
    };
  }

  return {
    step: 4,
    total: 4,
    id: 'first_order',
    title: 'Ersten Wunsch liefern',
    hint: 'Aufträge öffnen & ersten Wunschzettel erfüllen',
    target: 'open_auftraege'
  };
}

export interface StartGuideCallbacks {
  onFocus(target: GuideTarget): void;
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(GUIDE_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissed(val: boolean): void {
  try {
    if (val) localStorage.setItem(GUIDE_DISMISSED_KEY, '1');
    else localStorage.removeItem(GUIDE_DISMISSED_KEY);
  } catch {
    /* privates Fenster ohne Speicherzugriff */
  }
}

export class StartGuideView {
  private readonly root: HTMLElement;
  private readonly cb: StartGuideCallbacks;
  private currentStep: GuideStep | null = null;
  private suppressed = false;
  private dismissed = readDismissed();
  private lastSig = '';

  constructor(initialState: Readonly<GameState>, now: number, cb: StartGuideCallbacks) {
    this.cb = cb;
    this.root = document.createElement('div');
    this.root.id = 'starthilfe';
    this.root.hidden = true;
    this.root.setAttribute('role', 'status');
    this.root.setAttribute('aria-live', 'polite');
    this.root.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-sh-zu]')) {
        this.dismiss();
        return;
      }
      if (target?.closest('[data-sh-go]') && this.currentStep) {
        this.cb.onFocus(this.currentStep.target);
      }
    });
    document.body.appendChild(this.root);
    this.update(initialState, now);
  }

  isDismissed(): boolean {
    return this.dismissed;
  }

  isAvailable(state: Readonly<GameState>, now: number): boolean {
    return computeGuideStep(state, now) !== null;
  }

  dismiss(): void {
    this.dismissed = true;
    writeDismissed(true);
    this.root.hidden = true;
  }

  resetDismissed(state: Readonly<GameState>, now: number): void {
    this.dismissed = false;
    writeDismissed(false);
    this.update(state, now);
  }

  setSuppressed(hidden: boolean): void {
    if (this.suppressed === hidden) return;
    this.suppressed = hidden;
    this.root.hidden = this.suppressed || this.dismissed || !this.currentStep;
  }

  update(state: Readonly<GameState>, now: number): void {
    const step = computeGuideStep(state, now);
    this.currentStep = step;
    if (!step) {
      this.lastSig = '';
      this.root.hidden = true;
      delete this.root.dataset['step'];
      return;
    }

    const sig = `${step.step}|${step.id}|${step.title}|${step.hint}`;
    if (sig !== this.lastSig) {
      this.lastSig = sig;
      this.root.dataset['step'] = step.id;
      this.root.innerHTML = `<button type="button" class="sh-haupt" data-sh-go>
          ${bellImgHtml(26)}
          <span class="sh-schritt">${step.step}/${step.total}</span>
          <span class="sh-texte">
            <strong class="sh-titel">${step.title}</strong>
            <span class="sh-hint">${step.hint}</span>
          </span>
        </button>
        <button type="button" class="sh-zu" data-sh-zu aria-label="Starthilfe ausblenden"></button>`;
    }
    this.root.hidden = this.suppressed || this.dismissed;
  }

  destroy(): void {
    this.root.remove();
  }
}
