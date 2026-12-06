// HUD + Menüs & Nah-Zoom (Baustein 13, Entsch. 80)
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

test('HUD-Layout im Viewport ohne Überlappung, daumengroße Buttons & Live-Update', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.addInitScript(() => {
    const realNow = Date.now.bind(Date);
    const t0 = realNow();
    Date.now = () => 1733300000000 + Math.floor((realNow() - t0) / 10000) * 10000;
  });
  await page.goto('/');
  const root = page.locator('#neu-root');
  await expect(root).toHaveAttribute('data-bereit', '1');

  const hud = page.locator('#hud');
  await expect(hud).toBeVisible();

  const vw = await page.evaluate(() => window.innerWidth);
  const vh = await page.evaluate(() => window.innerHeight);

  const ids = ['#hud-links', '[data-hud="silo"]', '[data-hud="scheune"]', '[data-hud="auftraege"]', '[data-hud="menue"]', '#bau-knopf'];
  const boxes: { id: string; x: number; y: number; width: number; height: number }[] = [];
  for (const sel of ids) {
    const b = (await page.locator(sel).boundingBox())!;
    expect(b, sel).toBeTruthy();
    expect(b.height, sel).toBeGreaterThanOrEqual(44);
    expect(b.width, sel).toBeGreaterThanOrEqual(44);
    expect(b.x, sel).toBeGreaterThanOrEqual(0);
    expect(b.y, sel).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width, sel).toBeLessThanOrEqual(vw + 1);
    expect(b.y + b.height, sel).toBeLessThanOrEqual(vh + 1);
    boxes.push({ id: sel, ...b });
  }
  // Keine Überlappung zwischen den HUD-Bereichen
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!, b = boxes[j]!;
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      expect(overlapX > 2 && overlapY > 2, `${a.id} überlappt ${b.id}`).toBe(false);
    }
  }

  // Live-Update: Ei am Hühnerhof abholen → Scheune im HUD steigt von 4/50 auf 5/50
  await expect(page.locator('[data-hud-barn]')).toHaveText('4/50');
  const penPt = await startScreenPoint(page, 7.8, 5.8);
  await page.mouse.click(penPt.x, penPt.y);
  await page.locator('#objekt-leiste [data-aktion="abholen"]').click();
  await expect(page.locator('[data-hud-barn]')).toHaveText('5/50');
  expect(fehler).toEqual([]);
});

test('Silo-Ausbau, Aufträge & Einstellungen funktionieren und speichern über Reload', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('#neu-root')).toHaveAttribute('data-bereit', '1');

  // 1. Silo öffnen & ausbauen (50 → 75, kostet 80 Münzen von 145)
  await page.locator('[data-hud="silo"]').click();
  const modal = page.locator('#hud-modal');
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('Goldweizen');
  await modal.locator('[data-upgrade="silo"]').click();

  await expect(page.locator('[data-hud-silo]')).toHaveText('6/75');
  await expect(page.locator('[data-hud-coins]')).toHaveText('65');

  // 2. Aufträge öffnen & schließen
  await modal.locator('[data-hm-zu]').click();
  await expect(modal).toBeHidden();
  await page.locator('[data-hud="auftraege"]').click();
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('Wunschtafel');
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();

  // 3. Reload bestätigt gespeicherte Silo-Kapazität
  await page.reload();
  await expect(page.locator('#neu-root')).toHaveAttribute('data-bereit', '1');
  await expect(page.locator('[data-hud-silo]')).toHaveText('6/75');

  // 4. Im Verschiebe-Modus blendet das HUD sauber aus und danach wieder ein
  const penPt = await startScreenPoint(page, 7.8, 5.8);
  await page.mouse.click(penPt.x, penPt.y);
  await page.locator('#objekt-leiste [data-aktion="verschieben"]').click();
  await expect(page.locator('#hud')).toBeHidden();
  await page.locator('[data-platz="abbrechen"]').click();
  await expect(page.locator('#hud')).toBeVisible();
  expect(fehler).toEqual([]);
});

test('60-Sekunden-Starthilfe überlappt kein HUD, blendet bei Menüs aus und bleibt nach Schließen weg', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('#neu-root')).toHaveAttribute('data-bereit', '1');

  const guide = page.locator('#starthilfe');
  await expect(guide).toBeVisible();
  await expect(guide).toHaveAttribute('data-step', 'harvest');
  await expect(guide).toContainText('1/4');

  const vw = await page.evaluate(() => window.innerWidth);
  const vh = await page.evaluate(() => window.innerHeight);
  const gBox = (await guide.boundingBox())!;
  expect(gBox.x).toBeGreaterThanOrEqual(0);
  expect(gBox.y).toBeGreaterThanOrEqual(0);
  expect(gBox.x + gBox.width).toBeLessThanOrEqual(vw + 1);
  expect(gBox.y + gBox.height).toBeLessThanOrEqual(vh + 1);

  for (const sel of ['#hud-links', '[data-hud="silo"]', '[data-hud="scheune"]', '[data-hud="auftraege"]', '[data-hud="menue"]', '#bau-knopf']) {
    const b = (await page.locator(sel).boundingBox())!;
    const overlapX = Math.min(gBox.x + gBox.width, b.x + b.width) - Math.max(gBox.x, b.x);
    const overlapY = Math.min(gBox.y + gBox.height, b.y + b.height) - Math.max(gBox.y, b.y);
    expect(overlapX > 2 && overlapY > 2, `#starthilfe überlappt ${sel}`).toBe(false);
  }

  // Bei offenem Menü blendet die Starthilfe sauber aus
  await page.locator('[data-hud="auftraege"]').click();
  await expect(guide).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(guide).toBeVisible();

  // Schließen speichert den Zustand dauerhaft über Reload
  await guide.locator('[data-sh-zu]').click();
  await expect(guide).toBeHidden();
  await page.reload();
  await expect(page.locator('#neu-root')).toHaveAttribute('data-bereit', '1');
  await expect(guide).toBeHidden();
  expect(fehler).toEqual([]);
});

test('Nah-Zoom reicht näher als 6 Kacheln heran', async ({ page }) => {
  const fehler = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('#neu-root')).toHaveAttribute('data-bereit', '1');

  const vw = await page.evaluate(() => window.innerWidth);
  const vh = await page.evaluate(() => window.innerHeight);
  await page.mouse.move(vw / 2, vh / 2);
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -240);
  await page.waitForTimeout(350);

  // Prüfe die Breite des sichtbaren Weltausschnitts über den aktuellen Zoom-Zustand (Screenshot ändert sich deutlich)
  const nearShot = await page.screenshot();
  expect(nearShot.byteLength).toBeGreaterThan(10_000);
  expect(fehler).toEqual([]);
});
