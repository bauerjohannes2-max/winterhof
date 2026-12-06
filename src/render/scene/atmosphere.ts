// ============================================================================
// Winter-Atmosphäre: Kaminrauch, sanfter Schneefall & Tag/Abend/Nacht-Licht
// (Baustein 16, Entsch. 90, GRAFIK_TECHNIK §5)
// - Liegt komplett in Ebene `effekte`, nur 1 winzige 32×32 Radial-Canvas-Textur
// - Kaminrauch & Schneefall bleiben bei `reducedMotion` oder vor `enableAmbient()`
//   streng unsichtbar -> Start-Snapshot `b05-start.png` bleibt 100 % deterministisch.
// ============================================================================
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { MapObject } from '../../core';
import type { Rect } from './iso';
import { placement } from './objects';

export type LightingMode = 'day' | 'dusk' | 'night' | 'auto';
export type ResolvedLighting = 'day' | 'dusk' | 'night';

export interface SmokeSource {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface LightSource {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** Relative Schornstein-Versätze bezogen auf (ground.x, ground.y - height) je Gebäudetyp */
export const CHIMNEY_OFFSETS: Record<string, { dx: number; dy: number }> = {
  chalet: { dx: 0.25, dy: 0.14 },
  bakery: { dx: 0.13, dy: 0.08 },
  patisserie: { dx: 0.15, dy: 0.12 },
  teahouse: { dx: 0.08, dy: 0.15 },
  apple_stand: { dx: 0.10, dy: 0.14 },
  almond_hut: { dx: 0.12, dy: 0.12 },
  gift_workshop: { dx: 0.14, dy: 0.13 },
  wreath_shop: { dx: 0.12, dy: 0.14 },
  wichtel_post: { dx: 0.13, dy: 0.12 },
  toy_workshop: { dx: 0.16, dy: 0.13 },
  candle_workshop: { dx: 0.15, dy: 0.12 },
  chocolate_factory: { dx: 0.16, dy: 0.12 },
  gingerbread_house: { dx: 0.15, dy: 0.13 },
  bell_foundry: { dx: 0.16, dy: 0.12 }
};

/** Lichtpunkt-Versätze für Abend- & Nacht-Lichtstimmung */
const LIGHT_OFFSETS: Record<string, { dx: number; dy: number; r: number }> = {
  chalet: { dx: 0.02, dy: 0.45, r: 220 },
  christmasTree: { dx: 0, dy: 0.48, r: 240 },
  bakery: { dx: -0.02, dy: 0.52, r: 170 },
  patisserie: { dx: 0, dy: 0.52, r: 165 },
  gift_workshop: { dx: 0, dy: 0.50, r: 165 },
  teahouse: { dx: 0, dy: 0.54, r: 155 },
  apple_stand: { dx: 0, dy: 0.55, r: 150 },
  almond_hut: { dx: 0, dy: 0.55, r: 150 },
  wreath_shop: { dx: 0, dy: 0.52, r: 160 },
  wichtel_post: { dx: 0, dy: 0.52, r: 160 },
  toy_workshop: { dx: 0, dy: 0.50, r: 175 },
  candle_workshop: { dx: 0, dy: 0.50, r: 170 },
  chocolate_factory: { dx: 0, dy: 0.50, r: 175 },
  gingerbread_house: { dx: 0, dy: 0.50, r: 175 },
  bell_foundry: { dx: 0, dy: 0.52, r: 185 },
  lantern: { dx: 0, dy: 0.26, r: 135 },
  light_reindeer: { dx: 0, dy: 0.42, r: 130 },
  lightarch: { dx: 0, dy: 0.44, r: 185 },
  giant_candle: { dx: 0, dy: 0.14, r: 140 },
  nativity_scene: { dx: 0, dy: 0.45, r: 160 },
  bell_tower: { dx: 0, dy: 0.42, r: 175 },
  market_stall: { dx: 0, dy: 0.50, r: 165 },
  star_carousel: { dx: 0, dy: 0.44, r: 190 },
  market_plaza: { dx: 0, dy: 0.42, r: 230 }
};

/** Bestimmt die aktive Lichtstimmung aus der Einstellung und Tagesstunde (0–23). */
export function resolveLighting(mode: LightingMode, hour: number): ResolvedLighting {
  if (mode === 'day' || mode === 'dusk' || mode === 'night') return mode;
  if (hour >= 6 && hour < 17) return 'day';
  if ((hour >= 17 && hour < 20) || (hour >= 5 && hour < 6)) return 'dusk';
  return 'night';
}

/** Liefert Kaminrauch-Quellen für das Chalet, die Backstube und aktiv produzierende Werkstätten. */
export function smokeSourcesFor(objects: readonly MapObject[]): SmokeSource[] {
  const out: SmokeSource[] = [];
  for (const obj of objects) {
    const off = CHIMNEY_OFFSETS[obj.type];
    if (!off) continue;
    if (obj.kind === 'station') {
      if (obj.wrapped) continue;
      const active = obj.queue.length > 0 || obj.type === 'bakery';
      if (!active) continue;
    } else if (obj.type !== 'chalet') {
      continue;
    }
    const p = placement(obj);
    out.push({
      id: obj.id,
      x: p.ground.x + p.height * off.dx,
      y: p.ground.y - p.height * (0.88 - off.dy)
    });
  }
  return out;
}

/** Liefert warme goldene Lichtquellen für Abend- und Nachtstimmung. */
export function lightSourcesFor(objects: readonly MapObject[]): LightSource[] {
  const out: LightSource[] = [];
  for (const obj of objects) {
    if (obj.kind === 'station' && obj.wrapped) continue;
    const off = LIGHT_OFFSETS[obj.type];
    if (!off) continue;
    const p = placement(obj);
    out.push({
      id: obj.id,
      x: p.ground.x + p.height * off.dx,
      y: p.ground.y - p.height * (0.90 - off.dy),
      radius: off.r
    });
  }
  return out;
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function createSoftGlowTexture(): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.58)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return Texture.from(c);
}

interface Puff {
  readonly sprite: Sprite;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  phase: number;
}

interface Snowflake {
  readonly sprite: Sprite;
  x: number;
  y: number;
  vy: number;
  vx: number;
  phase: number;
  baseAlpha: number;
  scale: number;
}

const MAX_PUFFS = 30;
const SNOW_COUNT = 26;

export class AtmosphereView {
  readonly view = new Container({ label: 'winter-atmosphaere' });
  private readonly tintOverlay = new Graphics({ label: 'licht-filter' });
  private readonly haloLayer = new Container({ label: 'licht-punkte' });
  private readonly smokeLayer = new Container({ label: 'kamin-rauch' });
  private readonly snowLayer = new Container({ label: 'schneefall' });

  private readonly softTex: Texture | null;
  private readonly puffs: Puff[] = [];
  private readonly flakes: Snowflake[] = [];
  private readonly halos: Sprite[] = [];

  private smokeSources: SmokeSource[] = [];
  private lightSources: LightSource[] = [];
  private ambientActive = false;
  private lightingMode: LightingMode = 'day';
  private resolvedLighting: ResolvedLighting = 'day';
  private smokeTimer = 0;
  private smokeCursor = 0;
  private snowSeeded = false;
  private clock = 0;
  private lastView: Rect = { x0: -900, y0: -500, x1: 900, y1: 500 };

  constructor(objects: readonly MapObject[]) {
    this.softTex = createSoftGlowTexture();
    this.smokeLayer.visible = false;
    this.snowLayer.visible = false;
    this.haloLayer.visible = false;
    this.tintOverlay.visible = false;

    this.view.addChild(this.smokeLayer, this.tintOverlay, this.haloLayer, this.snowLayer);
    this.initPools();
    this.sync(objects);
  }

  get currentLighting(): ResolvedLighting {
    return this.resolvedLighting;
  }

  enableAmbient(): void {
    this.ambientActive = true;
    const active = !reducedMotion();
    this.smokeLayer.visible = active;
    this.snowLayer.visible = active;
  }

  setLighting(mode: LightingMode, nowDate = new Date()): void {
    this.lightingMode = mode;
    const next = resolveLighting(mode, nowDate.getHours());
    if (next === this.resolvedLighting && this.haloLayer.visible === (next !== 'day')) return;
    this.resolvedLighting = next;
    this.redrawLighting();
  }

  sync(objects: readonly MapObject[]): void {
    this.smokeSources = smokeSourcesFor(objects);
    this.lightSources = lightSourcesFor(objects);
    this.rebuildHalos();
    this.redrawLighting();
  }

  update(dt: number, viewRect: Rect): void {
    this.lastView = viewRect;
    if (this.resolvedLighting !== 'day') {
      this.redrawOverlayOnly(viewRect);
    }
    if (!this.ambientActive || reducedMotion() || dt <= 0) return;

    const step = Math.min(dt, 0.05);
    this.clock += step;

    // 1. Kaminrauch
    if (this.smokeSources.length > 0) {
      this.smokeTimer += step;
      if (this.smokeTimer >= 0.42) {
        this.smokeTimer = 0;
        const src = this.smokeSources[this.smokeCursor % this.smokeSources.length];
        this.smokeCursor++;
        if (src) this.spawnPuff(src);
      }
    }
    for (const p of this.puffs) {
      if (!p.active) continue;
      p.life -= step;
      if (p.life <= 0) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const prog = 1 - p.life / p.maxLife;
      p.sprite.x += (p.vx + Math.sin(this.clock * 1.9 + p.phase) * 4.5) * step;
      p.sprite.y += p.vy * step;
      const sc = 0.38 + prog * 0.95;
      p.sprite.scale.set(sc);
      p.sprite.alpha = Math.sin(prog * Math.PI) * 0.36;
    }

    // 2. Sanfter Schneefall im aktuellen Kamera-Ausschnitt
    this.updateSnow(step, viewRect);
  }

  private initPools(): void {
    if (!this.softTex) return;
    for (let i = 0; i < MAX_PUFFS; i++) {
      const sp = new Sprite({ texture: this.softTex, anchor: 0.5, tint: 0xf7fbff });
      sp.visible = false;
      this.smokeLayer.addChild(sp);
      this.puffs.push({ sprite: sp, active: false, life: 0, maxLife: 2.8, vx: 8, vy: -22, phase: i * 0.7 });
    }
    for (let i = 0; i < SNOW_COUNT; i++) {
      const sp = new Sprite({ texture: this.softTex, anchor: 0.5, tint: 0xffffff });
      this.snowLayer.addChild(sp);
      const scale = 0.14 + (i % 4) * 0.05;
      sp.scale.set(scale);
      this.flakes.push({
        sprite: sp,
        x: 0,
        y: 0,
        vy: 20 + (i % 5) * 4.2,
        vx: -5 + (i % 3) * 3,
        phase: i * 0.9,
        baseAlpha: 0.28 + (i % 4) * 0.08,
        scale
      });
    }
  }

  private spawnPuff(src: SmokeSource): void {
    const slot = this.puffs.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.maxLife = 2.6;
    slot.life = slot.maxLife;
    slot.vx = 7 + (this.smokeCursor % 3) * 2.5;
    slot.vy = -21 - (this.smokeCursor % 2) * 4;
    slot.sprite.position.set(src.x, src.y);
    slot.sprite.scale.set(0.38);
    slot.sprite.alpha = 0;
    slot.sprite.visible = true;
  }

  private updateSnow(step: number, r: Rect): void {
    const w = Math.max(200, r.x1 - r.x0);
    const h = Math.max(150, r.y1 - r.y0);
    if (!this.snowSeeded) {
      this.snowSeeded = true;
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        if (!f) continue;
        f.x = r.x0 + ((i * 73) % 100) / 100 * w;
        f.y = r.y0 + ((i * 37) % 100) / 100 * h;
      }
    }
    for (const f of this.flakes) {
      f.y += f.vy * step;
      f.x += (f.vx + Math.sin(this.clock * 1.4 + f.phase) * 9) * step;
      if (f.y > r.y1 + 24) { f.y = r.y0 - 20; f.x = r.x0 + (((f.x - r.x0) % w + w) % w); }
      if (f.x < r.x0 - 24) f.x += w + 40;
      else if (f.x > r.x1 + 24) f.x -= w + 40;
      f.sprite.position.set(f.x, f.y);
      f.sprite.alpha = f.baseAlpha;
    }
  }

  private rebuildHalos(): void {
    for (const h of this.halos) {
      this.haloLayer.removeChild(h);
      h.destroy();
    }
    this.halos.length = 0;
    if (!this.softTex) return;
    for (const src of this.lightSources) {
      const sp = new Sprite({ texture: this.softTex, anchor: 0.5, tint: 0xffcb66 });
      sp.blendMode = 'add';
      sp.position.set(src.x, src.y);
      sp.width = src.radius;
      sp.height = src.radius * 0.85;
      this.haloLayer.addChild(sp);
      this.halos.push(sp);
    }
  }

  private redrawLighting(): void {
    const isDay = this.resolvedLighting === 'day';
    this.tintOverlay.visible = !isDay;
    this.haloLayer.visible = !isDay;
    if (isDay) return;

    const haloAlpha = this.resolvedLighting === 'night' ? 0.58 : 0.34;
    for (const h of this.halos) h.alpha = haloAlpha;
    this.redrawOverlayOnly(this.lastView);
  }

  private redrawOverlayOnly(r: Rect): void {
    if (this.resolvedLighting === 'day') return;
    const color = this.resolvedLighting === 'night' ? 0x0d1b3d : 0x3b2358;
    const alpha = this.resolvedLighting === 'night' ? 0.33 : 0.14;
    const pad = 260;
    this.tintOverlay.clear();
    this.tintOverlay
      .rect(r.x0 - pad, r.y0 - pad, (r.x1 - r.x0) + pad * 2, (r.y1 - r.y0) + pad * 2)
      .fill({ color, alpha });
  }

  get mode(): LightingMode {
    return this.lightingMode;
  }
}
