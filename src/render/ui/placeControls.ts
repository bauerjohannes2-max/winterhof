// ============================================================================
// Platzier-Steuerung & Long-Press-Ring (Baustein 12, Vorbild Hay Day / Clash)
// - Daumengroße ✓ / ✕ / Lager-Leiste schwebt sauber bei der Vorschau
// - Klartext-Status (grünes Häkchen „Frei“ bzw. roter Grund), nie nur Farbe
// - Radialer goldener Halte-Ring beim langen Drücken auf bewegliche Objekte
// ============================================================================
import { CONTENT, footprintOf, type MapObject } from '../../core';
import type { Camera } from '../camera/camera';
import { gridToWorld } from '../scene/iso';
import { placementReasonText, type FootprintValidation } from '../scene/placement';
import { objectLabel } from './objectBar';

export interface PlaceControlsCallbacks {
  onConfirm(): void;
  onCancel(): void;
  onStore?(): void;
}

const RING_CIRC = 2 * Math.PI * 22;

function storeBoxSvg(): string {
  return `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7l8-4 8 4v10l-8 4-8-4V7zm8 2l5.5-2.7L12 3.8 6.5 6.3 12 9zm-6 .8v5.9l5 2.5v-5.9l-5-2.5zm12 0l-5 2.5v5.9l5-2.5V9.8z" fill="currentColor"/>
  </svg>`;
}

export class PlaceControls {
  private readonly root: HTMLElement;
  private readonly holdRing: HTMLElement;
  private readonly holdArc: SVGCircleElement;
  private readonly statusPill: HTMLElement;
  private readonly okBtn: HTMLButtonElement;
  private readonly cancelBtn: HTMLButtonElement;
  private readonly storeBtn: HTMLButtonElement;
  private readonly camera: Camera;

  private active = false;
  private curType = '';
  private curGx = 0;
  private curGy = 0;

  constructor(camera: Camera, cb: PlaceControlsCallbacks) {
    this.camera = camera;

    this.root = document.createElement('div');
    this.root.id = 'platzier-leiste';
    this.root.hidden = true;
    this.root.innerHTML = `<div class="pl-status" data-pl-status></div>
      <div class="pl-tasten">
        <button type="button" class="pl-btn abbrechen" data-platz="abbrechen" aria-label="Abbrechen">✕</button>
        <button type="button" class="pl-btn lager" data-platz="einlagern" aria-label="Einlagern" hidden>${storeBoxSvg()}</button>
        <button type="button" class="pl-btn ok" data-platz="ok" aria-label="Platzieren bestätigen">✓</button>
      </div>`;
    document.body.appendChild(this.root);

    this.statusPill = this.root.querySelector('[data-pl-status]') as HTMLElement;
    this.okBtn = this.root.querySelector('[data-platz="ok"]') as HTMLButtonElement;
    this.cancelBtn = this.root.querySelector('[data-platz="abbrechen"]') as HTMLButtonElement;
    this.storeBtn = this.root.querySelector('[data-platz="einlagern"]') as HTMLButtonElement;

    for (const btn of [this.okBtn, this.cancelBtn, this.storeBtn]) {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    this.okBtn.addEventListener('click', (e) => { e.stopPropagation(); cb.onConfirm(); });
    this.cancelBtn.addEventListener('click', (e) => { e.stopPropagation(); cb.onCancel(); });
    this.storeBtn.addEventListener('click', (e) => { e.stopPropagation(); cb.onStore?.(); });

    this.holdRing = document.createElement('div');
    this.holdRing.id = 'halte-ring';
    this.holdRing.hidden = true;
    this.holdRing.innerHTML = `<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(22,41,74,0.45)" stroke-width="5"/>
      <circle cx="28" cy="28" r="22" fill="none" stroke="#ffd76a" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${RING_CIRC.toFixed(1)}" stroke-dashoffset="${RING_CIRC.toFixed(1)}" transform="rotate(-90 28 28)"/>
    </svg>`;
    document.body.appendChild(this.holdRing);
    this.holdArc = this.holdRing.querySelectorAll('circle')[1] as SVGCircleElement;
  }

  show(kind: MapObject['kind'] | 'place', type: string, gx: number, gy: number, val: FootprintValidation, canStore: boolean): void {
    this.active = true;
    this.curType = type;
    this.curGx = gx;
    this.curGy = gy;
    this.root.hidden = false;

    const name = objectLabel({ kind: kind === 'place' ? (CONTENT.stations[type] ? 'station' : CONTENT.pens[type] ? 'pen' : type === 'field' ? 'field' : 'deco') : kind, type });
    this.statusPill.className = `pl-status ${val.ok ? 'frei' : 'gesperrt'}`;
    this.statusPill.textContent = val.ok ? `${name} · Frei` : `${name} · ${placementReasonText(val.reason ?? 'occupied')}`;

    this.okBtn.disabled = !val.ok;
    this.storeBtn.hidden = !canStore;
    this.tick();
  }

  setDragging(dragging: boolean): void {
    this.root.classList.toggle('ziehen', dragging);
  }

  hide(): void {
    this.active = false;
    this.root.hidden = true;
    this.root.classList.remove('ziehen');
  }

  tick(): void {
    if (!this.active || !this.curType) return;
    const fp = footprintOf({ type: this.curType });
    const ground = gridToWorld(this.curGx + fp.w / 2, this.curGy + fp.h / 2);
    const sc = this.camera.worldToScreen(ground.x, ground.y);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = this.root.offsetWidth || 180;
    const h = this.root.offsetHeight || 86;
    const pad = 12;
    let x = sc.x - w / 2;
    let y = sc.y + 42;
    if (y + h > vh - pad) y = sc.y - h - 56;
    x = Math.max(pad, Math.min(vw - w - pad, x));
    y = Math.max(pad, Math.min(vh - h - pad, y));
    this.root.style.left = `${Math.round(x)}px`;
    this.root.style.top = `${Math.round(y)}px`;
  }

  setHoldRing(x: number, y: number, progress: number): void {
    if (progress <= 0) {
      this.holdRing.hidden = true;
      return;
    }
    this.holdRing.hidden = false;
    this.holdRing.style.left = `${Math.round(x - 28)}px`;
    this.holdRing.style.top = `${Math.round(y - 28)}px`;
    this.holdArc.style.strokeDashoffset = `${(RING_CIRC * (1 - Math.min(1, progress))).toFixed(1)}`;
  }

  destroy(): void {
    this.root.remove();
    this.holdRing.remove();
  }
}
