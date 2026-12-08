import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { collectBundleData, renderServiceWorker } from '../../scripts/service_worker.mjs';

const temps: string[] = [];

function makeTempDist(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wh-sw-test-'));
  temps.push(dir);
  fs.mkdirSync(path.join(dir, 'assets', 'gen', 'spiel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets', 'ui'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets', 'fonts'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), '<html></html>');
  fs.writeFileSync(path.join(dir, 'manifest.json'), '{}');
  fs.writeFileSync(path.join(dir, 'assets', 'app-abc123.js'), '// js');
  fs.writeFileSync(path.join(dir, 'assets', 'app-abc123.css'), '/* css */');
  fs.writeFileSync(path.join(dir, 'assets', 'fredoka-abc123.woff2'), 'woff2');
  fs.writeFileSync(path.join(dir, 'assets', 'splash_art.webp'), 'webp');
  fs.writeFileSync(path.join(dir, 'assets', 'icon-180.png'), 'png');
  fs.writeFileSync(path.join(dir, 'assets', 'icon-512.png'), 'png');
  fs.writeFileSync(path.join(dir, 'assets', 'ui', 'btn_green.png'), 'png');
  fs.writeFileSync(path.join(dir, 'assets', 'ui', 'hud_pill_9slice.png'), 'png');
  fs.writeFileSync(path.join(dir, 'assets', 'ui', 'items_sheet.webp'), 'webp');
  fs.writeFileSync(path.join(dir, 'assets', 'ui', 'icon_tab_gondola.png'), 'png');
  fs.writeFileSync(path.join(dir, 'assets', 'fonts', 'fredoka-700-latin.woff2'), 'woff2');

  const manifest = {
    bundles: [
      {
        name: 'spiel',
        assets: [
          {
            alias: ['wiese'],
            src: [
              'spiel/wiese-a.png',
              'spiel/wiese-b@2x.png',
              'spiel/wiese-c.webp',
              'spiel/wiese-d@2x.webp'
            ]
          },
          {
            alias: ['objekte'],
            src: [
              'spiel/objekte-1.png.json',
              'spiel/objekte-2@2x.png.json',
              'spiel/objekte-3.webp.json',
              'spiel/objekte-4@2x.webp.json'
            ]
          }
        ]
      }
    ]
  };
  fs.writeFileSync(path.join(dir, 'assets', 'gen', 'manifest.json'), JSON.stringify(manifest));
  fs.writeFileSync(
    path.join(dir, 'assets', 'gen', 'spiel', 'objekte-3.webp.json'),
    JSON.stringify({ meta: { image: 'objekte-3.webp' } })
  );
  fs.writeFileSync(
    path.join(dir, 'assets', 'gen', 'spiel', 'objekte-4@2x.webp.json'),
    JSON.stringify({ meta: { image: 'objekte-4@2x.webp', related_multi_packs: ['objekte-4-1@2x.webp.json'] } })
  );
  fs.writeFileSync(
    path.join(dir, 'assets', 'gen', 'spiel', 'objekte-4-1@2x.webp.json'),
    JSON.stringify({ meta: { image: 'objekte-4-1@2x.webp' } })
  );
  fs.writeFileSync(path.join(dir, 'assets', 'gen', 'spiel', 'wiese-c.webp'), 'webp');
  fs.writeFileSync(path.join(dir, 'assets', 'gen', 'spiel', 'wiese-d@2x.webp'), 'webp');
  fs.writeFileSync(path.join(dir, 'assets', 'gen', 'spiel', 'objekte-3.webp'), 'webp');
  fs.writeFileSync(path.join(dir, 'assets', 'gen', 'spiel', 'objekte-4@2x.webp'), 'webp');
  fs.writeFileSync(path.join(dir, 'assets', 'gen', 'spiel', 'objekte-4-1@2x.webp'), 'webp');
  return dir;
}

afterEach(() => {
  while (temps.length > 0) {
    const dir = temps.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('Service Worker Generator (Baustein 14)', () => {
  it('sammelt Core-Dateien inkl. Splash und trennt @1x/@2x WebP-Atlanten samt Bildtexturen sauber', () => {
    const dist = makeTempDist();
    const data = collectBundleData(dist, 'b14test');

    expect(data.coreUrls).toContain('./index.html');
    expect(data.coreUrls).toContain('./manifest.json');
    expect(data.coreUrls).toContain('./assets/splash_art.webp');
    expect(data.coreUrls).toContain('./assets/ui/btn_green.png');
    expect(data.coreUrls).toContain('./assets/ui/hud_pill_9slice.png');
    expect(data.coreUrls).toContain('./assets/ui/items_sheet.webp');
    expect(data.coreUrls).toContain('./assets/ui/icon_tab_gondola.png');
    expect(data.coreUrls).toContain('./assets/fonts/fredoka-700-latin.woff2');
    expect(data.coreUrls).toContain('./assets/app-abc123.js');
    expect(data.coreUrls).toContain('./assets/app-abc123.css');
    expect(data.coreUrls).toContain('./assets/fredoka-abc123.woff2');
    expect(data.coreUrls).toContain('./assets/gen/manifest.json?v=b14test');

    expect(data.qualityAssets['1']).toEqual([
      './assets/gen/spiel/objekte-3.webp',
      './assets/gen/spiel/objekte-3.webp.json',
      './assets/gen/spiel/wiese-c.webp'
    ]);
    expect(data.qualityAssets['2']).toEqual([
      './assets/gen/spiel/objekte-4-1@2x.webp',
      './assets/gen/spiel/objekte-4-1@2x.webp.json',
      './assets/gen/spiel/objekte-4@2x.webp',
      './assets/gen/spiel/objekte-4@2x.webp.json',
      './assets/gen/spiel/wiese-d@2x.webp'
    ]);

    const swSource = renderServiceWorker({ buildId: 'b14test', ...data });
    expect(swSource).toContain('winterhof-b14test');
    expect(() => new Function(swSource)).not.toThrow();
  });

  it('funktioniert im 3D-Build auch ohne assets/gen und assets/ui fehlerfrei', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wh-sw-3d-'));
    temps.push(dir);
    fs.mkdirSync(path.join(dir, 'assets', 'fonts'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), '<html></html>');
    fs.writeFileSync(path.join(dir, 'manifest.json'), '{}');
    fs.writeFileSync(path.join(dir, 'assets', 'splash_art.webp'), 'webp');
    fs.writeFileSync(path.join(dir, 'assets', 'icon-180.png'), 'png');
    fs.writeFileSync(path.join(dir, 'assets', 'icon-512.png'), 'png');
    const data = collectBundleData(dir, '3dtest');
    expect(data.coreUrls).not.toContain('./assets/gen/manifest.json');
    expect(data.qualityAssets).toEqual({ '1': [], '2': [] });
  });
});
