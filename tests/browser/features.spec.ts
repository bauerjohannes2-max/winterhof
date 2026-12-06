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

test('Sternsee-Eisfischen (Stufe 13): Koeder auswerfen, Fang mit Schatz einholen & Eisloch bohren', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  const startCoins = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.level = 13;
    s.xp = 15000;
    s.storage = { silo: 300, barn: 300 };
    s.inventory.wheat = 10;
    s.inventory.egg = 5;
    s.inventory.ice_auger = 1;
    s.fishing = {
      unlockedSpots: 2,
      spots: [
        { id: 1, status: 'ready', readyAt: Date.now() - 5000, catchItem: 'carp_gold', treasure: { kind: 'lost_gift', coins: 90, xp: 30, item: 'shingle' } },
        { id: 2, status: 'idle', readyAt: 0, catchItem: null, treasure: null }
      ],
      totalCaught: 0,
      treasuresFound: 0
    };
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
    return s.coins as number;
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');

  await page.locator('[data-hud="auftraege"]').click();
  const modal = page.locator('#hud-modal');
  await modal.locator('[data-hm-open="sternsee"]').click();
  await expect(modal).toContainText('Goldkarpfen');
  await expect(modal).toContainText('Verlorenes Geschenk');

  // 1. Fang + Schatz einholen
  const collectBtn = modal.locator('[data-fish-collect="1"]');
  expect((await collectBtn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await collectBtn.click();
  await expect(modal).toContainText('Gefangen: 1 · Schätze: 1');
  await expect(page.locator('[data-hud-coins]')).toHaveText(String(startCoins + 90));

  // 2. Koeder auf Eisloch 2 auswerfen
  await modal.locator('[data-fish-cast="2"]').click();
  await expect(modal).toContainText('Angel hängt im Eiswasser');

  // 3. Neues Eisloch #3 mit Eisbohrer oeffnen
  await modal.locator('[data-fish-unlock]').click();
  await expect(modal).toContainText('Eisloch #3');

  // 4. Reload bestaetigt Persistenz
  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}'));
  expect(saved.fishing?.unlockedSpots).toBe(3);
  expect(saved.fishing?.totalCaught).toBe(1);
  expect(saved.inventory?.carp_gold).toBe(1);
  expect(fehler).toEqual([]);
});

test('Schneestollen (Stufe 16): Funde ausladen, neue Lore schicken & ueber Reload behalten', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.level = 16;
    s.xp = 45000;
    s.storage = { silo: 300, barn: 300 };
    s.inventory.pickaxe = 2;
    s.inventory.mine_lamp = 1;
    s.mine = {
      status: 'ready',
      readyAt: Date.now() - 5000,
      pendingLoot: { coal: 2, rock_crystal: 1, gold_ore: 1 },
      tripsCompleted: 0,
      totalFinds: 0
    };
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');

  await page.locator('[data-hud="auftraege"]').click();
  const modal = page.locator('#hud-modal');
  await modal.locator('[data-hm-open="stollen"]').click();
  await expect(modal).toContainText('Lore ist zurückgekehrt!');
  await expect(modal).toContainText('Alpengold');

  const collectBtn = modal.locator('[data-mine-collect]');
  expect((await collectBtn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await collectBtn.click();
  await expect(modal).toContainText('Fahrten: 1 · Funde gesamt: 4');

  const startBtn = modal.locator('[data-mine-start]');
  expect((await startBtn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await startBtn.click();
  await expect(modal).toContainText('Lore fährt durch den Schneestollen');

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}'));
  expect(saved.mine?.status).toBe('mining');
  expect(saved.mine?.tripsCompleted).toBe(1);
  expect(saved.inventory?.coal).toBe(2);
  expect(saved.inventory?.gold_ore).toBe(1);
  expect(fehler).toEqual([]);
});

test('Weihnachtsmarkt-Fest (Stufe 20): Tabs einzeilig, Aufgabe liefern & Fest-Deko einloesen ueber Reload', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}');
    s.level = 20;
    s.xp = 94000;
    s.storage = { silo: 400, barn: 400 };
    s.inventory.wheat = 20;
    s.inventory.berries = 20;
    s.festival = {
      cycleIndex: 1,
      cycleStartedAt: Date.now() - 3600_000,
      status: 'active',
      stars: 4,
      cycleStars: 4,
      totalStars: 4,
      tasksDone: 0,
      tasks: [
        { id: 'ft_e2e_1', booth: 'gluhwein', lines: [{ item: 'wheat', qty: 3 }], stars: 3, coins: 24, xp: 15, availableAt: Date.now() - 1000 },
        { id: 'ft_e2e_2', booth: 'lebkuchen', lines: [{ item: 'berries', qty: 3 }], stars: 2, coins: 22, xp: 14, availableAt: Date.now() - 1000 },
        { id: 'ft_e2e_3', booth: 'spielzeug', lines: [{ item: 'cinnamon', qty: 9 }], stars: 5, coins: 40, xp: 25, availableAt: Date.now() - 1000 },
        { id: 'ft_e2e_4', booth: 'sterne', lines: [{ item: 'spices', qty: 9 }], stars: 5, coins: 44, xp: 28, availableAt: Date.now() - 1000 }
      ],
      claimedRewards: []
    };
    localStorage.setItem('winterhof_save_v8', JSON.stringify(s));
  });

  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');

  await page.locator('[data-hud="auftraege"]').click();
  const modal = page.locator('#hud-modal');
  await modal.locator('[data-hm-open="fest"]').click();
  await expect(modal).toContainText('Fest-Sterne: 4 · Aufgaben: 0');

  // Kopfzeile und alle 6 Tabs bleiben auf Desktop & Handy-Quer einzeilig und unbeschnitten
  const headWrap = await modal.locator('.hm-kopf').evaluate((el) => el.getBoundingClientRect().height);
  expect(headWrap).toBeLessThan(65);
  const tabRects = await modal.locator('.hm-tabs .bd-tab').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  expect(new Set(tabRects.map((t) => Math.round(t))).size).toBe(1);
  const tabsOverflow = await modal.locator('.hm-tabs').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(tabsOverflow).toBeLessThanOrEqual(2);
  await expect(modal.locator('.hm-tabs [data-hm-open="fest"] .hm-tab-dot')).toHaveText('2');

  // Aufgabe liefern (+3 Sterne -> 7 Sterne)
  const doBtn = modal.locator('[data-fest-do="ft_e2e_1"]');
  expect((await doBtn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await doBtn.click();
  await expect(modal).toContainText('Fest-Sterne: 7 · Aufgaben: 1');

  // 6-Sterne-Marktbude einloesen -> landet im Bau-Lager (1 Stern uebrig)
  const claimBtn = modal.locator('[data-fest-claim="fest_market_stall"]');
  expect((await claimBtn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await claimBtn.click();
  await expect(modal).toContainText('Fest-Sterne: 1 · Aufgaben: 1');
  await expect(modal).toContainText('(Im Besitz)');

  // Reload bestaetigt Persistenz
  await page.reload();
  await expect(root).toHaveAttribute('data-bereit', '1');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('winterhof_save_v8') || '{}'));
  expect(saved.festival?.stars).toBe(1);
  expect(saved.festival?.tasksDone).toBe(1);
  expect(saved.storedDecos?.market_stall).toBe(1);
  expect(fehler).toEqual([]);
});
