// ============================================================================
// Platzhalter-Sprites für Baustein 22 – Weihnachtsmarkt-Fest (Stufe 20)
// (Entscheidungen 39, 64, 98; 100 % GRÜN in scripts/pruefe_assets.py)
// ============================================================================
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'art_src', 'spiel{m}', 'objekte{tps}');
const CONTENT = JSON.parse(readFileSync(join(ROOT, 'src', 'content', 'winterhof.json'), 'utf8'));

const TILE_PX = CONTENT.art.tilePx;
const PX_PER_WORLD = 1.66;
const even = (n) => Math.ceil(n / 2) * 2;
const round1 = (n) => n.toFixed(1);

function makeCanvas(sizeKey, widthFactor = 1.02) {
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
  const footY = H * 0.992;
  const halfDiamondH = ((w + h) / 8) * pxTile;
  const cy = footY - halfDiamondH;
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

  const gableRoof = (u0, v0, u1, v1, z0, z1, roofLight, roofDark, gableCol) => {
    const vm = (v0 + v1) / 2;
    const r0 = iso(u0, vm, z1), r1 = iso(u1, vm, z1);
    const e00 = iso(u0, v0, z0), e10 = iso(u1, v0, z0), e11 = iso(u1, v1, z0), e01 = iso(u0, v1, z0);
    const s0 = iso(u0 - 0.04, vm, z1 + 0.03), s1 = iso(u1 + 0.04, vm, z1 + 0.03);
    const f0 = iso(u0 - 0.04, v1 + 0.05, z0 - 0.02), f1 = iso(u1 + 0.04, v1 + 0.05, z0 - 0.02);
    const b0 = iso(u0 - 0.04, v0 - 0.03, z0 + 0.02), b1 = iso(u1 + 0.04, v0 - 0.03, z0 + 0.02);
    return [
      poly([e10, r1, e11], `fill="${gableCol}" stroke="#59351c" stroke-width="1.4" stroke-linejoin="round"`),
      poly([r0, e00, e10, r1], `fill="${roofDark}"`),
      poly([e01, r0, r1, e11], `fill="${roofLight}"`),
      poly([s0, b0, b1, s1], 'fill="#d8e7f4"'),
      poly([s0, s1, f1, f0], 'fill="#f4f9ff"'),
      `<path d="${pathPts([f0, f1], false)}" fill="none" stroke="#ffffff" stroke-width="${round1(pxTile * 0.05)}" stroke-linecap="round"/>`
    ].join('');
  };

  return { W, H, pxTile, anchorY, iso, poly, box, gableRoof };
}

async function writeSvg(name, W, H, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  const out = join(OUT, name);
  await sharp(buf).png({ compressionLevel: 9 }).toFile(out);
  return out;
}

function buildMarketStall() {
  const c = makeCanvas('market_stall', 1.02);
  const { W, H, pxTile, iso, poly, box, gableRoof } = c;
  const parts = [];
  parts.push(box(-0.92, -0.92, 0.92, 0.92, 0, 0.12, '#c7bfb2', '#a89f92', '#8e8679', '#5a5248'));
  parts.push(box(-0.68, -0.68, 0.68, 0.05, 0.12, 0.72, '#a46431', '#884e23', '#6b3b18', '#3f1e09'));
  parts.push(box(-0.72, 0.08, 0.72, 0.56, 0.12, 0.40, '#deb075', '#a76632', '#824b22', '#3f1e09'));
  const wl = iso(-0.56, 0.06, 0.62), wr = iso(0.56, 0.06, 0.62), wb = iso(0.56, 0.06, 0.40), wa = iso(-0.56, 0.06, 0.40);
  parts.push(poly([wl, wr, wb, wa], 'fill="#ffdf7a" stroke="#5a3114" stroke-width="1.6"'));
  parts.push(box(-0.78, 0.04, 0.78, 0.68, 0.62, 0.70, '#c6362e', '#b12a24', '#8e201b', '#4d110d'));
  parts.push(gableRoof(-0.82, -0.78, 0.82, 0.56, 0.66, 0.92, '#b52f28', '#8c211b', '#c68449'));
  const [sx, sy] = iso(0, 0.56, 0.78);
  parts.push(`<circle cx="${round1(sx)}" cy="${round1(sy)}" r="${round1(pxTile * 0.10)}" fill="#ffd54a" stroke="#3a1906" stroke-width="1.6"/>`);
  parts.push(box(-0.55, 0.62, -0.25, 0.88, 0.12, 0.34, '#3c9b38', '#2f7f2b', '#236320', '#163f14'));
  parts.push(box(0.24, 0.60, 0.54, 0.86, 0.12, 0.32, '#d9382e', '#b32720', '#8f1b16', '#4a0d0a'));
  return { name: 'deco_market_stall.png', W, H, anchorY: c.anchorY, body: parts.join('') };
}

function buildStarCarousel() {
  const c = makeCanvas('star_carousel', 1.02);
  const { W, H, pxTile, iso, poly, box } = c;
  const parts = [];
  parts.push(box(-0.92, -0.92, 0.92, 0.92, 0, 0.14, '#d9b06d', '#a99f91', '#8d8376', '#4d443a'));
  const [cx, cy] = iso(0, 0, 0.18);
  parts.push(`<ellipse cx="${round1(cx)}" cy="${round1(cy)}" rx="${round1(pxTile * 0.86)}" ry="${round1(pxTile * 0.43)}" fill="#b3392e" stroke="#4a160f" stroke-width="2"/>`);
  parts.push(`<ellipse cx="${round1(cx)}" cy="${round1(cy - pxTile * 0.03)}" rx="${round1(pxTile * 0.70)}" ry="${round1(pxTile * 0.35)}" fill="#f5deb0" stroke="#7d471d" stroke-width="1.5"/>`);
  parts.push(box(-0.15, -0.15, 0.15, 0.15, 0.20, 1.02, '#ffd452', '#d79b2c', '#b47819', '#4a2a07'));
  for (const [du, dv, col] of [[-0.52, 0.1, '#d93b2e'], [0.52, -0.1, '#2f8c39'], [0.05, 0.52, '#ffd452'], [-0.05, -0.52, '#e87f24']]) {
    const [bx, by] = iso(du, dv, 0.20);
    const [tx, ty] = iso(du, dv, 0.94);
    parts.push(`<line x1="${round1(bx)}" y1="${round1(by)}" x2="${round1(tx)}" y2="${round1(ty)}" stroke="#f6c744" stroke-width="${round1(pxTile * 0.038)}" stroke-linecap="round"/>`);
    const [mx, my] = iso(du, dv, 0.48);
    parts.push(`<ellipse cx="${round1(mx)}" cy="${round1(my)}" rx="${round1(pxTile * 0.13)}" ry="${round1(pxTile * 0.085)}" fill="${col}" stroke="#3a1906" stroke-width="1.5"/>`);
  }
  const [rcx, rcy] = iso(0, 0, 0.94);
  const [topX, topY] = iso(0, 0, 1.40);
  const rLeft = [rcx - pxTile * 0.84, rcy];
  const rRight = [rcx + pxTile * 0.84, rcy];
  const rFront = [rcx, rcy + pxTile * 0.42];
  parts.push(poly([rLeft, rFront, [topX, topY]], 'fill="#d1382e" stroke="#4a160f" stroke-width="1.6"'));
  parts.push(poly([rFront, rRight, [topX, topY]], 'fill="#a6241d" stroke="#4a160f" stroke-width="1.6"'));
  parts.push(poly([[rcx - pxTile * 0.40, rcy + pxTile * 0.20], [rcx + pxTile * 0.40, rcy + pxTile * 0.20], [topX, topY]], 'fill="#fff7e2" opacity="0.92"'));
  parts.push(`<ellipse cx="${round1(rcx)}" cy="${round1(rcy)}" rx="${round1(pxTile * 0.84)}" ry="${round1(pxTile * 0.42)}" fill="none" stroke="#f7fbff" stroke-width="${round1(pxTile * 0.05)}"/>`);
  parts.push(`<circle cx="${round1(topX)}" cy="${round1(topY - pxTile * 0.05)}" r="${round1(pxTile * 0.11)}" fill="#ffe055" stroke="#5a3109" stroke-width="1.8"/>`);
  return { name: 'deco_star_carousel.png', W, H, anchorY: c.anchorY, body: parts.join('') };
}

function buildMarketPlaza() {
  const c = makeCanvas('market_plaza', 1.02);
  const { W, H, pxTile, iso, poly, box, gableRoof } = c;
  const parts = [];
  parts.push(box(-1.44, -1.44, 1.44, 1.44, 0, 0.12, '#d5c7b2', '#9e9283', '#827769', '#4c4338'));
  parts.push(box(-1.26, -1.26, -0.22, -0.26, 0.12, 0.62, '#a46431', '#884e23', '#6b3b18', '#3f1e09'));
  parts.push(gableRoof(-1.32, -1.32, -0.18, -0.20, 0.62, 0.92, '#c6362e', '#92221b', '#d19252'));
  parts.push(box(0.22, -1.26, 1.26, -0.26, 0.12, 0.62, '#a46431', '#2f7f2b', '#22611f', '#193d15'));
  parts.push(gableRoof(0.18, -1.32, 1.32, -0.20, 0.62, 0.92, '#2f8c39', '#216828', '#d19252'));
  for (let i = 0; i < 3; i++) {
    const z0 = 0.24 + i * 0.32;
    const z1 = z0 + 0.48;
    const rad = (0.48 - i * 0.11) * pxTile;
    const [bx, by] = iso(0, -0.05, z0);
    const [px, py] = iso(0, -0.05, z1);
    parts.push(poly([[bx - rad, by], [bx + rad, by], [px, py]], 'fill="#2c7a36" stroke="#18471d" stroke-width="1.6" stroke-linejoin="round"'));
    parts.push(poly([[bx - rad * 0.65, by - pxTile * 0.03], [bx + rad * 0.45, by - pxTile * 0.03], [px, py]], 'fill="#eef6ff" opacity="0.45"'));
  }
  const [stX, stY] = iso(0, -0.05, 1.40);
  parts.push(`<circle cx="${round1(stX)}" cy="${round1(stY)}" r="${round1(pxTile * 0.10)}" fill="#ffe055" stroke="#5a3109" stroke-width="1.8"/>`);
  parts.push(box(-1.05, 0.72, -0.78, 0.98, 0.12, 0.96, '#8d5327', '#75421c', '#5a3114', '#331908'));
  parts.push(box(0.78, 0.72, 1.05, 0.98, 0.12, 0.96, '#8d5327', '#75421c', '#5a3114', '#331908'));
  const aL = iso(-0.92, 0.85, 0.96), aM = iso(0, 0.85, 1.30), aR = iso(0.92, 0.85, 0.96);
  parts.push(`<path d="M ${round1(aL[0])} ${round1(aL[1])} Q ${round1(aM[0])} ${round1(aM[1])} ${round1(aR[0])} ${round1(aR[1])}" fill="none" stroke="#8d5327" stroke-width="${round1(pxTile * 0.13)}" stroke-linecap="round"/>`);
  parts.push(`<path d="M ${round1(aL[0])} ${round1(aL[1])} Q ${round1(aM[0])} ${round1(aM[1])} ${round1(aR[0])} ${round1(aR[1])}" fill="none" stroke="#ffd859" stroke-width="${round1(pxTile * 0.04)}" stroke-dasharray="6,8" stroke-linecap="round"/>`);
  parts.push(box(0.45, 0.35, 0.92, 0.82, 0.12, 0.42, '#f6c352', '#9c5c2a', '#744019', '#3f1e09'));
  return { name: 'deco_market_plaza.png', W, H, anchorY: c.anchorY, body: parts.join('') };
}

mkdirSync(OUT, { recursive: true });
for (const fn of [buildMarketStall, buildStarCarousel, buildMarketPlaza]) {
  const res = fn();
  await writeSvg(res.name, res.W, res.H, res.body);
  console.log(`${res.name} (${res.W}x${res.H}, anchorY=${res.anchorY})`);
}
