// Antippen, Platzieren, Verschieben (Baustein 12, Vorbild Hay Day / Clash of Clans)
import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const fehler: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  page.on('pageerror', (e) => fehler.push(e.message));
  return fehler;
}

/** Exakte Bildschirm-Koordinate eines Kartenpunkts (gx, gy) in der unveränderten Start-Ansicht. */
async function startScreenPoint(page: Page, gx: number, gy: number): Promise<{ x: number; y: number }> {
  return page.evaluate(({ tx, ty }) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Start-Land aus winterhof.json: Plots 2,2..3,3 -> x0=-1, y0=-1, x1=10, y1=10
    const g2w = (x: number, y: number) => ({ x: (x - y) * 64, y: (x + y) * 32 });
    const top = g2w(-1, -1);
    const right = g2w(11, -1);
    const bottom = g2w(11, 11);
    const left = g2w(-1, 11);
    const rx0 = left.x, ry0 = top.y, rx1 = right.x, ry1 = bottom.y;
    const cx = (rx0 + rx1) / 2;
    const cy = (ry0 + ry1) / 2;
    const zoom = Math.min(vw / (rx1 - rx0), vh / (ry1 - ry0)) * 0.92;
    const p = g2w(tx, ty);
    return { x: vw / 2 + (p.x - cx) * zoom, y: vh / 2 + (p.y - cy) * zoom };
  }, { tx: gx, ty: gy });
}

test('Gehege antippen → Ei abholen → Huhn füttern → Persistenz nach Reload', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Start-Hühnergehege pen_1 liegt auf gx=7..10, gy=4..7; (7.8, 5.8) liegt frei links neben Laterne d_2 (10, 7)
  const pt = await startScreenPoint(page, 7.8, 5.8);
  await page.mouse.click(pt.x, pt.y);

  const bar = page.locator('#objekt-leiste');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('data-objekt-id', 'pen_1');

  const collectBtn = bar.locator('[data-aktion="abholen"]');
  await expect(collectBtn).toBeVisible();
  const cBox = (await collectBtn.boundingBox())!;
  expect(cBox.width).toBeGreaterThanOrEqual(48);
  expect(cBox.height).toBeGreaterThanOrEqual(48);
  await collectBtn.click();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return { collected: s.stats?.collected ?? 0, eggs: s.inventory?.egg ?? 0 };
  }), { timeout: 5000 }).toEqual({ collected: 1, eggs: 3 });

  // Danach sofort auf Füttern wechseln
  const feedBtn = bar.locator('[data-aktion="fuettern"]');
  await expect(feedBtn).toBeVisible();
  await feedBtn.click();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return { fed: s.stats?.fed ?? 0, wheat: s.inventory?.wheat ?? 0 };
  }), { timeout: 5000 }).toEqual({ fed: 1, wheat: 3 });

  // Reload: Flöckchen ist am Produzieren (Fortschrittsbalken statt Abholen)
  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  await page.mouse.click(pt.x, pt.y);
  await expect(bar).toBeVisible();
  await expect(bar.locator('.ob-fortschritt')).toBeVisible();
  expect(fehler).toEqual([]);
});

test('Verschieben mit Grün/Rot-Vorschau, Ziehen & Speichern über Reload', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Laterne d_2 bei (10, 7) steht frei im Vordergrund; auf freie Wiese (9.5, 2.5) verschieben, vorher kurz auf Chalet (2, 2) = ROT
  const lanternPt = await startScreenPoint(page, 10.5, 7.1);
  await page.mouse.click(lanternPt.x, lanternPt.y);

  const bar = page.locator('#objekt-leiste');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('data-objekt-id', 'd_2');
  await bar.locator('[data-aktion="verschieben"]').click();

  await expect(root).toHaveAttribute('data-modus', 'verschieben');
  const controls = page.locator('#platzier-leiste');
  await expect(controls).toBeVisible();
  const okBtn = controls.locator('[data-platz="ok"]');
  const okBox = (await okBtn.boundingBox())!;
  expect(okBox.width).toBeGreaterThanOrEqual(48);
  expect(okBox.height).toBeGreaterThanOrEqual(48);

  // 1. Auf belegtes Chalet (2.5, 2.5) tippen → Vorschau ROT, OK-Taste deaktiviert
  const chaletPt = await startScreenPoint(page, 2.5, 2.5);
  await page.mouse.click(chaletPt.x, chaletPt.y);
  await expect(root).toHaveAttribute('data-platz-gueltig', '0');
  await expect(okBtn).toBeDisabled();

  // 2. Auf freie Wiese (9.5, 2.5) tippen (seitlich frei vom Chalet/Platzier-Leiste) → Vorschau GRÜN, OK-Taste aktiv
  const freePt = await startScreenPoint(page, 9.5, 2.5);
  await page.mouse.click(freePt.x, freePt.y);
  await expect(root).toHaveAttribute('data-platz-gueltig', '1');
  await expect(okBtn).toBeEnabled();

  await okBtn.click();
  await expect(root).toHaveAttribute('data-modus', 'spiel');
  await expect(controls).toBeHidden();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    const l = (s.objects || []).find((o: { id: string }) => o.id === 'd_2');
    return l ? { gx: l.gx, gy: l.gy } : null;
  }), { timeout: 5000 }).toEqual({ gx: 9, gy: 2 });

  // Reload bestätigt neuen Standort
  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  const movedPt = await startScreenPoint(page, 9.5, 2.1);
  await page.mouse.click(movedPt.x, movedPt.y);
  await expect(bar).toHaveAttribute('data-objekt-id', 'd_2');
  expect(fehler).toEqual([]);
});

test('Bauen-Schublade: Wegplatte platzieren, Deko einlagern & feste Station blockiert', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // 1. Feste Station (Lieferschlitten bei gx=8..10, gy=8..9) → kein Verschieben-Button
  const sleighPt = await startScreenPoint(page, 9.0, 8.5);
  await page.mouse.click(sleighPt.x, sleighPt.y);
  const bar = page.locator('#objekt-leiste');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('data-objekt-id', 'sleigh');
  await expect(bar.locator('[data-aktion="verschieben"]')).toHaveCount(0);
  await expect(bar.locator('.ob-status')).toContainText('Fest');

  // 2. Bau-Knopf öffnen & erste Deko/Wegplatte (Schneepfad) platzieren
  const fab = page.locator('#bau-knopf');
  const fabBox = (await fab.boundingBox())!;
  expect(fabBox.width).toBeGreaterThanOrEqual(48);
  expect(fabBox.height).toBeGreaterThanOrEqual(48);
  await fab.click();

  const drawer = page.locator('#bau-schublade');
  await expect(drawer).toBeVisible();
  await drawer.locator('[data-bd-tab="deco"]').click();
  await drawer.locator('.bd-karte:not([disabled])').first().click();

  await expect(root).toHaveAttribute('data-modus', 'platzieren');
  await expect(root).toHaveAttribute('data-platz-gueltig', '1');
  const countBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}').objects.length);
  await page.locator('[data-platz="ok"]').click();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return { count: s.objects.length, coins: s.coins };
  }), { timeout: 5000 }).toMatchObject({ count: countBefore + 1 });

  // 3. Schneemann d_3 bei (5, 3) einlagern
  const snowPt = await startScreenPoint(page, 5.5, 3.5);
  await page.mouse.click(snowPt.x, snowPt.y);
  await expect(bar).toHaveAttribute('data-objekt-id', 'd_3');
  await bar.locator('[data-aktion="einlagern"]').click();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return s.storedDecos?.snowman ?? 0;
  }), { timeout: 5000 }).toBe(1);

  expect(fehler).toEqual([]);
});
