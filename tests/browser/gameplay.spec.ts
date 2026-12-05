// Vollständig spielbarer Hof (Baustein 15: Werkstätten, Tierkauf, Hofladen, Landkauf)
import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const fehler: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  page.on('pageerror', (e) => fehler.push(e.message));
  return fehler;
}

async function startScreenPoint(page: Page, gx: number, gy: number): Promise<{ x: number; y: number }> {
  return page.evaluate(({ tx, ty }) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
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

test('Backstube: Rezept herstellen, Warteschlange & Abholen speichern über Reload', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Backstube st_bakery liegt bei (0..2, 6..8); (0.5, 6.2) trifft das Dach/Haus klar oberhalb der vorderen Laterne d_1 (3, 9)
  const pt = await startScreenPoint(page, 0.5, 6.2);
  await page.mouse.click(pt.x, pt.y);

  const panel = page.locator('#werkstatt-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('data-station-id', 'st_bakery');

  const craftBtn = panel.locator('[data-st-craft="butterplaetzchen"]');
  const box = (await craftBtn.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  await craftBtn.click();

  await expect(panel.locator('.st-slot.aktiv')).toBeVisible();
  await expect(panel.locator('[data-st-zeit]')).not.toHaveText('');

  // Laufenden Job über abgelaufene Zeit fertigstellen & per Reload (advanceTime) prüfen
  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    const st = (s.objects || []).find((o: { id: string }) => o.id === 'st_bakery');
    return st?.queue?.length ?? 0;
  }), { timeout: 5000 }).toBe(1);

  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    const st = (s.objects || []).find((o: { id: string }) => o.id === 'st_bakery');
    st.queue[0].startAt = Date.now() - 200_000;
    st.queue[0].endAt = Date.now() - 1_000;
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  await page.mouse.click(pt.x, pt.y);
  await expect(panel).toBeVisible();

  const collectBtn = panel.locator('[data-st-collect]');
  await expect(collectBtn).toBeVisible();
  await collectBtn.click();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return s.inventory?.butterplaetzchen ?? 0;
  }), { timeout: 5000 }).toBe(1);
  expect(fehler).toEqual([]);
});

test('Gehege-Tierkauf & Hofladen funktionieren durchgängig und speichern', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // 1. Zweites Schneehuhn ins Gehege pen_1 kaufen
  const penPt = await startScreenPoint(page, 7.8, 5.8);
  await page.mouse.click(penPt.x, penPt.y);
  const buyAnimalBtn = page.locator('#objekt-leiste [data-aktion="tier-kaufen"]');
  await expect(buyAnimalBtn).toBeVisible();
  const abBox = (await buyAnimalBtn.boundingBox())!;
  expect(abBox.width).toBeGreaterThanOrEqual(48);
  expect(abBox.height).toBeGreaterThanOrEqual(48);
  await buyAnimalBtn.click();

  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    const pen = (s.objects || []).find((o: { id: string }) => o.id === 'pen_1');
    return pen?.animals?.length ?? 0;
  }), { timeout: 5000 }).toBe(2);

  // 2. Hofladen (farmStand bei gx=4..6, gy=9..11) öffnen und Weizen einstellen
  const standPt = await startScreenPoint(page, 5.0, 10.0);
  await page.mouse.click(standPt.x, standPt.y);
  const standModal = page.locator('#hofladen-modal');
  await expect(standModal).toBeVisible();

  await standModal.locator('[data-stand-slot="0"]').click();
  await standModal.locator('[data-hl-confirm]').click();
  await expect(standModal.locator('[data-stand-zeit="0"]')).toBeVisible();

  // Verkauf abschließen und Erlös abholen
  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return Boolean(s.stand?.[0]);
  }), { timeout: 5000 }).toBe(true);

  const soldPrice = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.stand[0].sellAt = Date.now() - 1000;
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
    return s.stand[0].price as number;
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  const coinsBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}').coins as number);

  await page.mouse.click(standPt.x, standPt.y);
  await expect(standModal).toBeVisible();
  await standModal.locator('[data-stand-collect="0"]').click();

  await expect.poll(async () => page.evaluate(() => (
    JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}').coins as number
  )), { timeout: 5000 }).toBe(coinsBefore + soldPrice);
  expect(fehler).toEqual([]);
});

test('Nachbar-Landstück auf der Karte antippen & kaufen erweitert den Hof', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Stufe 3 + Münzen setzen; freie Kachel (-2.5, 6.5) liegt sicher im sichtbaren Nachbar-Plot 1,3
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.level = 3;
    s.coins = 900;
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');

  const pt = await startScreenPoint(page, -2.5, 6.5);
  await page.mouse.click(pt.x, pt.y);

  const landBar = page.locator('#land-leiste');
  await expect(landBar).toBeVisible();
  await expect(landBar).toHaveAttribute('data-plot-id', '1,3');
  const buyBtn = landBar.locator('[data-plot-buy]');
  const bBox = (await buyBtn.boundingBox())!;
  expect(bBox.height).toBeGreaterThanOrEqual(48);
  await buyBtn.click();

  await expect(landBar).toBeHidden();
  await expect.poll(async () => page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    return (s.ownedPlots || []).includes('1,3');
  }), { timeout: 5000 }).toBe(true);
  expect(fehler).toEqual([]);
});
