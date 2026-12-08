import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const QA_DIR = path.resolve(process.cwd(), 'docs/qa/neustart');

test.describe('Winterhof 3D Gameplay & modernes UI (Baustein 3D-3 & 3D-4)', () => {
  test('HUD sitzt sauber, Ernten/Säen/Eier/Backstube funktionieren Ende-zu-Ende', async ({ page }, testInfo) => {
    fs.mkdirSync(QA_DIR, { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__winterhof3d), null, { timeout: 10_000 });
    await page.waitForFunction(() => !document.getElementById('laden'), null, { timeout: 10_000 });
    await page.waitForTimeout(350);

    await expect(page.locator('#hud-level')).toBeVisible();
    await expect(page.locator('#hud-coins')).toBeVisible();
    await expect(page.locator('#hud-silo')).toBeVisible();
    await expect(page.locator('#hud-barn')).toBeVisible();
    await expect(page.locator('#btn-build')).toBeVisible();

    if (testInfo.project.name === 'handy-quer') {
      await page.screenshot({ path: path.join(QA_DIR, '3d_b03_hud_handy.jpg'), type: 'jpeg', quality: 90 });

      // Backstube öffnen -> flache Leiste prüfen (<= 120 px) & Rezept starten
      await page.evaluate(() => window.__winterhof3d?.selectObject('st_bakery'));
      const bar = page.locator('#kontext-leiste');
      await expect(bar).toBeVisible();
      const box = await bar.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeLessThanOrEqual(120);

      await bar.locator('[data-action="craft"][data-item="butterplaetzchen"]').click();
      await page.waitForTimeout(250);
      await expect(bar.locator('[data-station-timer]')).toBeVisible();
      await page.screenshot({ path: path.join(QA_DIR, '3d_b03_backstube_leiste.jpg'), type: 'jpeg', quality: 90 });
      expect(errors).toEqual([]);
      return;
    }

    // Desktop-Prüflauf
    await page.screenshot({ path: path.join(QA_DIR, '3d_b03_hud_desktop.jpg'), type: 'jpeg', quality: 90 });

    // 1. Feld f_1 ernten -> Silo steigt, danach Goldweizen säen -> Silo sinkt wieder
    const siloBefore = await page.locator('#hud-silo-val').textContent();
    await page.evaluate(() => window.__winterhof3d?.selectObject('f_1'));
    await expect(page.locator('#kontext-leiste [data-action="harvest"]')).toBeVisible();
    await page.locator('#kontext-leiste [data-action="harvest"]').click();
    await page.waitForTimeout(150);
    const siloAfterHarvest = await page.locator('#hud-silo-val').textContent();
    expect(siloAfterHarvest).not.toBe(siloBefore);

    await expect(page.locator('#kontext-leiste [data-action="plant"][data-crop="wheat"]')).toBeVisible();
    await page.locator('#kontext-leiste [data-action="plant"][data-crop="wheat"]').click();
    await page.waitForTimeout(150);
    await expect(page.locator('#kontext-leiste [data-field-timer]')).toBeVisible();

    // 2. Hühnergehege pen_1 (mit 3 Demo-Hühnern für Schau) -> Eier holen -> Scheune steigt
    const barnBefore = await page.locator('#hud-barn-val').textContent();
    await page.evaluate(() => {
      window.__winterhof3d?.addDemoChickens(3);
      window.__winterhof3d?.selectObject('pen_1');
    });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(QA_DIR, '3d_b03_gehege_leiste.jpg'), type: 'jpeg', quality: 90 });

    await expect(page.locator('#kontext-leiste [data-action="collect-pen"]')).toBeVisible();
    await page.locator('#kontext-leiste [data-action="collect-pen"]').click();
    await page.waitForTimeout(150);
    const barnAfter = await page.locator('#hud-barn-val').textContent();
    expect(barnAfter).not.toBe(barnBefore);

    expect(errors).toEqual([]);
  });
});
