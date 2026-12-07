// Offline-Fähigkeit, Service Worker & sofort scharfes Ladebild ab dem 2. Start (Baustein 14, Entsch. 21)
import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const fehler: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  page.on('pageerror', (e) => fehler.push(e.message));
  return fehler;
}

test('Service Worker wärmt Cache auf, 2. Start sofort scharf und komplett offline spielbar', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');
  await expect(root).toHaveAttribute('data-sw', 'bereit', { timeout: 10_000 });

  const cacheReport = await page.evaluate(async () => {
    const keys = await caches.keys();
    const whKeys = keys.filter((k) => k.startsWith('winterhof-'));
    const cache = whKeys[0] ? await caches.open(whKeys[0]) : null;
    const urls = cache ? (await cache.keys()).map((r) => r.url) : [];
    return { whKeys, urls };
  });

  expect(cacheReport.whKeys.length).toBe(1);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/splash_art.webp'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/btn_green.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/icon_sickle.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/icon_star.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/items_sheet.webp'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/icon_tab_gondola.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/icon_tab_fishing.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/icon_tab_mine.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.includes('fredoka') && u.endsWith('.woff2'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/assets/ui/hud_pill_9slice.png'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/index.html') || u.endsWith('/'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.endsWith('/manifest.json'))).toBe(true);
  expect(cacheReport.urls.some((u) => u.includes('/assets/gen/') && u.endsWith('.webp'))).toBe(true);

  // Kleinen Spielstand-Fortschritt erzeugen (Silo-Ausbau 50 -> 75), um Offline-Persistenz mitzutesten
  await page.locator('[data-hud="silo"]').click();
  await page.locator('#hud-modal [data-upgrade="silo"]').click();
  await expect(page.locator('[data-hud-silo]')).toHaveText('6/75');
  await page.locator('#hud-modal [data-hm-zu]').click();

  // 1b. Direkt nach dem 1. Start komplett offline neu laden (ohne vorherigen Online-Reload!)
  await page.context().setOffline(true);
  try {
    await page.reload({ waitUntil: 'domcontentloaded' });
    const laden = page.locator('#laden');
    await expect(laden).toHaveAttribute('data-sofort', '1', { timeout: 5000 });
    await expect(laden).toHaveClass(/sofort/);
    await expect(laden).toHaveClass(/bereit/);
    const hasController = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    expect(hasController).toBe(true);
    await expect(root).toHaveAttribute('data-bereit', '1');
    await expect(page.locator('#hud')).toBeVisible();
    await expect(page.locator('[data-hud-silo]')).toHaveText('6/75');
    await expect(page.locator('#bau-knopf')).toBeVisible();
  } finally {
    await page.context().setOffline(false);
  }

  expect(fehler).toEqual([]);
});
