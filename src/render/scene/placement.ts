// ============================================================================
// Platzier- und Verschiebe-Vorschau (Baustein 12, Vorbild Hay Day / Clash of Clans)
// - Reine Kern-Validierung (`canPlace`, `buildOccupancy`) mit blockierten Teilkacheln
// - Lokales, weich auslaufendes Hilfsraster rund ums Objekt in Ebene `auswahl`
// - Grün/Rot-Grundfläche + 4 Richtungspfeile + leicht angehobenes Objekt-Sprite
// ============================================================================
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import {
  buildOccupancy, canPlace, CONTENT, footprintOf, isPlotOwned, terrainMap, type GameState, type MapObject
} from '../../core';
import { gridToWorld, TILE_H, TILE_W, worldToGrid } from './iso';
import { placement, SHADOW_TINT, spriteDefs, spriteFor } from './objects';

export type PlaceReason = 'terrain' | 'locked' | 'occupied' | 'bounds';

export interface FootprintValidation {
  readonly ok: boolean;
  readonly reason?: PlaceReason;
  readonly blockedCells: ReadonlyArray<{ readonly dx: number; readonly dy: number }>;
}

const FIXED_PROPS = new Set<string>(CONTENT.map.fixed);

/** Darf das Objekt im Spiel verschoben werden? (Feste Hofplatz-Stationen & Hindernisse nein). */
export function isMovableObject(obj: Pick<MapObject, 'kind' | 'type'>): boolean {
  if (obj.kind === 'obstacle') return false;
  if (obj.kind === 'prop' && FIXED_PROPS.has(obj.type)) return false;
  return true;
}

/** Rechnet einen Welt-Mittelpunkt auf die passende ganze Raster-Ecke (gx, gy) für Grundfläche w×h. */
export function gridForWorldCenter(wx: number, wy: number, w: number, h: number): { gx: number; gy: number } {
  const g = worldToGrid(wx, wy);
  return { gx: Math.round(g.gx - w / 2), gy: Math.round(g.gy - h / 2) };
}

/** Klartext-Grund bei blockierter Platzierung (nie nur über Farbe kommunizieren). */
export function placementReasonText(reason: PlaceReason): string {
  switch (reason) {
    case 'occupied': return 'Platz ist belegt';
    case 'locked': return 'Erst das Land kaufen';
    case 'terrain': return 'Kein Bauplatz (Weg/Rand)';
    case 'bounds': return 'Außerhalb des Tals';
  }
}

/** Prüft die Gesamt-Grundfläche über `canPlace` und ermittelt alle blockierten Teilkacheln. */
export function validateFootprint(
  state: Pick<GameState, 'objects' | 'ownedPlots'>,
  gx: number,
  gy: number,
  w: number,
  h: number,
  ignoreId: string | null = null
): FootprintValidation {
  const occ = buildOccupancy(state.objects);
  const res = canPlace(state, gx, gy, w, h, ignoreId, occ);
  if (res.ok) return { ok: true, blockedCells: [] };

  const blockedCells: { dx: number; dy: number }[] = [];
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const cell = canPlace(state, gx + dx, gy + dy, 1, 1, ignoreId, occ);
      if (!cell.ok) blockedCells.push({ dx, dy });
    }
  }
  return { ok: false, reason: res.reason, blockedCells };
}

/** Sucht in Ringen bis Radius 24 die nächstgelegene gültige Kachel für Grundfläche w×h. */
export function findNearestValidTile(
  state: Pick<GameState, 'objects' | 'ownedPlots'>,
  targetGx: number,
  targetGy: number,
  w: number,
  h: number,
  ignoreId: string | null = null
): { gx: number; gy: number } | null {
  const occ = buildOccupancy(state.objects);
  const cx = Math.round(targetGx);
  const cy = Math.round(targetGy);
  for (let r = 0; r <= 24; r++) {
    const candidates: { gx: number; gy: number; d2: number }[] = [];
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        candidates.push({ gx: cx + dx, gy: cy + dy, d2: dx * dx + dy * dy });
      }
    }
    candidates.sort((a, b) => a.d2 - b.d2);
    for (const c of candidates) {
      if (canPlace(state, c.gx, c.gy, w, h, ignoreId, occ).ok) return { gx: c.gx, gy: c.gy };
    }
  }
  return null;
}

const LOCAL_GRID_RADIUS = 5;
const LIFT_PX = 10;

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export class PlacementPreview {
  readonly view = new Container({ label: 'platzier-vorschau' });
  private readonly localGrid = new Graphics({ label: 'lokal-raster' });
  private readonly footprint = new Graphics({ label: 'platzier-raute' });
  private readonly liftShadow = new Graphics({ label: 'schwebe-schatten' });
  private readonly previewSprite = new Sprite({ label: 'vorschau-sprite' });

  private active = false;
  private curType = '';
  private curGx = 0;
  private curGy = 0;
  private curW = 1;
  private curH = 1;
  private baseSpriteY = 0;
  private clock = 0;

  constructor() {
    this.view.visible = false;
    this.view.addChild(this.localGrid, this.footprint, this.liftShadow, this.previewSprite);
  }

  get isVisible(): boolean {
    return this.active;
  }

  show(
    type: string,
    gx: number,
    gy: number,
    state: Readonly<GameState>,
    ignoreId: string | null = null
  ): FootprintValidation {
    const fp = footprintOf({ type });
    const v = validateFootprint(state, gx, gy, fp.w, fp.h, ignoreId);
    this.active = true;
    this.view.visible = true;
    this.curType = type;
    this.curGx = gx;
    this.curGy = gy;
    this.curW = fp.w;
    this.curH = fp.h;

    this.drawLocalGrid(gx, gy, fp.w, fp.h, state, ignoreId);
    this.drawFootprint(type, gx, gy, fp.w, fp.h, v);
    this.updateSprite(type, gx, gy, fp.w, fp.h, v.ok);
    return v;
  }

  hide(): void {
    this.active = false;
    this.view.visible = false;
    this.curType = '';
  }

  update(dt: number): void {
    if (!this.active || dt <= 0) return;
    if (reducedMotion()) {
      this.previewSprite.y = this.baseSpriteY;
      return;
    }
    this.clock += Math.min(dt, 0.05);
    this.previewSprite.y = this.baseSpriteY + Math.sin(this.clock * 4.2) * 2.4;
  }

  /** Prüft, ob der Tipp/Zeigerpunkt (Welt) auf der Vorschau-Raute (+Finger-Puffer) oder dem schwebenden Bild liegt. */
  hitTest(wx: number, wy: number): boolean {
    if (!this.active) return false;
    const g = worldToGrid(wx, wy);
    const pad = 0.35;
    if (
      g.gx >= this.curGx - pad &&
      g.gx <= this.curGx + this.curW + pad &&
      g.gy >= this.curGy - pad &&
      g.gy <= this.curGy + this.curH + pad
    ) {
      return true;
    }
    if (this.previewSprite.visible && this.previewSprite.width > 0 && this.previewSprite.height > 0) {
      const x0 = this.previewSprite.x - this.previewSprite.width * this.previewSprite.anchor.x;
      const x1 = x0 + this.previewSprite.width;
      const y0 = this.previewSprite.y - this.previewSprite.height * this.previewSprite.anchor.y;
      const y1 = y0 + this.previewSprite.height;
      if (wx >= x0 - 12 && wx <= x1 + 12 && wy >= y0 - 8 && wy <= y1 + 8) return true;
    }
    return false;
  }

  private drawLocalGrid(
    gx: number,
    gy: number,
    w: number,
    h: number,
    state: Readonly<GameState>,
    ignoreId: string | null
  ): void {
    const g = this.localGrid;
    g.clear();
    const map = terrainMap();
    const occ = buildOccupancy(state.objects);
    const cx = gx + w / 2;
    const cy = gy + h / 2;
    const xMin = gx - LOCAL_GRID_RADIUS;
    const xMax = gx + w + LOCAL_GRID_RADIUS;
    const yMin = gy - LOCAL_GRID_RADIUS;
    const yMax = gy + h + LOCAL_GRID_RADIUS;

    for (let ty = yMin; ty < yMax; ty++) {
      for (let tx = xMin; tx < xMax; tx++) {
        const dist = Math.hypot(tx + 0.5 - cx, ty + 0.5 - cy) - Math.max(w, h) * 0.45;
        if (dist > LOCAL_GRID_RADIUS) continue;
        const fade = Math.max(0, Math.min(1, 1 - dist / LOCAL_GRID_RADIUS));
        if (fade <= 0.04) continue;

        const t = map.tileAt(tx, ty);
        if (!t || t.terrain !== 'snow' || t.surface !== 'none' || !isPlotOwned(t.zone, state)) {
          // Fremdes Land / Weg / Rand ganz zart abdunkeln
          this.diamond(g, tx, ty, 1, 1);
          g.fill({ color: 0x16294a, alpha: 0.12 * fade });
        } else {
          const who = occ.get(`${tx},${ty}`);
          if (who && who !== ignoreId) {
            this.diamond(g, tx, ty, 1, 1);
            g.fill({ color: 0xd94848, alpha: 0.14 * fade });
          }
        }

        this.diamond(g, tx, ty, 1, 1);
        g.stroke({ color: 0xffffff, alpha: 0.38 * fade, width: 1, pixelLine: true });
      }
    }
  }

  private drawFootprint(type: string, gx: number, gy: number, w: number, h: number, val: FootprintValidation): void {
    const g = this.footprint;
    g.clear();

    const fillCol = val.ok ? 0x3dd95d : 0xe84242;
    const lineCol = val.ok ? 0xd0ffbe : 0xffb3b3;
    const isPath = CONTENT.decorations[type]?.group === 'path';

    // Grundflächen-Raute
    this.diamond(g, gx, gy, w, h);
    g.fill({ color: fillCol, alpha: isPath ? 0.52 : 0.36 });
    g.stroke({ color: lineCol, alpha: 0.95, width: 2.5 });

    // Innere Kachellinien bei mehrfeldrigen Objekten
    if (w > 1 || h > 1) {
      for (let dx = 1; dx < w; dx++) {
        const a = gridToWorld(gx + dx, gy);
        const b = gridToWorld(gx + dx, gy + h);
        g.moveTo(a.x, a.y).lineTo(b.x, b.y);
      }
      for (let dy = 1; dy < h; dy++) {
        const a = gridToWorld(gx, gy + dy);
        const b = gridToWorld(gx + w, gy + dy);
        g.moveTo(a.x, a.y).lineTo(b.x, b.y);
      }
      g.stroke({ color: lineCol, alpha: 0.45, width: 1 });
    }

    // Blockierte Teilkacheln im Rot-Modus noch deutlicher markieren
    if (!val.ok && val.blockedCells.length > 0) {
      for (const c of val.blockedCells) {
        this.diamond(g, gx + c.dx, gy + c.dy, 1, 1);
        g.fill({ color: 0xc92222, alpha: 0.42 });
        g.stroke({ color: 0xffd2d2, alpha: 0.85, width: 1.5 });
      }
    }

    // 4 isometrische Richtungspfeile außerhalb der 4 Kantenmitten (Hay Day / Clash)
    const edges = [
      { mx: gx + w / 2, my: gy, nx: 0, ny: -1 },
      { mx: gx + w, my: gy + h / 2, nx: 1, ny: 0 },
      { mx: gx + w / 2, my: gy + h, nx: 0, ny: 1 },
      { mx: gx, my: gy + h / 2, nx: -1, ny: 0 }
    ];
    for (const e of edges) {
      const tip = gridToWorld(e.mx + e.nx * 0.44, e.my + e.ny * 0.44);
      const tx = e.ny !== 0 ? 0.16 : 0;
      const ty = e.nx !== 0 ? 0.16 : 0;
      const b1 = gridToWorld(e.mx + e.nx * 0.16 - tx, e.my + e.ny * 0.16 - ty);
      const b2 = gridToWorld(e.mx + e.nx * 0.16 + tx, e.my + e.ny * 0.16 + ty);
      g.moveTo(tip.x, tip.y).lineTo(b1.x, b1.y).lineTo(b2.x, b2.y).closePath();
      g.fill({ color: val.ok ? 0xffffff : 0xffd6d6, alpha: 0.92 });
      g.stroke({ color: val.ok ? 0x1c7a32 : 0x991b1b, width: 1.5 });
    }
  }

  private updateSprite(type: string, gx: number, gy: number, w: number, h: number, ok: boolean): void {
    const p = placement({ type, gx, gy });
    this.liftShadow.clear();

    const key = spriteFor(type);
    const def = key ? spriteDefs()[key] : undefined;
    if (!key || !def || !(p.height > 0)) {
      this.previewSprite.visible = false;
      this.baseSpriteY = p.ground.y;
      return;
    }

    const tex = Texture.from(key);
    this.previewSprite.texture = tex;
    this.previewSprite.anchor.set(0.5, def.anchorY);
    this.previewSprite.height = p.height;
    this.previewSprite.width = (tex.orig.width / tex.orig.height) * p.height;
    this.baseSpriteY = p.ground.y - LIFT_PX;
    this.previewSprite.position.set(p.ground.x, this.baseSpriteY);
    this.previewSprite.tint = ok ? 0xffffff : 0xffa8a8;
    this.previewSprite.alpha = 0.92;
    this.previewSprite.visible = true;

    const rx = Math.max(22, ((w + h) * TILE_W) * 0.22);
    const ry = Math.max(11, ((w + h) * TILE_H) * 0.22);
    this.liftShadow.ellipse(p.ground.x, p.ground.y, rx, ry).fill({ color: SHADOW_TINT, alpha: 0.34 });
  }

  private diamond(g: Graphics, gx: number, gy: number, w: number, h: number): void {
    const p0 = gridToWorld(gx, gy);
    const p1 = gridToWorld(gx + w, gy);
    const p2 = gridToWorld(gx + w, gy + h);
    const p3 = gridToWorld(gx, gy + h);
    g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).lineTo(p2.x, p2.y).lineTo(p3.x, p3.y).closePath();
  }
}
