// ============================================================================
// Illustrierte Spiel-Icons & echte Atlas-Thumbnails (Entscheidung 79, Anti-Vibe-Coding)
// - Mehrfarbige, konturierte Vektor-Icons im Alpen-Weihnachts-Stil (kein Strich-CSS!)
// - Echte Spiel-Sprite-Thumbnails aus dem geladenen PixiJS-Atlas (inkl. Trim & rotate=2)
// ============================================================================
import { Texture } from 'pixi.js';
import { spriteFor } from '../scene/objects';

const THUMB_CACHE = new Map<string, string | null>();
const THUMB_SIZE = 64;
const THUMB_PAD = 4;

/** Gekreuzte 3D-Bauhämmer in poliertem Holz & Stahl fürs Bauen-Medaillon (assets/ui/icon_build.png). */
export function buildMedallionIconSvg(size = 46): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_build.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Geprägte 3D-Goldmünze (assets/ui/icon_coin.png). */
export function coinIconSvg(size = 16): string {
  return `<img class="wh-coin" src="./assets/ui/icon_coin.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Kräftige goldene 4-Wege-Pfeile mit dunklem Comic-Umriss. */
export function moveIconSvg(size = 22): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M14 2.5 L19 7.5 H16 V12 H20.5 V9 L25.5 14 L20.5 19 V16 H16 V20.5 H19 L14 25.5 L9 20.5 H12 V16 H7.5 V19 L2.5 14 L7.5 9 V12 H12 V7.5 H9 Z"
      fill="#ffe169" stroke="#3a1906" stroke-width="2.1" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="2.2" fill="#fff7cf"/>
  </svg>`;
}

/** Warme Alpen-Backstube / Ofen-Medaillon für Werkstätten. */
export function bakeryIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M5 14 C5 7.5, 23 7.5, 23 14 V22.5 H5 Z" fill="#c95b2b" stroke="#3a1906" stroke-width="2" stroke-linejoin="round"/>
    <path d="M9 22.5 V16 C9 12.2, 19 12.2, 19 16 V22.5 Z" fill="#ffb838" stroke="#3a1906" stroke-width="1.8"/>
    <path d="M11.5 22.5 V17 C11.5 15, 16.5 15, 16.5 17 V22.5 Z" fill="#ffe896"/>
    <path d="M11 6.8 Q12.5 4.2 14 5.8 Q15.5 4.2 17 6.8" fill="none" stroke="#fff6df" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

/** Rot-weiß gestreifter Hofladen-Stand mit Holztheke. */
export function standIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="6" y="13" width="16" height="10" rx="1.5" fill="#b86b31" stroke="#3a1906" stroke-width="2"/>
    <path d="M4.5 12 L7.5 5.5 H20.5 L23.5 12 Z" fill="#df3530" stroke="#3a1906" stroke-width="2" stroke-linejoin="round"/>
    <path d="M9.5 6 L8.5 12 M14 6 V12 M18.5 6 L19.5 12" stroke="#fff8e7" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="7.5" y="14.5" width="13" height="3.2" rx="1" fill="#ffd968" stroke="#3a1906" stroke-width="1.3"/>
  </svg>`;
}

/** Hölzerner Grenzpflock & Land-Schild für die Hof-Erweiterung. */
export function landPlotIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <polygon points="14,13 25,18.5 14,24 3,18.5" fill="#7fd35a" stroke="#3a1906" stroke-width="2" stroke-linejoin="round"/>
    <rect x="12.2" y="6" width="3.6" height="12.5" rx="1.2" fill="#a8602a" stroke="#3a1906" stroke-width="1.8"/>
    <path d="M15.8 6.5 L22.5 9.2 L15.8 12 Z" fill="#ffd754" stroke="#3a1906" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;
}

/** Grünes 3D-Plus mit weißem Kern für Tierkauf & Hinzufügen. */
export function plusBadgeIconSvg(size = 20): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="#49b827" stroke="#3a1906" stroke-width="2"/>
    <path d="M12 7.2 V16.8 M7.2 12 H16.8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

/** Kleine goldene Uhr für Produktions- und Verkaufsdauer. */
export function clockIconSvg(size = 14): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="7.8" fill="#ffe68c" stroke="#3a1906" stroke-width="1.8"/>
    <path d="M10 5.5 V10 L13.2 11.8" fill="none" stroke="#3a1906" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

/** Handbemalte Holzkiste mit Latten und Messingecken fürs Einlagern. */
export function storeCrateIconSvg(size = 22): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="4" y="6" width="20" height="17" rx="3" fill="#c97d3b" stroke="#3a1906" stroke-width="2.1"/>
    <path d="M4 11.5 H24 M4 17.5 H24" stroke="#6e3610" stroke-width="1.6"/>
    <path d="M7.5 7 L20.5 22" stroke="#e49d56" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M7.5 7 L20.5 22" stroke="#3a1906" stroke-width="1.1" stroke-linecap="round" opacity="0.45"/>
    <rect x="4" y="6" width="20" height="4.2" rx="1.8" fill="#e8a762" stroke="#3a1906" stroke-width="1.8"/>
    <circle cx="7" cy="8.1" r="1" fill="#ffe680"/>
    <circle cx="21" cy="8.1" r="1" fill="#ffe680"/>
  </svg>`;
}

/** Fetter runder Bestätigen-Haken mit dunklem Umriss. */
export function checkIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M5.5 14.8 L11.2 20.4 L22.8 8.2" fill="none" stroke="#184c08" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5.5 14.8 L11.2 20.4 L22.8 8.2" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

/** Fettes rundes Abbrechen-Kreuz mit dunklem Umriss. */
export function crossIconSvg(size = 22): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M7.5 7.5 L20.5 20.5 M20.5 7.5 L7.5 20.5" fill="none" stroke="#5d0909" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M7.5 7.5 L20.5 20.5 M20.5 7.5 L7.5 20.5" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`;
}

/** Handgemalte 3D-Erntesichel (assets/ui/icon_sickle.png). */
export function sickleImgHtml(size = 34): string {
  return `<img class="wh-tool-img" src="./assets/ui/icon_sickle.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Geschwungene glänzende Ernte-Sichel mit gedrechseltem Holzgriff (Fallback-Vektor). */
export function sickleIconSvg(size = 30): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M7.5 29.5 L14.5 21.5" stroke="#3a1906" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M7.5 29.5 L14.5 21.5" stroke="#b96d32" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="14.5" cy="21.5" r="2.6" fill="#ffd859" stroke="#3a1906" stroke-width="1.6"/>
    <path d="M14 21 C9.5 12, 18 4.5, 30 6.5 C24.5 10.8, 22.5 17, 17 21.5 Z"
      fill="#eef5fc" stroke="#3a1906" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 18 C14.5 12.2, 20.2 7.5, 27.5 7.6" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

/** Kleines weihnachtliches Stechpalmen-Paar mit zwei roten Beeren als Eck-Akzent. */
export function hollyCornerSvg(): string {
  return `<svg class="wh-holly" width="28" height="22" viewBox="0 0 32 24" aria-hidden="true">
    <path d="M15 12 C11 5, 4 5, 2 10 C6 11, 7 15, 4 18 C9 18, 12 16, 15 12 Z" fill="#3a9d23" stroke="#1e4d0e" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16 11 C20 4, 27 4, 30 9 C26 10, 25 14, 28 17 C23 17, 19 15, 16 11 Z" fill="#4bb82f" stroke="#1e4d0e" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="13.5" cy="13.5" r="3.4" fill="#e52d27" stroke="#5c0a08" stroke-width="1.4"/>
    <circle cx="18.2" cy="14.2" r="3.1" fill="#f03e38" stroke="#5c0a08" stroke-width="1.4"/>
    <circle cx="12.5" cy="12.3" r="1" fill="#ffffff" opacity="0.85"/>
    <circle cx="17.3" cy="13.0" r="0.9" fill="#ffffff" opacity="0.85"/>
  </svg>`;
}

/** Handgemalter goldener 3D-Erfahrungs-Stern mit Stufenzahl (assets/ui/icon_star.png). */
export function starLevelIconSvg(level: number, size = 46): string {
  const fs = Math.max(11, Math.round(size * 0.40));
  const stroke = size >= 36 ? 3.4 : 2.2;
  return `<span class="hud-star-wrap" style="width:${size}px;height:${size}px">`
    + `<img class="hud-star-img" src="./assets/ui/icon_star.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`
    + `<span class="hud-star-num" style="font-size:${fs}px;-webkit-text-stroke:${stroke}px #4e2202">${level}</span>`
    + `</span>`;
}

/** Handgemaltes 3D-Glöckchen mit Schleife (assets/ui/icon_bell.png). */
export function bellImgHtml(size = 28): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_bell.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemalter 3D-Ernte-Silo mit Schneehaube (assets/ui/icon_silo.png). */
export function siloIconSvg(size = 34): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_silo.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemalte rote 3D-Alpen-Scheune mit Schneehaube (assets/ui/icon_barn.png). */
export function barnIconSvg(size = 34): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_barn.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemaltes 3D-Klemmbrett mit rotem Siegel (assets/ui/icon_orders.png). */
export function ordersIconSvg(size = 38): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_orders.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemaltes goldenes 3D-Zahnrad (assets/ui/icon_settings.png). */
export function settingsIconSvg(size = 36): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_settings.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Rote Alpen-Bergbahn-Gondel am Seil für die Bergdorf-Lieferungen (Stufe 9). */
export function gondolaIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M2 7 L26 4" stroke="#3a1906" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M14 5.5 V10" stroke="#3a1906" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="6" y="10" width="16" height="13" rx="3.2" fill="#cf352e" stroke="#3a1906" stroke-width="2"/>
    <path d="M6.5 11.5 C9 9, 19 9, 21.5 11.5" fill="#f7fbff" stroke="#3a1906" stroke-width="1.3"/>
    <rect x="8.5" y="13.5" width="4.5" height="5" rx="1" fill="#ffe794" stroke="#3a1906" stroke-width="1.2"/>
    <rect x="15" y="13.5" width="4.5" height="5" rx="1" fill="#ffe794" stroke="#3a1906" stroke-width="1.2"/>
    <path d="M6 19.8 H22" stroke="#ffd54a" stroke-width="1.8"/>
  </svg>`;
}

/** Handgemaltes 3D-Schlittenglöckchen mit Schleife fürs Hof-Besucher-Angebot (assets/ui/icon_bell.png). */
export function visitorIconSvg(size = 36): string {
  return bellImgHtml(size);
}

/** Eisblaues Eisloch mit goldenem Weihnachtskarpfen für das Eisfischen am Sternsee (Stufe 13). */
export function fishingIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <ellipse cx="14" cy="18.5" rx="10.5" ry="5.5" fill="#d9f1ff" stroke="#3a1906" stroke-width="2"/>
    <ellipse cx="14" cy="18.5" rx="7.2" ry="3.2" fill="#2a79b8" stroke="#184770" stroke-width="1.3"/>
    <path d="M8.5 14.5 C10 8.5, 18.5 8, 20.5 13 C18 15, 11 16, 8.5 14.5 Z" fill="#f7a828" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M20 12.8 L24 10 L23.5 15.5 Z" fill="#f36f21" stroke="#3a1906" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="11.8" cy="12" r="1.1" fill="#3a1906"/>
    <path d="M12 4.5 V7.2 M10.6 5.8 H13.4" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;
}

/** Spitzhacke, warm leuchtende Grubenlampe & Bergkristall für den Schneestollen (Stufe 16). */
export function mineIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M6 22 L15 11" stroke="#9e5a28" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M6 22 L15 11" stroke="#3a1906" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M9 7.5 Q16 5.5 22.5 11.5 L20.5 13.5 Q15.5 9.5 10.5 10 Z" fill="#cbd5e1" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="17" y="13.5" width="7" height="9" rx="2" fill="#ffd859" stroke="#3a1906" stroke-width="1.8"/>
    <rect x="18.6" y="15.5" width="3.8" height="4.5" rx="1" fill="#fff8cf"/>
    <polygon points="8.5,14 11.5,17.5 8.5,21 5.5,17.5" fill="#7dd3fc" stroke="#1e4d70" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`;
}

/** Festliche Weihnachtsmarkt-Bude mit goldenem Fest-Stern (Stufe 20). */
export function festivalIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M4 11.5 L14 5.5 L24 11.5 L22.5 13 H5.5 Z" fill="#cf352e" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M6.5 13 V23 H21.5 V13" fill="#a8622b" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="8.5" y="14" width="11" height="5" rx="1" fill="#fff3bd" stroke="#5c2f10" stroke-width="1.2"/>
    <path d="M7.5 13 L10 10.5 L12.5 13 L15.5 10.5 L18 13 L20.5 10.5" fill="none" stroke="#fff7e2" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 2.5 L15.4 5.4 L18.6 5.8 L16.2 8 L16.8 11.2 L14 9.7 L11.2 11.2 L11.8 8 L9.4 5.8 L12.6 5.4 Z" fill="#ffd54a" stroke="#3a1906" stroke-width="1.3" stroke-linejoin="round"/>
  </svg>`;
}

const PATH_PALETTES: Record<string, { top: string; edge: string; speck: string }> = {
  path_snow: { top: '#f2f8ff', edge: '#b8d3eb', speck: '#ffffff' },
  path_gravel: { top: '#d2c2aa', edge: '#968268', speck: '#efe4d2' },
  path_planks: { top: '#b8723a', edge: '#743f18', speck: '#deb07a' },
  path_cobble: { top: '#9da9b8', edge: '#606c7a', speck: '#d5dfeb' },
  path_flagstone: { top: '#b5b8aa', edge: '#73776a', speck: '#e5e7db' },
  path_star: { top: '#ffd863', edge: '#b5740a', speck: '#fff8cf' }
};

/** Gemalte isometrische Wegplatten-Kachel für Bau-Karten ohne separates Sprite. */
export function pathTileIconSvg(decoType: string): string {
  const pal = PATH_PALETTES[decoType] ?? { top: '#c9884f', edge: '#7d481e', speck: '#f2c799' };
  return `<svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
    <polygon points="22,12 40,22 22,32 4,22" fill="${pal.edge}" stroke="#3a1906" stroke-width="2.2" stroke-linejoin="round" transform="translate(0,4)"/>
    <polygon points="22,10 40,20 22,30 4,20" fill="${pal.top}" stroke="#3a1906" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="17" cy="19" r="2.2" fill="${pal.speck}" opacity="0.85"/>
    <circle cx="26" cy="22" r="1.7" fill="${pal.speck}" opacity="0.8"/>
    <circle cx="22" cy="16" r="1.4" fill="${pal.speck}" opacity="0.75"/>
  </svg>`;
}

/**
 * Schneidet einmalig ein scharfes 64×64-Vorschaubild direkt aus einem geladenen PixiJS-Atlas aus.
 * Berücksichtigt `frame`, `source.resolution` und `rotate === 2` (90°-Atlas-Drehung).
 */
function renderTextureThumbnail(key: string, cacheKey: string, pad = THUMB_PAD): string | null {
  if (THUMB_CACHE.has(cacheKey)) return THUMB_CACHE.get(cacheKey) ?? null;

  if (!key || typeof document === 'undefined') {
    THUMB_CACHE.set(cacheKey, null);
    return null;
  }

  try {
    const tex = Texture.from(key);
    const src = tex.source as unknown as { resource?: unknown; resolution?: number };
    const res = src?.resource;
    if (!res) {
      THUMB_CACHE.set(cacheKey, null);
      return null;
    }

    const r = src.resolution || 1;
    const fw = tex.frame.width * r;
    const fh = tex.frame.height * r;
    const fx = tex.frame.x * r;
    const fy = tex.frame.y * r;
    const rotated = tex.rotate === 2;
    const visW = tex.orig.width;
    const visH = tex.orig.height;
    if (!(fw > 0) || !(fh > 0) || !(visW > 0) || !(visH > 0)) {
      THUMB_CACHE.set(cacheKey, null);
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = THUMB_SIZE;
    canvas.height = THUMB_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      THUMB_CACHE.set(cacheKey, null);
      return null;
    }

    const avail = THUMB_SIZE - pad * 2;
    const scale = Math.min(avail / visW, avail / visH);
    const drawW = visW * scale;
    const drawH = visH * scale;
    const offX = (THUMB_SIZE - drawW) / 2;
    const offY = (THUMB_SIZE - drawH) / 2;

    const trim = tex.trim;
    const tx = trim ? trim.x * scale : 0;
    const ty = trim ? trim.y * scale : 0;
    const tw = trim ? trim.width * scale : drawW;
    const th = trim ? trim.height * scale : drawH;
    const dx = offX + tx;
    const dy = offY + ty;

    if (rotated) {
      // PixiJS v8 setzt tex.frame bereits auf (rect.h × rect.w) im Atlas:
      // Atlas +X läuft Sprite Unten→Oben, Atlas +Y läuft Sprite Links→Rechts → -90° richtet exakt auf.
      ctx.save();
      ctx.translate(dx + tw / 2, dy + th / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(res as CanvasImageSource, fx, fy, fw, fh, -th / 2, -tw / 2, th, tw);
      ctx.restore();
    } else {
      ctx.drawImage(res as CanvasImageSource, fx, fy, fw, fh, dx, dy, tw, th);
    }

    const url = canvas.toDataURL('image/png');
    THUMB_CACHE.set(cacheKey, url);
    return url;
  } catch {
    THUMB_CACHE.set(cacheKey, null);
    return null;
  }
}

/** Schneidet einmalig ein 64×64-Objekt-Vorschaubild aus dem geladenen PixiJS-Atlas aus. */
export function spriteThumbnailUrl(type: string): string | null {
  const key = type === 'field' ? 'snow_field_plot' : spriteFor(type);
  if (!key) {
    THUMB_CACHE.set(type, null);
    return null;
  }
  return renderTextureThumbnail(key, type);
}

/** Schneidet einmalig das reife Pflanzen-Thumbnail einer Feldfrucht (`feld_<crop>_3`) aus dem `felder`-Atlas aus. */
export function cropThumbnailUrl(cropId: string): string | null {
  if (!cropId) return null;
  return renderTextureThumbnail(`feld_${cropId}_3`, `crop:${cropId}`, 1);
}
