// ============================================================================
// Gestochen scharfe, einheitliche Inline-SVG-Icons für das moderne UI (Baustein 3D-4)
// ============================================================================

function svgWrap(inner: string, size = 24, viewBox = '0 0 24 24'): string {
  return `<svg width="${size}" height="${size}" viewBox="${viewBox}" fill="none" aria-hidden="true">${inner}</svg>`;
}

export const iconStar = (size = 22): string =>
  svgWrap(
    `<path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.4 6.1 20.5l1.2-6.6L2.5 9.3l6.6-.9L12 2.4z" fill="#ffda44" stroke="#8a5208" stroke-width="1.8" stroke-linejoin="round"/>`,
    size
  );

export const iconCoin = (size = 20): string =>
  svgWrap(
    `<circle cx="12" cy="12" r="9.5" fill="#ffd23f" stroke="#995b04" stroke-width="1.8"/>
     <circle cx="12" cy="12" r="6.2" fill="#ffe77a" stroke="#c9840c" stroke-width="1.2"/>
     <path d="M12 8v8" stroke="#995b04" stroke-width="2" stroke-linecap="round"/>`,
    size
  );

export const iconSilo = (size = 20): string =>
  svgWrap(
    `<path d="M7 10v10h10V10c0-3.2-2.2-6-5-6s-5 2.8-5 6z" fill="#e84b3c" stroke="#631b14" stroke-width="1.7"/>
     <path d="M7 10h10v2.5H7z" fill="#f7f1e3"/>
     <path d="M12 4c-2.2 0-4 1.9-4.6 4.4h9.2C16 5.9 14.2 4 12 4z" fill="#b9c6d4" stroke="#515c68" stroke-width="1.4"/>`,
    size
  );

export const iconBarn = (size = 20): string =>
  svgWrap(
    `<path d="M3.5 11.5L12 4.5l8.5 7v8.5h-17v-8.5z" fill="#d94436" stroke="#631b14" stroke-width="1.7" stroke-linejoin="round"/>
     <path d="M8.5 13h7v7h-7v-7z" fill="#8f4f24" stroke="#4d280f" stroke-width="1.4"/>
     <path d="M9 13.5l6 6M15 13.5l-6 6" stroke="#f5deb3" stroke-width="1.4"/>`,
    size
  );

export const iconWheat = (size = 22): string =>
  svgWrap(
    `<path d="M12 20V5" stroke="#855a14" stroke-width="2" stroke-linecap="round"/>
     <ellipse cx="9.2" cy="8.5" rx="2.3" ry="3.2" transform="rotate(-25 9.2 8.5)" fill="#f7c948" stroke="#9a680c" stroke-width="1.3"/>
     <ellipse cx="14.8" cy="8.5" rx="2.3" ry="3.2" transform="rotate(25 14.8 8.5)" fill="#f7c948" stroke="#9a680c" stroke-width="1.3"/>
     <ellipse cx="9.2" cy="13.5" rx="2.3" ry="3.2" transform="rotate(-25 9.2 13.5)" fill="#f7c948" stroke="#9a680c" stroke-width="1.3"/>
     <ellipse cx="14.8" cy="13.5" rx="2.3" ry="3.2" transform="rotate(25 14.8 13.5)" fill="#f7c948" stroke="#9a680c" stroke-width="1.3"/>
     <ellipse cx="12" cy="4.8" rx="2.1" ry="2.8" fill="#ffe175" stroke="#9a680c" stroke-width="1.3"/>`,
    size
  );

export const iconEgg = (size = 22): string =>
  svgWrap(
    `<path d="M12 3.5c3.5 0 6.2 5.4 6.2 9.8a6.2 6.2 0 1 1-12.4 0c0-4.4 2.7-9.8 6.2-9.8z" fill="#fff6df" stroke="#8a5a18" stroke-width="1.8"/>
     <ellipse cx="10" cy="10.2" rx="1.4" ry="2.6" transform="rotate(-18 10 10.2)" fill="#ffffff"/>`,
    size
  );

export const iconCookie = (size = 22): string =>
  svgWrap(
    `<circle cx="12" cy="12" r="8.5" fill="#d99242" stroke="#6b3b12" stroke-width="1.8"/>
     <circle cx="9.2" cy="9.6" r="1.4" fill="#5e2e0b"/>
     <circle cx="14.6" cy="10.4" r="1.3" fill="#5e2e0b"/>
     <circle cx="11.8" cy="14.8" r="1.5" fill="#5e2e0b"/>
     <circle cx="15" cy="14.5" r="1.1" fill="#fff0c8"/>`,
    size
  );

export const iconSickle = (size = 22): string =>
  svgWrap(
    `<path d="M6.5 18.5l4.2-4.2" stroke="#8c5222" stroke-width="3" stroke-linecap="round"/>
     <path d="M9.8 14.2C7.2 10.4 9 5.5 16.8 4.4c-3.1 3-3.1 6.7-5 9.2" fill="#d9e4ee" stroke="#485666" stroke-width="1.7" stroke-linejoin="round"/>`,
    size
  );

export const iconChicken = (size = 22): string =>
  svgWrap(
    `<circle cx="12" cy="13.5" r="5.8" fill="#fff7e6" stroke="#7d5324" stroke-width="1.6"/>
     <circle cx="14.5" cy="8.5" r="3.2" fill="#fff7e6" stroke="#7d5324" stroke-width="1.5"/>
     <path d="M13.5 5.3c0-1.2 1.8-1.4 2.3-.2" stroke="#d9342b" stroke-width="2.2" stroke-linecap="round"/>
     <path d="M17.5 8.5l2.5.8-2.5 1z" fill="#f59f1f" stroke="#8f5106" stroke-width="1"/>
     <circle cx="15.4" cy="8" r="0.8" fill="#1e2229"/>`,
    size
  );

export const iconBuild = (size = 24): string =>
  svgWrap(
    `<path d="M5.5 18.5l7.5-7.5M14.5 9.5l3.5-3.5-2.5-2.5-3.5 3.5" stroke="#fff7e8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M12.5 6.5l5 5" stroke="#ffd86b" stroke-width="3" stroke-linecap="round"/>`,
    size
  );

export const iconMove = (size = 18): string =>
  svgWrap(
    `<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    size
  );

export const iconSound = (on: boolean, size = 20): string =>
  svgWrap(
    on
      ? `<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4V9.5z" fill="#5e4328" stroke="#5e4328" stroke-width="1.4" stroke-linejoin="round"/>
         <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="#5e4328" stroke-width="2" stroke-linecap="round"/>`
      : `<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4V9.5z" fill="#8b7a68" stroke="#8b7a68" stroke-width="1.4" stroke-linejoin="round"/>
         <path d="M16 9l5 6M21 9l-5 6" stroke="#c93b32" stroke-width="2.2" stroke-linecap="round"/>`,
    size
  );

export const iconItem = (itemId: string, size = 22): string => {
  switch (itemId) {
    case 'wheat':
      return iconWheat(size);
    case 'egg':
      return iconEgg(size);
    case 'butterplaetzchen':
    case 'bread':
    case 'zimtschnecke':
      return iconCookie(size);
    default:
      return iconWheat(size);
  }
};
