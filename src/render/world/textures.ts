// ============================================================================
// Prozedurale, warme Canvas-Texturen (Baustein 3D-1, Entsch. 112)
// Deterministisch (fester Seed, kein Math.random), nahtlos kachelbar, sRGB.
// ============================================================================
import * as THREE from 'three';

export interface WorldTextures {
  readonly grass: THREE.CanvasTexture;
  readonly snow: THREE.CanvasTexture;
  readonly path: THREE.CanvasTexture;
  readonly soil: THREE.CanvasTexture;
  readonly wood: THREE.CanvasTexture;
  readonly darkWood: THREE.CanvasTexture;
  readonly stone: THREE.CanvasTexture;
  readonly roofRed: THREE.CanvasTexture;
  readonly plaster: THREE.CanvasTexture;
  readonly water: THREE.CanvasTexture;
  readonly straw: THREE.CanvasTexture;
  readonly eggBadge: THREE.CanvasTexture;
  dispose(): void;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D-Canvas für Texturen nicht verfügbar');
  return [canvas, ctx];
}

function finalizeTex(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  size: number,
  drawFn: (ox: number, oy: number) => void
): void {
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      drawFn(dx * size, dy * size);
    }
  }
}

function buildGrass(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(101);
  ctx.fillStyle = '#78b646';
  ctx.fillRect(0, 0, size, size);

  // Weiche Sonnenflecken (keine harten Kreise, sanfter Verlauf)
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 56;
    const light = rand() > 0.42;
    drawWrapped(ctx, size, (ox, oy) => {
      const g = ctx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r);
      g.addColorStop(0, light ? 'rgba(154, 210, 92, 0.24)' : 'rgba(92, 146, 52, 0.16)');
      g.addColorStop(1, 'rgba(120, 182, 70, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Feine gemalte Halme in kleinen Gruppen (wie Hay Day)
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 4 + rand() * 7;
    const lean = (rand() - 0.5) * 4;
    const col = rand() > 0.45 ? 'rgba(164, 218, 102, 0.42)' : 'rgba(84, 138, 44, 0.36)';
    drawWrapped(ctx, size, (ox, oy) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.lineTo(x + ox + lean, y + oy - h);
      ctx.stroke();
    });
  }
  return finalizeTex(canvas);
}

function buildSnow(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(202);
  ctx.fillStyle = '#edf5fc';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 44; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 34 + rand() * 68;
    const cool = rand() > 0.5;
    drawWrapped(ctx, size, (ox, oy) => {
      const g = ctx.createRadialGradient(x + ox, y + oy, 4, x + ox, y + oy, r);
      g.addColorStop(0, cool ? 'rgba(208, 226, 244, 0.38)' : 'rgba(255, 255, 255, 0.45)');
      g.addColorStop(1, 'rgba(237, 245, 252, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(x, y, 1 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(canvas);
}

function buildPath(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(303);
  ctx.fillStyle = '#cda570';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 34;
    drawWrapped(ctx, size, (ox, oy) => {
      const g = ctx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(224, 190, 138, 0.35)' : 'rgba(176, 132, 82, 0.28)');
      g.addColorStop(1, 'rgba(205, 165, 112, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  for (let i = 0; i < 190; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 1.6 + rand() * 3.4;
    const ry = 1.1 + rand() * 2.2;
    const rot = rand() * Math.PI;
    const col = rand() > 0.45 ? 'rgba(232, 206, 166, 0.65)' : 'rgba(148, 108, 66, 0.5)';
    drawWrapped(ctx, size, (ox, oy) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  return finalizeTex(canvas);
}

function buildSoil(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(404);
  ctx.fillStyle = '#7a502f';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * 3.2;
    ctx.fillStyle = rand() > 0.48 ? 'rgba(142, 98, 60, 0.46)' : 'rgba(84, 52, 28, 0.44)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(canvas);
}

function buildWood(base: string, grain: string, seed: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const planks = 4;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y0, size, plankH);
    ctx.fillStyle = grain;
    ctx.fillRect(0, y0, size, 2.2);
    for (let i = 0; i < 22; i++) {
      const gy = y0 + 5 + rand() * (plankH - 10);
      ctx.strokeStyle = grain;
      ctx.globalAlpha = 0.2 + rand() * 0.25;
      ctx.lineWidth = 1 + rand() * 1.2;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.33, gy + (rand() - 0.5) * 4, size * 0.66, gy + (rand() - 0.5) * 4, size, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  return finalizeTex(canvas);
}

function buildStone(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(606);
  ctx.fillStyle = '#6f757b';
  ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset + 3;
      const y = r * rh + 3;
      const w = cw - 6;
      const h = rh - 6;
      const shade = Math.round(138 + rand() * 34);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 8})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  return finalizeTex(canvas);
}

function buildRoofRed(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(707);
  ctx.fillStyle = '#a8342b';
  ctx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const tint = Math.round((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${182 + tint}, ${60 + Math.round(tint * 0.4)}, ${50 + Math.round(tint * 0.4)})`;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, cw - 2, rh - 2, [3, 3, 10, 10]);
      ctx.fill();
      ctx.fillStyle = 'rgba(84, 18, 14, 0.36)';
      ctx.fillRect(x + 2, y + rh - 4, cw - 4, 3);
    }
  }
  return finalizeTex(canvas);
}

function buildPlaster(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(808);
  ctx.fillStyle = '#f3e7d1';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 24;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 240, 0.35)' : 'rgba(222, 202, 170, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(canvas);
}

function buildWater(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(909);
  ctx.fillStyle = '#53aad3';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 18 + rand() * 36;
    drawWrapped(ctx, size, (ox, oy) => {
      ctx.strokeStyle = rand() > 0.35 ? 'rgba(176, 232, 252, 0.45)' : 'rgba(54, 134, 178, 0.35)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.quadraticCurveTo(x + ox + w * 0.5, y + oy - 3, x + ox + w, y + oy);
      ctx.stroke();
    });
  }
  return finalizeTex(canvas);
}

function buildStraw(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = makeRng(1010);
  ctx.fillStyle = '#97ab54';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ang = rand() * Math.PI;
    const len = 5 + rand() * 8;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(222, 194, 114, 0.55)' : 'rgba(118, 146, 56, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  return finalizeTex(canvas);
}

function buildEggBadge(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size);
  ctx.clearRect(0, 0, size, size);

  // Kontrastreicher Hay-Day-Badge: Schatten + himmelblauer Innenkreis + goldener Rahmen
  ctx.shadowColor = 'rgba(16, 28, 44, 0.42)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(64, 60, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = '#f2ae24';
  ctx.stroke();

  // Kräftiger Innen-Glanzring
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(64, 60, 39, 0, Math.PI * 2);
  ctx.stroke();

  // Handgezeichnetes plastisches Ei mit satter Kontur
  const grad = ctx.createRadialGradient(55, 49, 4, 64, 62, 27);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#fff4da');
  grad.addColorStop(1, '#e6bd72');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(64, 61, 19, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#6e4314';
  ctx.stroke();

  // Glanzlicht auf dem Ei
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(57, 50, 4.8, 8.5, -0.35, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTex(canvas, false);
}

export function createWorldTextures(): WorldTextures {
  const grass = buildGrass();
  const snow = buildSnow();
  const path = buildPath();
  const soil = buildSoil();
  const wood = buildWood('#bc7c44', '#7f4c22', 501);
  const darkWood = buildWood('#5f381c', '#3d220e', 502);
  const stone = buildStone();
  const roofRed = buildRoofRed();
  const plaster = buildPlaster();
  const water = buildWater();
  const straw = buildStraw();
  const eggBadge = buildEggBadge();

  const all = [grass, snow, path, soil, wood, darkWood, stone, roofRed, plaster, water, straw, eggBadge];
  return {
    grass, snow, path, soil, wood, darkWood, stone, roofRed, plaster, water, straw, eggBadge,
    dispose() {
      for (const t of all) t.dispose();
    }
  };
}
