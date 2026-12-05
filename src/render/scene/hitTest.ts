// ============================================================================
// Exakte Bildform-Trefferprüfung (Baustein 12, Vorbild Hay Day / Clash of Clans)
// - Durchgang 1: Front-to-Back (computeDepthOrder absteigend) auf exakter Alpha-Maske
//   des Atlas-Frames (inkl. PixiJS v8 Trim & gedrehten Frames via tex.uvs).
// - Durchgang 2: ±1 Maskenzelle Touch-Toleranz für schmale Objekte (Laterne, Fahne).
// - Durchgang 3: Exakter Grundflächen-Rauten-Fallback (flache Wegplatten, leere Felder,
//   offene Weidefläche in Gehegen).
// ============================================================================
import { Texture } from 'pixi.js';
import { footprintOf, type MapObject } from '../../core';
import { fieldAtWorld } from './fields';
import { worldToGrid } from './iso';
import { placement, spriteDefs, spriteForObject } from './objects';

export interface SpriteUvFrame {
  readonly orig: { readonly width: number; readonly height: number };
  readonly trim: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null;
  readonly uvs: {
    readonly x0: number; readonly y0: number;
    readonly x1: number; readonly y1: number;
    readonly x3: number; readonly y3: number;
  };
}

export interface AlphaSheet {
  readonly width: number;
  readonly height: number;
  readonly alpha: Uint8Array;
}

export type AlphaSampler = (spriteKey: string, u: number, v: number, tolerant: boolean) => boolean;

const MAX_SHEET_DIM = 512;
const ALPHA_THRESHOLD = 24;

/**
 * Rechnet normierte Sprite-Koordinaten (u, v ∈ [0..1]) über Trim-Rechteck und
 * bilineare Frame-UVs exakt in Atlas-UVs um (unterstützt gedrehte & getrimmte Frames).
 */
export function mapSpriteUvToAtlasUv(u: number, v: number, frame: SpriteUvFrame): { u: number; v: number } | null {
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  const ow = frame.orig.width;
  const oh = frame.orig.height;
  if (!(ow > 0) || !(oh > 0)) return null;

  let tu = u;
  let tv = v;
  if (frame.trim) {
    const px = u * ow;
    const py = v * oh;
    const tr = frame.trim;
    if (tr.width <= 0 || tr.height <= 0) return null;
    if (px < tr.x || px > tr.x + tr.width || py < tr.y || py > tr.y + tr.height) return null;
    tu = (px - tr.x) / tr.width;
    tv = (py - tr.y) / tr.height;
  }

  const { uvs } = frame;
  const atlasU = uvs.x0 + (uvs.x1 - uvs.x0) * tu + (uvs.x3 - uvs.x0) * tv;
  const atlasV = uvs.y0 + (uvs.y1 - uvs.y0) * tu + (uvs.y3 - uvs.y0) * tv;
  return { u: atlasU, v: atlasV };
}

/** Prüft die 1-Byte-Alpha-Maske an (atlasU, atlasV), optional mit ±radius Nachbarschaft. */
export function sampleAlphaSheet(
  sheet: AlphaSheet,
  atlasU: number,
  atlasV: number,
  radius = 0,
  threshold = ALPHA_THRESHOLD
): boolean {
  if (sheet.width <= 0 || sheet.height <= 0) return false;
  const cx = Math.max(0, Math.min(sheet.width - 1, Math.floor(atlasU * sheet.width)));
  const cy = Math.max(0, Math.min(sheet.height - 1, Math.floor(atlasV * sheet.height)));
  if (radius <= 0) {
    return (sheet.alpha[cy * sheet.width + cx] ?? 0) >= threshold;
  }
  const x0 = Math.max(0, cx - radius);
  const x1 = Math.min(sheet.width - 1, cx + radius);
  const y0 = Math.max(0, cy - radius);
  const y1 = Math.min(sheet.height - 1, cy + radius);
  for (let y = y0; y <= y1; y++) {
    const row = y * sheet.width;
    for (let x = x0; x <= x1; x++) {
      if ((sheet.alpha[row + x] ?? 0) >= threshold) return true;
    }
  }
  return false;
}

/** Baut einmalig je Atlas-Seite eine kompakte CPU-Alpha-Maske (0 MB VRAM, kein GPU-readPixels). */
function buildAlphaSheet(resource: unknown, rawW: number, rawH: number): AlphaSheet | null {
  if (typeof document === 'undefined' || !resource || rawW <= 0 || rawH <= 0) return null;
  const scale = Math.min(1, MAX_SHEET_DIM / Math.max(rawW, rawH));
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  try {
    ctx.drawImage(resource as CanvasImageSource, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const alpha = new Uint8Array(w * h);
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = data[i * 4 + 3] ?? 0;
    }
    return { width: w, height: h, alpha };
  } catch {
    return null;
  }
}

export function createAtlasAlphaSampler(): { sample: AlphaSampler; aspect: (spriteKey: string) => number } {
  const sheets = new WeakMap<object, AlphaSheet | null>();

  const getSheet = (tex: Texture): AlphaSheet | null => {
    const src = tex.source as unknown as {
      resource?: unknown;
      pixelWidth?: number;
      pixelHeight?: number;
      width?: number;
      height?: number;
    };
    if (!src || typeof src !== 'object') return null;
    if (sheets.has(src)) return sheets.get(src) ?? null;
    const rw = src.pixelWidth ?? src.width ?? tex.orig.width;
    const rh = src.pixelHeight ?? src.height ?? tex.orig.height;
    const built = buildAlphaSheet(src.resource, rw, rh);
    sheets.set(src, built);
    return built;
  };

  const sample: AlphaSampler = (spriteKey, u, v, tolerant) => {
    const tex = Texture.from(spriteKey);
    const uv = mapSpriteUvToAtlasUv(u, v, {
      orig: tex.orig,
      trim: tex.trim ?? null,
      uvs: tex.uvs
    });
    if (!uv) return false;
    const sheet = getSheet(tex);
    if (!sheet) return true;
    return sampleAlphaSheet(sheet, uv.u, uv.v, tolerant ? 1 : 0);
  };

  const aspect = (spriteKey: string): number => {
    const tex = Texture.from(spriteKey);
    return tex.orig.height > 0 ? tex.orig.width / tex.orig.height : 1;
  };

  return { sample, aspect };
}

function hitSpriteSilhouette(
  obj: MapObject,
  wx: number,
  wy: number,
  sampleAlpha: AlphaSampler,
  getAspect: (spriteKey: string) => number,
  tolerant: boolean
): boolean {
  const key = spriteForObject(obj.type, obj.id);
  if (!key) return false;
  const def = spriteDefs()[key];
  if (!def) return false;
  const p = placement(obj);
  if (!(p.height > 0)) return false;
  const h = p.height;
  const w = getAspect(key) * h;
  if (!(w > 0)) return false;
  const x0 = p.ground.x - w / 2;
  const y0 = p.ground.y - h * def.anchorY;
  const u = (wx - x0) / w;
  const v = (wy - y0) / h;
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  return sampleAlpha(key, u, v, tolerant);
}

/**
 * Findet das vorderste Kartenobjekt am Weltpunkt (wx, wy):
 * 1. Exakte Bildform (Silhouette) vorn → hinten
 * 2. Schmale Touch-Toleranz (±1 Maskenzelle) vorn → hinten
 * 3. Exakte Grundflächen-Raute (Wegplatten, leere Felder, Gehege-Weide) vorn → hinten
 */
export function pickObjectAtWorld(
  wx: number,
  wy: number,
  objects: readonly MapObject[],
  depths: ReadonlyMap<string, number>,
  sampleAlpha: AlphaSampler,
  getAspect: (spriteKey: string) => number,
  ignoreId: string | null = null
): MapObject | null {
  const ordered = objects
    .filter((o) => o.id !== ignoreId)
    .map((o) => ({ obj: o, depth: depths.get(o.id) ?? placement(o).depth }))
    .sort((a, b) => b.depth - a.depth);

  // 1. Exakte Silhouette (Felder inkl. reifer Spitzen + Sprites)
  for (const { obj } of ordered) {
    if (obj.kind === 'field') {
      if (fieldAtWorld([obj], wx, wy)) return obj;
      continue;
    }
    if (hitSpriteSilhouette(obj, wx, wy, sampleAlpha, getAspect, false)) return obj;
  }

  // 2. Schmale Touch-Toleranz für dünne Masten / Pfosten
  for (const { obj } of ordered) {
    if (obj.kind === 'field') continue;
    if (hitSpriteSilhouette(obj, wx, wy, sampleAlpha, getAspect, true)) return obj;
  }

  // 3. Grundflächen-Raute (flache Wegplatten, Gehege-Innenfläche, leere Felder)
  const g = worldToGrid(wx, wy);
  for (const { obj } of ordered) {
    const fp = footprintOf(obj);
    if (g.gx >= obj.gx && g.gx < obj.gx + fp.w && g.gy >= obj.gy && g.gy < obj.gy + fp.h) {
      return obj;
    }
  }

  return null;
}
