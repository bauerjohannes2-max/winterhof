// Bergbahn-Lieferungen (Stufe 9), Hof-Besucher-Angebote & Lichtstimmung (Baustein 16–18)
import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const fehler: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  page.on('pageerror', (e) => fehler.push(e.message));
  return fehler;
}

test('Lichtstimmung (Tag / Abend / Nacht) schaltet um und speichert ueber Reload', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');
  await expect(root).toHaveAttribute('data-licht', 'day');

  await page.locator('[data-hud="menue"]').click();
  const modal = page.locator('#hud-modal');
  await expect(modal).toBeVisible();

  await modal.locator('[data-lighting="dusk"]').click();
  await expect(root).toHaveAttribute('data-licht', 'dusk');

  await modal.locator('[data-lighting="night"]').click();
  await expect(root).toHaveAttribute('data-licht', 'night');

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  await expect(root).toHaveAttribute('data-licht', 'night');
  expect(fehler).toEqual([]);
});

test('Bergbahn-Lieferungen (Stufe 9): 6 Kisten fuellen, Bonus holen und Status ueber Reload behalten', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Stufe 9 + Lager vorbereiten -> beim Reload dockt die Bergbahn automatisch an
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.level = 9;
    s.xp = 6000;
    s.storage = { silo: 300, barn: 300 };
    s.gondola = null;
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
  });
  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Fuer jede erzeugte Kiste passende Ware ins Lager legen
  const crateInfo = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    for (const c of s.gondola?.crates || []) {
      s.inventory[c.item] = (s.inventory[c.item] ?? 0) + c.qty + 2;
    }
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
    return { count: s.gondola?.crates?.length ?? 0, coins: s.coins as number };
  });
  expect(crateInfo.count).toBe(6);

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');

  await page.locator('[data-hud="auftraege"]').click();
  const modal = page.locator('#hud-modal');
  await modal.locator('[data-hm-open="bergbahn"]').click();
  await expect(modal).toContainText('Geladen: 0 / 6 Kisten');

  for (let i = 0; i < 6; i++) {
    const btn = modal.locator(`[data-gondola-fill="${i}"]`);
    const box = (await btn.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await btn.click();
  }
  await expect(modal).toContainText('Geladen: 6 / 6 Kisten');
  const coinsAfterCrates = Number(await page.locator('[data-hud-coins]').textContent());
  expect(coinsAfterCrates).toBeGreaterThan(crateInfo.coins);

  await modal.locator('[data-gondola-launch]').click();
  await expect(modal).toContainText('Die Bergbahn fährt durchs Bergdorf');

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}'));
  expect(saved.gondola?.status).toBe('away');
  expect(saved.gondola?.deliveries).toBe(1);
  expect(fehler).toEqual([]);
});

test('Hof-Besucher-Angebot (villagerOffer) ueber Besucher-Chip annehmen', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  // Besucher-Chip ist im frischen Spielstart unsichtbar
  const besuchBtn = page.locator('[data-hud-besuch]');
  await expect(besuchBtn).toBeHidden();

  const startCoins = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.inventory.wheat = Math.max(5, s.inventory.wheat ?? 0);
    s.villagerOffer = { npc: 'hilde', item: 'wheat', qty: 2, coins: 25, xp: 8, expiresAt: Date.now() + 600_000 };
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
    return s.coins as number;
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  await expect(besuchBtn).toBeVisible();
  await besuchBtn.click();

  const modal = page.locator('#hud-modal');
  await expect(modal.locator('.hm-besuch')).toBeVisible();
  await modal.locator('[data-offer-accept]').click();

  await expect(modal.locator('.hm-besuch')).toHaveCount(0);
  await expect(besuchBtn).toBeHidden();
  await expect(page.locator('[data-hud-coins]')).toHaveText(String(startCoins + 25));
  expect(fehler).toEqual([]);
});
