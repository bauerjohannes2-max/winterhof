// ============================================================================
// Illustrierte Spiel-Icons & echte Atlas-Thumbnails (Entscheidung 79, Anti-Vibe-Coding)
// - Mehrfarbige, konturierte Vektor-Icons im Alpen-Weihnachts-Stil (kein Strich-CSS!)
// - Echte Spiel-Sprite-Thumbnails aus dem geladenen PixiJS-Atlas (inkl. Trim & rotate=2)
// ============================================================================
import { Texture } from 'pixi.js';
import { CONTENT } from '../../core';
import { spriteFor } from '../scene/objects';

const THUMB_CACHE = new Map<string, string | null>();
const THUMB_SIZE = 64;
const THUMB_PAD = 4;

const ITEM_SHEET_COLS = 9;
const ITEM_SHEET_ROWS = 8;

const ITEM_SHEET_ORDER: readonly string[] = [
  // Zeile 0: Bogen 1 – Tierprodukte & Start-Gebäck
  'egg', 'starmilk', 'wool', 'firewood', 'letter', 'honeycomb', 'sled_charm', 'butterplaetzchen', 'waffles',
  // Zeile 1: Bogen 2 – Backstube, Punschstand & Konditorei
  'lebkuchen', 'stollen', 'winter_punch', 'matcha_latte', 'hot_cocoa', 'cinnamon_tea', 'berry_tart', 'tiramisu', 'matcha_tiramisu',
  // Zeile 2: Bogen 3 – Geschenke, Äpfel, Mandeln & Kränze
  'wool_scarf', 'cookie_tin', 'mega_gift', 'baked_apple', 'apple_punch', 'candied_almonds', 'marzipan', 'advent_wreath', 'door_wreath',
  // Zeile 3: Bogen 4 – Wichtelpost, Spielzeug, Kerzen & Schokolade
  'wishlist', 'xmas_card', 'rocking_horse', 'toy_train', 'nutcracker', 'advent_candle', 'honey_candle', 'orange_chocolate', 'pralines',
  // Zeile 4: Bogen 5 – Schoko-Nikolaus, Lebkuchen, Glocken & Werkzeuge 1
  'choco_santa', 'honey_cake', 'printen', 'gingerbread_mansion', 'sleigh_bells', 'little_bell', 'star_lantern', 'shovel', 'pickaxe',
  // Zeile 5: Bogen 6 – Werkzeuge 2 & Baumaterialien
  'icepick', 'spade', 'shingle', 'clamp', 'resin', 'land_deed', 'mallet', 'boundary_stake', 'ice_auger',
  // Zeile 6: Bogen 7 – Grubenlampe, Fische & Erze
  'mine_lamp', 'carp_xmas', 'trout_alpine', 'char_winter', 'carp_gold', 'coal', 'rock_crystal', 'silver_ore', 'gold_ore',
  // Zeile 7: Bogen 8 – 6 Wegplatten
  'path_snow', 'path_gravel', 'path_planks', 'path_cobble', 'path_flagstone', 'path_star'
];

const ITEM_SHEET_POS: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(
  ITEM_SHEET_ORDER.map((id, idx) => [id, [idx % ITEM_SHEET_COLS, Math.floor(idx / ITEM_SHEET_COLS)] as const])
);

/** Alle Keys im kompakten 9×8-Waren-&-Weg-Sprite-Sheet (`assets/ui/items_sheet.webp`). */
export function itemSheetKeys(): readonly string[] {
  return ITEM_SHEET_ORDER;
}

/** Liefert für jedes der 75 Items & 6 Wegplatten das echte handgemalte 3D-Icon (Sheet oder `felder`-Atlas). */
export function itemIconHtml(itemId: string, size = 28): string {
  const pos = ITEM_SHEET_POS[itemId];
  if (pos) {
    const px = ((pos[0] / (ITEM_SHEET_COLS - 1)) * 100).toFixed(4);
    const py = ((pos[1] / (ITEM_SHEET_ROWS - 1)) * 100).toFixed(4);
    return `<span class="wh-item-ico" data-item-ico="${itemId}" style="width:${size}px;height:${size}px;background-position:${px}% ${py}%" aria-hidden="true"></span>`;
  }
  if (CONTENT.items[itemId]?.category === 'crop') {
    const url = cropThumbnailUrl(itemId);
    if (url) {
      return `<img class="wh-item-img" data-item-ico="${itemId}" src="${url}" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
    }
  }
  return `<span class="wh-item-ico wh-item-empty" data-item-ico="${itemId}" style="width:${size}px;height:${size}px" aria-hidden="true"></span>`;
}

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

/** Handgemaltes Hofladen-Gebäude-Thumbnail mit Vektor-Fallback. */
export function standIconSvg(size = 24): string {
  const thumb = spriteThumbnailUrl('farmStand');
  if (thumb) {
    return `<img class="wh-ui-img" src="${thumb}" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
  }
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

/** Handgemalte 3D-Alpen-Bergbahn-Gondel (assets/ui/icon_tab_gondola.png). */
export function gondolaIconSvg(size = 24): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_tab_gondola.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemaltes 3D-Schlittenglöckchen mit Schleife fürs Hof-Besucher-Angebot (assets/ui/icon_bell.png). */
export function visitorIconSvg(size = 36): string {
  return bellImgHtml(size);
}

/** Handgemaltes 3D-Eisloch mit Weihnachtskarpfen für den Sternsee (assets/ui/icon_tab_fishing.png). */
export function fishingIconSvg(size = 24): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_tab_fishing.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemalte 3D-Erzlore für den Schneestollen (assets/ui/icon_tab_mine.png). */
export function mineIconSvg(size = 24): string {
  return `<img class="wh-ui-img" src="./assets/ui/icon_tab_mine.png" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
}

/** Handgemalte Weihnachtsmarkt-Bude aus dem Atlas mit Vektor-Fallback (Stufe 20). */
export function festivalIconSvg(size = 24): string {
  const thumb = spriteThumbnailUrl('market_stall');
  if (thumb) {
    return `<img class="wh-ui-img" src="${thumb}" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false" />`;
  }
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

/** Handgemalte 2:1-Wegplatten-Vorschau aus `items_sheet.webp` mit SVG-Fallback für unbekannte Keys. */
export function pathTileIconSvg(decoType: string, size = 48): string {
  if (ITEM_SHEET_POS[decoType]) {
    return itemIconHtml(decoType, size);
  }
  const pal = PATH_PALETTES[decoType] ?? { top: '#c9884f', edge: '#7d481e', speck: '#f2c799' };
  return `<svg width="${size}" height="${size}" viewBox="0 0 44 44" aria-hidden="true">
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
