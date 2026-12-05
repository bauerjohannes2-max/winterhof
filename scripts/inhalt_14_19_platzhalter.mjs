// ============================================================================
// Platzhalter-Sprites für Inhalte Stufe 14–19 (Baustein 20 & 21)
// (Entscheidungen 39, 64; 100 % GRÜN in scripts/pruefe_assets.py)
// WICHTIG: Erzeugt NUR die neuen Stufe-14–19-Sprites nach art_src/spiel{m}/objekte{tps}/
// und berührt keine vorhandenen AAA-Sprites!
// ============================================================================
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'art_src', 'spiel{m}', 'objekte{tps}');
const CONTENT = JSON.parse(readFileSync(join(ROOT, 'src', 'content', 'winterhof.json'), 'utf8'));

const TILE_PX = CONTENT.art.tilePx; // 128
const PX_PER_WORLD = 1.66;          // > 1.60 minSourcePxPerWorldPx, kompakter Atlas
const even = (n) => Math.ceil(n / 2) * 2;
const round1 = (n) => n.toFixed(1);

function makeCanvas(sizeKey, widthFactor = 1.02, cyFrac = null) {
  const sz = CONTENT.sizes[sizeKey];
  if (!sz) throw new Error(`sizes.${sizeKey} fehlt`);
  const w = sz.w ?? 1;
  const h = sz.h ?? 1;
  const ht = sz.heightTiles;
  const H = even(ht * TILE_PX * PX_PER_WORLD);
  const pxTile = H / ht;
  const diamondW = ((w + h) / 2) * pxTile;
  const W = even(diamondW * widthFactor);
  const cx = W / 2;
  const footY = H * 0.986;
  const halfDiamondH = ((w + h) / 8) * pxTile;
  const cy = cyFrac !== null ? H * cyFrac : footY - halfDiamondH;
  const anchorY = +(cy / H).toFixed(3);

  const iso = (du, dv, dz = 0) => [
    cx + (du - dv) * 0.5 * pxTile,
    cy + (du + dv) * 0.25 * pxTile - dz * pxTile
  ];
  const poly = (pts, attrs = '') =>
    `<polygon points="${pts.map(([x, y]) => `${round1(x)},${round1(y)}`).join(' ')}" ${attrs}/>`;
  const pathPts = (pts, close = true) =>
    pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${round1(x)} ${round1(y)}`).join(' ') + (close ? ' Z' : '');

  const box = (u0, v0, u1, v1, z0, z1, colTop, colLeft, colRight, stroke = 'none', sw = 1.4) => {
    const t0 = iso(u0, v0, z1), t1 = iso(u1, v0, z1), t2 = iso(u1, v1, z1), t3 = iso(u0, v1, z1);
    const b1 = iso(u1, v0, z0), b2 = iso(u1, v1, z0), b3 = iso(u0, v1, z0);
    const st = stroke === 'none' ? '' : `stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"`;
    return [
      poly([t3, t2, b2, b3], `fill="${colLeft}" ${st}`),
      poly([t2, t1, b1, b2], `fill="${colRight}" ${st}`),
      poly([t0, t1, t2, t3], `fill="${colTop}" ${st}`)
    ].join('');
  };

  const gableRoof = (u0, v0, u1, v1, z0, z1, axis, roofLight, roofDark, gableCol, snowCap = true) => {
    if (axis === 'u') {
      const vm = (v0 + v1) / 2;
      const r0 = iso(u0, vm, z1), r1 = iso(u1, vm, z1);
      const e00 = iso(u0, v0, z0), e10 = iso(u1, v0, z0), e11 = iso(u1, v1, z0), e01 = iso(u0, v1, z0);
      const out = [
        poly([e10, r1, e11], `fill="${gableCol}" stroke="#59351c" stroke-width="1.4" stroke-linejoin="round"`),
        poly([r0, e00, e10, r1], `fill="${roofDark}"`),
        poly([e01, r0, r1, e11], `fill="${roofLight}"`)
      ];
      if (snowCap) {
        const s0 = iso(u0 - 0.04, vm, z1 + 0.04), s1 = iso(u1 + 0.04, vm, z1 + 0.04);
        const f0 = iso(u0 - 0.04, v1 + 0.05, z0 - 0.02), f1 = iso(u1 + 0.04, v1 + 0.05, z0 - 0.02);
        const b0 = iso(u0 - 0.04, v0 - 0.03, z0 + 0.02), b1 = iso(u1 + 0.04, v0 - 0.03, z0 + 0.02);
        out.push(poly([s0, b0, b1, s1], 'fill="#d8e7f4"'));
        out.push(poly([s0, s1, f1, f0], 'fill="#f4f9ff"'));
        out.push(`<path d="${pathPts([f0, f1], false)}" fill="none" stroke="#ffffff" stroke-width="${round1(pxTile * 0.052)}" stroke-linecap="round"/>`);
      }
      return out.join('');
    }
    const um = (u0 + u1) / 2;
    const r0 = iso(um, v0, z1), r1 = iso(um, v1, z1);
    const e00 = iso(u0, v0, z0), e10 = iso(u1, v0, z0), e11 = iso(u1, v1, z0), e01 = iso(u0, v1, z0);
    const out = [
      poly([e01, r1, e11], `fill="${gableCol}" stroke="#59351c" stroke-width="1.4" stroke-linejoin="round"`),
      poly([r0, e10, e11, r1], `fill="${roofDark}"`),
      poly([e00, r0, r1, e01], `fill="${roofLight}"`)
    ];
    if (snowCap) {
      const s0 = iso(um, v0 - 0.04, z1 + 0.04), s1 = iso(um, v1 + 0.04, z1 + 0.04);
      const l0 = iso(u0 - 0.04, v0 - 0.04, z0 - 0.01), l1 = iso(u0 - 0.04, v1 + 0.04, z0 - 0.01);
      const rr0 = iso(u1 + 0.04, v0 - 0.04, z0 + 0.02), rr1 = iso(u1 + 0.04, v1 + 0.04, z0 + 0.02);
      out.push(poly([s0, rr0, rr1, s1], 'fill="#d5e5f4"'));
      out.push(poly([l0, s0, s1, l1], 'fill="#f6fbff"'));
      out.push(`<path d="${pathPts([l0, l1], false)}" fill="none" stroke="#ffffff" stroke-width="${round1(pxTile * 0.048)}" stroke-linecap="round"/>`);
    }
    return out.join('');
  };

  const fencePost = (u, v, height = 0.30, col = '#734523', cap = true) => {
    const [bx, by] = iso(u, v, 0);
    const [tx, ty] = iso(u, v, height);
    const pw = Math.max(4, pxTile * 0.07);
    return [
      `<rect x="${round1(tx - pw / 2)}" y="${round1(ty)}" width="${round1(pw)}" height="${round1(by - ty)}" rx="${round1(pw * 0.35)}" fill="${col}" stroke="#4a2812" stroke-width="1"/>`,
      cap ? `<ellipse cx="${round1(tx)}" cy="${round1(ty)}" rx="${round1(pw * 0.62)}" ry="${round1(pw * 0.34)}" fill="#f3f8fe"/>` : ''
    ].join('');
  };

  const rail = (u0, v0, u1, v1, z, col = '#8c552b', w = 0.048) => {
    const [x0, y0] = iso(u0, v0, z), [x1, y1] = iso(u1, v1, z);
    return `<line x1="${round1(x0)}" y1="${round1(y0)}" x2="${round1(x1)}" y2="${round1(y1)}" stroke="${col}" stroke-width="${round1(pxTile * w)}" stroke-linecap="round"/>`;
  };

  const winGlow = (u, v, z, side = 'left', rw = 0.22, rh = 0.22) => {
    const du = side === 'right' ? 0 : rw;
    const dv = side === 'left' ? 0 : rw;
    const p0 = iso(u - du * 0.5, v - dv * 0.5, z + rh * 0.5);
    const p1 = iso(u + du * 0.5, v + dv * 0.5, z + rh * 0.5);
    const p2 = iso(u + du * 0.5, v + dv * 0.5, z - rh * 0.5);
    const p3 = iso(u - du * 0.5, v - dv * 0.5, z - rh * 0.5);
    return poly([p0, p1, p2, p3], 'fill="#ffe073" stroke="#5b3419" stroke-width="2" stroke-linejoin="round"');
  };

  const door = (u, v, z0, z1, rw = 0.24, side = 'left') => {
    const du = side === 'right' ? 0 : rw;
    const dv = side === 'left' ? 0 : rw;
    const p0 = iso(u - du * 0.5, v - dv * 0.5, z1);
    const p1 = iso(u + du * 0.5, v + dv * 0.5, z1);
    const p2 = iso(u + du * 0.5, v + dv * 0.5, z0);
    const p3 = iso(u - du * 0.5, v - dv * 0.5, z0);
    return poly([p0, p1, p2, p3], 'fill="#78421d" stroke="#4a260d" stroke-width="2" stroke-linejoin="round"');
  };

  const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
    ${body}
  </svg>`;

  return { W, H, w, h, ht, pxTile, cx, cy, anchorY, iso, poly, pathPts, box, gableRoof, fencePost, rail, winGlow, door, wrap };
}

function drawStoneBase(c, u0, v0, u1, v1) {
  return c.box(u0, v0, u1, v1, 0, 0.08, '#cbd5e1', '#94a3b8', '#64748b', '#475569', 1.2);
}

function drawPenBase(c, padCol, padEdge, barnFn) {
  const hw = c.w / 2, hh = c.h / 2;
  const parts = [];
  const m = 0.03;
  const [pTopX, pTopY] = c.iso(-hw + m, -hh + m, 0);
  const [pRightX, pRightY] = c.iso(hw - m, -hh + m, 0);
  const [pBotX, pBotY] = c.iso(hw - m, hh - m, 0);
  const [pLeftX, pLeftY] = c.iso(-hw + m, hh - m, 0);
  const padPath = `M ${round1(pTopX)} ${round1(pTopY)} L ${round1(pRightX)} ${round1(pRightY)} L ${round1(pBotX)} ${round1(pBotY)} L ${round1(pLeftX)} ${round1(pLeftY)} Z`;
  parts.push(`<path d="${padPath}" fill="${padEdge}" opacity="0.34" filter="url(#soft)"/>`);
  parts.push(`<path d="${padPath}" fill="${padCol}" stroke="${padEdge}" stroke-width="${round1(c.pxTile * 0.04)}" stroke-linejoin="round" opacity="0.92"/>`);
  const step = 0.75;
  for (let u = -hw + m; u <= hw - m + 0.01; u += step) parts.push(c.fencePost(u, -hh + m));
  for (let v = -hh + m; v <= hh - m + 0.01; v += step) parts.push(c.fencePost(-hw + m, v));
  parts.push(c.rail(-hw + m, -hh + m, hw - m, -hh + m, 0.24, '#8c5830'));
  parts.push(c.rail(-hw + m, -hh + m, hw - m, -hh + m, 0.12, '#734522'));
  parts.push(c.rail(-hw + m, -hh + m, -hw + m, hh - m, 0.24, '#a1693c'));
  parts.push(c.rail(-hw + m, -hh + m, -hw + m, hh - m, 0.12, '#83512a'));
  parts.push(barnFn());
  for (let u = -hw + m; u <= hw - m + 0.01; u += step) parts.push(c.fencePost(u, hh - m));
  for (let v = -hh + m; v <= hh - m + 0.01; v += step) parts.push(c.fencePost(hw - m, v));
  parts.push(c.rail(-hw + m, hh - m, hw - m, hh - m, 0.24, '#a86f40'));
  parts.push(c.rail(-hw + m, hh - m, hw - m, hh - m, 0.12, '#85532c'));
  parts.push(c.rail(hw - m, -hh + m, hw - m, hh - m, 0.24, '#804e28'));
  parts.push(c.rail(hw - m, -hh + m, hw - m, hh - m, 0.12, '#633a1c'));
  return parts.join('');
}

function wrapBadge(innerSvg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <defs>
      <filter id="bshad" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>
      <radialGradient id="bgrad" cx="40%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#fef3df"/>
      </radialGradient>
    </defs>
    <ellipse cx="48" cy="84" rx="18" ry="6" fill="#1e293b" opacity="0.32" filter="url(#bshad)"/>
    <path d="M39 73 L48 87 L57 73 Z" fill="#b45309"/>
    <circle cx="48" cy="44" r="36" fill="url(#bgrad)" stroke="#b45309" stroke-width="5"/>
    <circle cx="48" cy="44" r="31.5" fill="none" stroke="#f59e0b" stroke-width="2" opacity="0.75"/>
    ${innerSvg}
  </svg>`;
}

const SPRITE_BUILDERS = {
  // ---------------- Baustein 20: Stufe 14–16 ----------------
  candle_workshop: () => {
    const c = makeCanvas('candle_workshop', 1.02);
    const [fx, fy] = c.iso(-0.08, 0.72, 1.32);
    const [cx, cy] = c.iso(-0.08, 0.72, 1.04);
    const body = [
      drawStoneBase(c, -0.95, -0.95, 0.95, 0.95),
      c.box(-0.78, -0.74, 0.78, 0.60, 0.08, 0.74, '#d99a5b', '#e7b178', '#b7793e', '#59351c', 1.4),
      c.winGlow(-0.36, 0.60, 0.42, 'left', 0.22, 0.22),
      c.winGlow(0.36, 0.60, 0.42, 'left', 0.22, 0.22),
      c.door(0, 0.60, 0.08, 0.46, 0.24, 'left'),
      // Großer goldener Wachs-Bottich vor dem Haus
      c.box(-0.78, 0.62, -0.44, 0.88, 0.08, 0.34, '#fbbf24', '#d97706', '#b45309', '#59351c', 1.2),
      c.box(0.46, 0.62, 0.78, 0.88, 0.08, 0.30, '#ef4444', '#b91c1c', '#991b1b', '#59351c', 1.2),
      c.gableRoof(-0.90, -0.82, 0.90, 0.74, 0.74, 1.28, 'u', '#b8322b', '#87211c', '#e6b873', true),
      // Schornstein hinten rechts
      c.box(0.30, -0.58, 0.56, -0.32, 1.02, 1.42, '#94a3b8', '#cbd5e1', '#64748b', '#475569', 1.2),
      // Star-Merkmal: Riesige brennende Wachskerze auf dem Giebel
      `<rect x="${round1(cx - c.pxTile * 0.08)}" y="${round1(fy + 8)}" width="${round1(c.pxTile * 0.16)}" height="${round1(cy - fy)}" rx="5" fill="#fff3c4" stroke="#b45309" stroke-width="2"/>`,
      `<ellipse cx="${round1(fx)}" cy="${round1(fy + 3)}" rx="${round1(c.pxTile * 0.06)}" ry="${round1(c.pxTile * 0.10)}" fill="#f97316"/>`,
      `<ellipse cx="${round1(fx)}" cy="${round1(fy + 5)}" rx="${round1(c.pxTile * 0.032)}" ry="${round1(c.pxTile * 0.06)}" fill="#fef08a"/>`
    ].join('');
    return { file: 'candle_workshop.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  chocolate_factory: () => {
    const c = makeCanvas('chocolate_factory', 1.02);
    const [ox, oy] = c.iso(0.05, 0.76, 1.06);
    const body = [
      drawStoneBase(c, -0.95, -0.95, 0.95, 0.95),
      c.box(-0.78, -0.74, 0.78, 0.60, 0.08, 0.76, '#6f3e21', '#8c522e', '#593017', '#3a1d0b', 1.5),
      // Karamell-/Zuckerguss-Borte
      c.box(-0.80, -0.76, 0.80, 0.62, 0.68, 0.76, '#f6e4bc', '#ead099', '#d2b06f', '#6f3e21', 1.0),
      c.winGlow(-0.38, 0.60, 0.42, 'left', 0.22, 0.22),
      c.winGlow(0.38, 0.60, 0.42, 'left', 0.22, 0.22),
      c.door(0, 0.60, 0.08, 0.46, 0.24, 'left'),
      c.gableRoof(-0.90, -0.82, 0.90, 0.74, 0.76, 1.34, 'v', '#5b2c15', '#3d1c0b', '#c7884b', true),
      c.box(0.30, -0.56, 0.58, -0.28, 1.04, 1.48, '#78350f', '#92400e', '#5c2609', '#3a1805', 1.2),
      // Star-Merkmal: Schoko-Tafel + Orange am Vordach
      c.box(-0.34, 0.64, 0.34, 0.78, 0.84, 1.18, '#5c2d14', '#7c3f1d', '#47210d', '#2b1206', 1.5),
      `<circle cx="${round1(ox + 16)}" cy="${round1(oy)}" r="${round1(c.pxTile * 0.12)}" fill="#f97316" stroke="#9a3412" stroke-width="2"/>`
    ].join('');
    return { file: 'chocolate_factory.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  pen_bee: () => {
    const c = makeCanvas('bee_pen', 1.02);
    const body = drawPenBase(c, '#d9c87c', '#9e8b42', () => [
      // Zwei Bienenkörbe hinten in der Stall-Ecke [-1.35..-0.15] × [-1.35..-0.25]
      c.box(-1.24, -1.24, -0.68, -0.68, 0.055, 0.56, '#fbbf24', '#f59e0b', '#d97706', '#78350f', 1.2),
      c.gableRoof(-1.32, -1.32, -0.60, -0.60, 0.56, 0.84, 'u', '#7c4521', '#592e13', '#f6e4bc', true),
      c.box(-0.56, -1.24, -0.06, -0.74, 0.055, 0.46, '#fcd34d', '#f59e0b', '#b45309', '#78350f', 1.2),
      c.gableRoof(-0.62, -1.30, 0.00, -0.68, 0.46, 0.70, 'u', '#7c4521', '#592e13', '#f6e4bc', true)
    ].join(''));
    return { file: 'pen_bee.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  animal_bee: () => {
    const W = 128, H = 128;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <ellipse cx="52" cy="36" rx="22" ry="15" transform="rotate(-24 52 36)" fill="#e0f2fe" stroke="#64748b" stroke-width="2.5" opacity="0.9"/>
      <ellipse cx="72" cy="34" rx="20" ry="13" transform="rotate(14 72 34)" fill="#f0f9ff" stroke="#64748b" stroke-width="2.5" opacity="0.9"/>
      <ellipse cx="64" cy="78" rx="38" ry="28" fill="#fbbf24" stroke="#451a03" stroke-width="3.5"/>
      <path d="M48 52 C42 78, 42 78, 48 104" stroke="#451a03" stroke-width="9" fill="none"/>
      <path d="M68 50 C62 78, 62 78, 68 106" stroke="#451a03" stroke-width="9" fill="none"/>
      <circle cx="92" cy="70" r="16" fill="#fef08a" stroke="#451a03" stroke-width="3"/>
      <circle cx="98" cy="67" r="4" fill="#1e1b18"/>
      <path d="M26 78 L12 82 L26 86 Z" fill="#451a03"/>
      <path d="M46 105 L44 124 M64 106 L64 125 M80 102 L82 122" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
    </svg>`;
    return { file: 'animal_bee.png', svg, anchorY: 0.88 };
  },

  deco_giant_candle: () => {
    const c = makeCanvas('giant_candle', 0.82, 0.88);
    const [tx, ty] = c.iso(0, 0, 1.18);
    const [bx, by] = c.iso(0, 0, 0.14);
    const w = c.pxTile * 0.28;
    const body = [
      c.box(-0.34, -0.34, 0.34, 0.34, 0, 0.14, '#e2e8f0', '#94a3b8', '#64748b', '#334155', 1.4),
      `<rect x="${round1(tx - w / 2)}" y="${round1(ty)}" width="${round1(w)}" height="${round1(by - ty)}" rx="8" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5"/>`,
      `<ellipse cx="${round1(tx)}" cy="${round1(ty)}" rx="${round1(w * 0.5)}" ry="${round1(w * 0.22)}" fill="#fca5a5"/>`,
      `<path d="M${round1(tx - w * 0.48)} ${round1(ty + 4)} Q${round1(tx - w * 0.2)} ${round1(ty + 18)} ${round1(tx)} ${round1(ty + 10)} Q${round1(tx + w * 0.25)} ${round1(ty + 22)} ${round1(tx + w * 0.48)} ${round1(ty + 4)} Z" fill="#fef3c7"/>`,
      `<ellipse cx="${round1(tx)}" cy="${round1(ty - c.pxTile * 0.16)}" rx="${round1(c.pxTile * 0.08)}" ry="${round1(c.pxTile * 0.16)}" fill="#f97316"/>`,
      `<ellipse cx="${round1(tx)}" cy="${round1(ty - c.pxTile * 0.12)}" rx="${round1(c.pxTile * 0.04)}" ry="${round1(c.pxTile * 0.09)}" fill="#fef08a"/>`
    ].join('');
    return { file: 'deco_giant_candle.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  deco_nativity_scene: () => {
    const c = makeCanvas('nativity_scene', 1.02, 0.72);
    const [lx, ly] = c.iso(0, 0.12, 0.86);
    const body = [
      c.box(-0.88, -0.40, 0.88, 0.40, 0, 0.10, '#a67b52', '#78502e', '#59391e', '#3a220f', 1.2),
      c.fencePost(-0.80, 0.34, 0.64, '#734523', false),
      c.fencePost(0.80, 0.34, 0.64, '#593317', false),
      c.fencePost(-0.80, -0.34, 0.64, '#734523', false),
      c.fencePost(0.80, -0.34, 0.64, '#593317', false),
      c.box(-0.22, -0.14, 0.22, 0.16, 0.10, 0.32, '#fde68a', '#f59e0b', '#d97706'),
      c.gableRoof(-0.92, -0.44, 0.92, 0.44, 0.64, 1.02, 'u', '#8b5a2b', '#693f19', '#c89b6e', true),
      `<polygon points="${round1(lx)},${round1(ly - 16)} ${round1(lx + 11)},${round1(ly + 2)} ${round1(lx - 11)},${round1(ly + 2)}" fill="#fde047" stroke="#b45309" stroke-width="1.5"/>`
    ].join('');
    return { file: 'deco_nativity_scene.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  // ---------------- Baustein 21: Stufe 17–19 ----------------
  gingerbread_house: () => {
    const c = makeCanvas('gingerbread_house', 1.02);
    const [hx, hy] = c.iso(0, 0.72, 0.94);
    const body = [
      drawStoneBase(c, -0.95, -0.95, 0.95, 0.95),
      c.box(-0.78, -0.74, 0.78, 0.60, 0.08, 0.76, '#a66232', '#bf753f', '#874c22', '#592e13', 1.4),
      // Zuckerguss-Ecken
      c.box(-0.80, 0.56, -0.68, 0.62, 0.08, 0.76, '#fffdf5', '#f1f5f9', '#e2e8f0'),
      c.box(0.68, 0.56, 0.80, 0.62, 0.08, 0.76, '#fffdf5', '#f1f5f9', '#e2e8f0'),
      c.winGlow(-0.38, 0.60, 0.42, 'left', 0.22, 0.22),
      c.winGlow(0.38, 0.60, 0.42, 'left', 0.22, 0.22),
      c.door(0, 0.60, 0.08, 0.46, 0.24, 'left'),
      // Zuckerstangen-Pfosten vor der Tür
      c.box(-0.24, 0.62, -0.14, 0.72, 0.08, 0.52, '#ef4444', '#dc2626', '#991b1b'),
      c.box(0.14, 0.62, 0.24, 0.72, 0.08, 0.52, '#ef4444', '#dc2626', '#991b1b'),
      c.gableRoof(-0.92, -0.82, 0.92, 0.74, 0.76, 1.38, 'u', '#f8fafc', '#cbd5e1', '#d99a5b', true),
      c.box(0.30, -0.58, 0.56, -0.32, 1.06, 1.48, '#b91c1c', '#dc2626', '#991b1b', '#591512', 1.2),
      // Lebkuchenherz-Schild am Giebel
      `<circle cx="${round1(hx - 6)}" cy="${round1(hy)}" r="${round1(c.pxTile * 0.11)}" fill="#dc2626" stroke="#fffdf5" stroke-width="2.5"/>`,
      `<circle cx="${round1(hx + 6)}" cy="${round1(hy)}" r="${round1(c.pxTile * 0.11)}" fill="#dc2626" stroke="#fffdf5" stroke-width="2.5"/>`,
      `<polygon points="${round1(hx - 15)},${round1(hy + 4)} ${round1(hx + 15)},${round1(hy + 4)} ${round1(hx)},${round1(hy + 22)}" fill="#dc2626" stroke="#fffdf5" stroke-width="2"/>`
    ].join('');
    return { file: 'gingerbread_house.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  bell_foundry: () => {
    const c = makeCanvas('bell_foundry', 1.02);
    const [bx, by] = c.iso(-0.04, 0.74, 0.96);
    const body = [
      drawStoneBase(c, -0.95, -0.95, 0.95, 0.95),
      c.box(-0.78, -0.74, 0.78, 0.62, 0.08, 0.78, '#64748b', '#7f8ea3', '#475569', '#1e293b', 1.5),
      // Glühendes Schmelz-Tor vorn
      c.box(-0.26, 0.58, 0.26, 0.66, 0.08, 0.46, '#f97316', '#fb923c', '#ea580c', '#451a03', 1.5),
      c.winGlow(-0.46, 0.62, 0.44, 'left', 0.18, 0.20),
      c.winGlow(0.46, 0.62, 0.44, 'left', 0.18, 0.20),
      // Amboss & Kohlehaufen vor dem Tor
      c.box(-0.72, 0.66, -0.42, 0.88, 0.08, 0.26, '#334155', '#475569', '#1e293b'),
      c.box(0.42, 0.64, 0.74, 0.86, 0.08, 0.30, '#334155', '#1e293b', '#0f172a'),
      c.gableRoof(-0.92, -0.82, 0.92, 0.74, 0.78, 1.38, 'v', '#9a3412', '#7c2d12', '#94a3b8', true),
      c.box(0.28, -0.60, 0.58, -0.30, 1.06, 1.54, '#475569', '#64748b', '#334155', '#1e293b', 1.4),
      // Star-Merkmal: Große goldene Glocke am Giebel
      `<path d="M${round1(bx)} ${round1(by - 16)} C${round1(bx - 16)} ${round1(by - 14)}, ${round1(bx - 18)} ${round1(by + 10)}, ${round1(bx - 22)} ${round1(by + 16)} H${round1(bx + 22)} C${round1(bx + 18)} ${round1(by + 10)}, ${round1(bx + 16)} ${round1(by - 14)}, ${round1(bx)} ${round1(by - 16)} Z" fill="#fbbf24" stroke="#78350f" stroke-width="2.5" stroke-linejoin="round"/>`,
      `<circle cx="${round1(bx)}" cy="${round1(by + 19)}" r="5" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>`
    ].join('');
    return { file: 'bell_foundry.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  pen_husky: () => {
    const c = makeCanvas('husky_pen', 1.02);
    const body = drawPenBase(c, '#d7e3ee', '#8ca4ba', () => [
      // Gemütliche verschneite Schlittenhunde-Hütte hinten links (lässt Weide-Freizone frei)
      c.box(-1.68, -1.68, -0.30, -0.44, 0.055, 0.50, '#2d5a88', '#3a70a8', '#1f4163', '#152b42', 1.4),
      c.door(-1.00, -0.44, 0.055, 0.34, 0.36, 'left'),
      c.gableRoof(-1.78, -1.78, -0.20, -0.32, 0.50, 0.86, 'u', '#8b4524', '#632e16', '#dbeafe', true),
      // Wassernapf & Holzsäule
      c.box(0.28, -1.48, 0.90, -0.96, 0.055, 0.24, '#38bdf8', '#0284c7', '#0369a1')
    ].join(''));
    return { file: 'pen_husky.png', svg: c.wrap(body), anchorY: c.anchorY };
  },

  animal_husky: () => {
    const W = 248, H = 228;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="hCoat" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#64748b"/>
          <stop offset="100%" stop-color="#334155"/>
        </linearGradient>
      </defs>
      <!-- Flauschige Rute hinten links -->
      <path d="M50 128 C14 96, 18 58, 44 66 C56 72, 54 108, 60 124 Z" fill="#475569" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
      <!-- Hintere Beine -->
      <rect x="68" y="148" width="18" height="62" rx="8" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>
      <rect x="136" y="150" width="18" height="62" rx="8" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>
      <!-- Körper & weißer Bauch -->
      <ellipse cx="108" cy="130" rx="64" ry="38" fill="url(#hCoat)" stroke="#1e293b" stroke-width="3"/>
      <ellipse cx="114" cy="144" rx="48" ry="22" fill="#f8fafc"/>
      <!-- Vordere Beine -->
      <rect x="52" y="150" width="19" height="66" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2.5"/>
      <rect x="150" y="152" width="19" height="66" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2.5"/>
      <!-- Rotes Schlittengeschirr mit Goldglöckchen -->
      <path d="M84 96 L146 112 L138 148 L78 134 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="152" cy="120" r="8" fill="#fbbf24" stroke="#92400e" stroke-width="2"/>
      <!-- Spitze Ohren -->
      <polygon points="154,54 146,16 172,44" fill="#475569" stroke="#1e293b" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="178,50 186,12 198,48" fill="#334155" stroke="#1e293b" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Kopf & helle Maske (blickt nach rechts) -->
      <ellipse cx="178" cy="70" rx="32" ry="26" fill="url(#hCoat)" stroke="#1e293b" stroke-width="3"/>
      <ellipse cx="186" cy="76" rx="24" ry="18" fill="#f8fafc"/>
      <ellipse cx="212" cy="80" rx="14" ry="11" fill="#ffffff" stroke="#334155" stroke-width="2.5"/>
      <circle cx="222" cy="76" r="4.5" fill="#0f172a"/>
      <!-- Eisblaues Husky-Auge -->
      <circle cx="190" cy="64" r="7" fill="#bae6fd" stroke="#1e293b" stroke-width="2"/>
      <circle cx="191.5" cy="64.5" r="3.5" fill="#0f172a"/>
      <circle cx="189.5" cy="62.5" r="1.5" fill="#ffffff"/>
    </svg>`;
    return { file: 'animal_husky.png', svg, anchorY: 0.88 };
  },

  deco_bell_tower: () => {
    const c = makeCanvas('bell_tower', 1.0, 0.83);
    const [bx, by] = c.iso(0, 0, 1.38);
    const body = [
      drawStoneBase(c, -0.78, -0.78, 0.78, 0.78),
      c.box(-0.62, -0.62, 0.62, 0.62, 0.08, 1.08, '#9e6232', '#b8763e', '#7a481e', '#45230b', 1.4),
      c.winGlow(0, 0.62, 0.62, 'left', 0.22, 0.26),
      c.door(0, 0.62, 0.08, 0.44, 0.24, 'left'),
      // Offener Glockenstuhl oben
      c.fencePost(-0.54, -0.54, 1.72, '#6e3f1d', false),
      c.fencePost(0.54, -0.54, 1.72, '#593215', false),
      c.fencePost(-0.54, 0.54, 1.72, '#7d4822', false),
      c.fencePost(0.54, 0.54, 1.72, '#633818', false),
      `<path d="M${round1(bx)} ${round1(by - 20)} C${round1(bx - 16)} ${round1(by - 18)}, ${round1(bx - 18)} ${round1(by + 10)}, ${round1(bx - 22)} ${round1(by + 16)} H${round1(bx + 22)} C${round1(bx + 18)} ${round1(by + 10)}, ${round1(bx + 16)} ${round1(by - 18)}, ${round1(bx)} ${round1(by - 20)} Z" fill="#fbbf24" stroke="#78350f" stroke-width="2.5" stroke-linejoin="round"/>`,
      c.gableRoof(-0.74, -0.74, 0.74, 0.74, 1.66, 2.24, 'u', '#b8322b', '#87211c', '#d9a468', true)
    ].join('');
    return { file: 'deco_bell_tower.png', svg: c.wrap(body), anchorY: c.anchorY };
  }
};

const OVERLAY_BUILDERS = {
  badge_honeycomb: () => wrapBadge(`
    <polygon points="48,22 66,33 66,55 48,66 30,55 30,33" fill="#f59e0b" stroke="#92400e" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="48,29 59,36 59,51 48,58 37,51 37,36" fill="#fde047"/>
  `),
  badge_sled_charm: () => wrapBadge(`
    <circle cx="48" cy="46" r="19" fill="#fbbf24" stroke="#92400e" stroke-width="3.2"/>
    <path d="M36 48 Q48 56 60 48" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
    <circle cx="48" cy="54" r="4" fill="#78350f"/>
    <rect x="42" y="23" width="12" height="7" rx="3" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
  `)
};

mkdirSync(OUT, { recursive: true });
for (const [key, build] of Object.entries(SPRITE_BUILDERS)) {
  const res = build();
  await sharp(Buffer.from(res.svg)).png({ compressionLevel: 9 }).toFile(join(OUT, res.file));
  console.log(`${key} -> ${res.file} (anchorY=${res.anchorY})`);
}
for (const [key, build] of Object.entries(OVERLAY_BUILDERS)) {
  await sharp(Buffer.from(build())).png({ compressionLevel: 9 }).toFile(join(OUT, `${key}.png`));
  console.log(`overlay -> ${key}.png`);
}
