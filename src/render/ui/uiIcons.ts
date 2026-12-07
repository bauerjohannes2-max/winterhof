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

/** Gekreuzter Hammer & Pinsel/Schraubenschlüssel in warmem Holz/Gold fürs Bauen-Medaillon. */
export function buildMedallionIconSvg(): string {
  return `<svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
    <defs>
      <linearGradient id="whWood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e39d52"/>
        <stop offset="100%" stop-color="#8b4618"/>
      </linearGradient>
      <linearGradient id="whSteel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="55%" stop-color="#d2e1ef"/>
        <stop offset="100%" stop-color="#8fa8c2"/>
      </linearGradient>
    </defs>
    <!-- Holzstiel -->
    <g transform="rotate(-42 20 20)">
      <rect x="17" y="13" width="6.5" height="22" rx="3" fill="url(#whWood)" stroke="#3a1906" stroke-width="2.2"/>
      <rect x="18.6" y="15" width="1.6" height="17" rx="0.8" fill="#ffd9a0" opacity="0.55"/>
      <!-- Hammerkopf -->
      <path d="M9 8.5 Q20 5.5 31 8.5 L30 15.5 Q20 14 10 15.5 Z" fill="url(#whSteel)" stroke="#3a1906" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M12 9.8 Q20 8 28 9.8" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Goldbeschlag -->
      <rect x="16.2" y="13.5" width="8" height="3.2" rx="1.4" fill="#ffd754" stroke="#3a1906" stroke-width="1.6"/>
    </g>
    <!-- Kleines goldenes Funkeln -->
    <path d="M31 6 L32.2 9.2 L35.4 10.4 L32.2 11.6 L31 14.8 L29.8 11.6 L26.6 10.4 L29.8 9.2 Z" fill="#fff3a1" stroke="#6f3605" stroke-width="1.2"/>
  </svg>`;
}

/** Geprägte Goldmünze mit warmem Rand und Glanzreflex. */
export function coinIconSvg(size = 16): string {
  return `<svg class="wh-coin" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8.2" fill="#f7b31a" stroke="#3a1906" stroke-width="2"/>
    <circle cx="10" cy="10" r="5.6" fill="#ffe46b" stroke="#b86b04" stroke-width="1.1"/>
    <path d="M10 6.2 L11 8.7 L13.6 8.9 L11.6 10.6 L12.2 13.1 L10 11.7 L7.8 13.1 L8.4 10.6 L6.4 8.9 L9 8.7 Z" fill="#fff7c7" stroke="#9e5902" stroke-width="0.7"/>
    <ellipse cx="7.4" cy="6.2" rx="2.2" ry="1.1" transform="rotate(-25 7.4 6.2)" fill="#ffffff" opacity="0.75"/>
  </svg>`;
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

/** Kräftiger goldener Erfahrungs-Stern mit Stufenzahl (Hay-Day-HUD). */
export function starLevelIconSvg(level: number, size = 34): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M18 2.4 L22.6 11.7 L32.9 13.2 L25.4 20.5 L27.2 30.8 L18 25.9 L8.8 30.8 L10.6 20.5 L3.1 13.2 L13.4 11.7 Z"
      fill="#ffd54a" stroke="#3a1906" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 5.4 L21.4 12.2 L29 13.3 L23.5 18.6 L24.8 26.2 L18 22.6 L11.2 26.2 L12.5 18.6 L7 13.3 L14.6 12.2 Z"
      fill="#ffe87c" opacity="0.72"/>
    <text x="18" y="21.5" text-anchor="middle" font-family="ui-rounded, system-ui, sans-serif" font-size="13" font-weight="900" fill="#3a1906">${level}</text>
  </svg>`;
}

/** Rot-goldener Ernte-Silo (HUD + Lager-Menü). */
export function siloIconSvg(size = 20): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 10 C6 5.5, 18 5.5, 18 10 Z" fill="#d94238" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="6" y="10" width="12" height="11" rx="1.5" fill="#f3dfc0" stroke="#3a1906" stroke-width="1.8"/>
    <path d="M6 14.5 H18 M6 18 H18" stroke="#8e4d1e" stroke-width="1.4"/>
    <rect x="10" y="11" width="4" height="3" rx="0.8" fill="#8e4d1e"/>
  </svg>`;
}

/** Rote Alpen-Scheune mit weißem Giebel (HUD + Lager-Menü). */
export function barnIconSvg(size = 20): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3.5 11.5 L12 4.5 L20.5 11.5 L19 11.5 V20.5 H5 V11.5 Z" fill="#cf352e" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M3 11.5 L12 4 L21 11.5" fill="none" stroke="#fff4dc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="8.5" y="13" width="7" height="7.5" rx="0.8" fill="#a85e28" stroke="#3a1906" stroke-width="1.4"/>
    <path d="M8.5 13 L15.5 20.5 M15.5 13 L8.5 20.5" stroke="#fff4dc" stroke-width="1.1"/>
  </svg>`;
}

/** Hölzernes Klemmbrett / Wunschzettel für Aufträge & Ziele. */
export function ordersIconSvg(size = 26): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="5" y="4.5" width="18" height="20" rx="3" fill="#a8622b" stroke="#3a1906" stroke-width="2"/>
    <rect x="7.5" y="7" width="13" height="15" rx="1.5" fill="#fff6df" stroke="#5c2f10" stroke-width="1.2"/>
    <rect x="10" y="2.8" width="8" height="3.8" rx="1.4" fill="#ffd754" stroke="#3a1906" stroke-width="1.6"/>
    <path d="M10 11.5 H18 M10 15 H18 M10 18.5 H15" stroke="#6f4320" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}

/** Messing-Zahnrad für Hof-Einstellungen. */
export function settingsIconSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M14 4 L16 6.8 L19.4 6 L20 9.4 L23 11 L21.4 14 L23 17 L20 18.6 L19.4 22 L16 21.2 L14 24 L12 21.2 L8.6 22 L8 18.6 L5 17 L6.6 14 L5 11 L8 9.4 L8.6 6 L12 6.8 Z"
      fill="#f3b233" stroke="#3a1906" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="4" fill="#fff6df" stroke="#3a1906" stroke-width="1.8"/>
  </svg>`;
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

/** Freundlicher Dorfbewohner-Gruss fuer das Hof-Besucher-Angebot. */
export function visitorIconSvg(size = 22): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="8.5" r="4.2" fill="#ffd9b3" stroke="#3a1906" stroke-width="1.8"/>
    <path d="M7.8 7.6 C8.5 3.8, 15.5 3.8, 16.2 7.6 Z" fill="#cf352e" stroke="#3a1906" stroke-width="1.6"/>
    <circle cx="15.5" cy="4.8" r="1.5" fill="#ffffff" stroke="#3a1906" stroke-width="1.2"/>
    <path d="M5.5 20.5 C5.8 15, 18.2 15, 18.5 20.5 Z" fill="#3a9d23" stroke="#3a1906" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.8 13.8 H15.2" stroke="#df3530" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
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
