import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const QA_DIR = path.resolve(process.cwd(), 'docs/qa/neustart');

test.describe('Winterhof 3D-Welt & Mini-Hof (Baustein 3D-1 & 3D-2)', () => {
  test('lädt fehlerfrei, erreicht gute Renderwerte und erstellt alle 5 Prüfbilder', async ({ page }, testInfo) => {
    fs.mkdirSync(QA_DIR, { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__winterhof3d), null, { timeout: 10_000 });
    await page.waitForFunction(() => !document.getElementById('laden'), null, { timeout: 10_000 });
    await page.waitForTimeout(450);

    const stats = await page.evaluate(() => window.__winterhof3d?.stats());
    expect(stats).toBeDefined();
    expect(stats!.calls).toBeGreaterThan(0);
    expect(stats!.calls).toBeLessThan(130);
    expect(stats!.readyMs).toBeLessThan(4000);
    expect(errors).toEqual([]);

    if (testInfo.project.name === 'handy-quer') {
      await page.screenshot({ path: path.join(QA_DIR, '3d_b01_handy_start.jpg'), type: 'jpeg', quality: 90 });
      console.log(`[3D Handy] calls=${stats!.calls} triangles=${stats!.triangles} fps=${stats!.fps} readyMs=${stats!.readyMs}`);
      return;
    }

    // Desktop-Prüfbilder
    await page.screenshot({ path: path.join(QA_DIR, '3d_b01_desktop_start.jpg'), type: 'jpeg', quality: 90 });
    console.log(`[3D Desktop] calls=${stats!.calls} triangles=${stats!.triangles} fps=${stats!.fps} readyMs=${stats!.readyMs}`);

    // Weitwinkel: ganzer Hof + Alpen-Außenrand (Berge, Tannen, Sternsee, Bach, Zufahrt)
    await page.evaluate(() => window.__winterhof3d?.setCamera(6.2, 4.0, 26.5));
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(QA_DIR, '3d_b01_weit_rand.jpg'), type: 'jpeg', quality: 90 });

    // Nahaufnahme Gehege & Felder: 3 Hühner hinter dem Zaun, 4 bündige 1×1-Felder
    await page.evaluate(() => {
      window.__winterhof3d?.addDemoChickens(3);
      window.__winterhof3d?.setCamera(5.8, 5.5, 6.2);
    });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(QA_DIR, '3d_b02_nah_gehege_felder.jpg'), type: 'jpeg', quality: 90 });

    // Nahaufnahme Chalet, Backstube (aktiv)
    await page.evaluate(() => {
      window.__winterhof3d?.setBakeryWorking(true);
      window.__winterhof3d?.setCamera(2.6, 4.8, 7.0);
    });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(QA_DIR, '3d_b02_nah_chalet_backstube.jpg'), type: 'jpeg', quality: 90 });

    // Nahaufnahme Hofplatz: Wunschtafel, Hofladen, Schlitten, Briefkasten & Schatztruhe
    await page.evaluate(() => {
      window.__winterhof3d?.setCamera(7.6, 9.2, 6.0);
    });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(QA_DIR, '3d_b02_nah_hofplatz.jpg'), type: 'jpeg', quality: 90 });

    expect(errors).toEqual([]);
  });
});
