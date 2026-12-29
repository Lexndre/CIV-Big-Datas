import { expect, test, type Page } from '@playwright/test';

/** Distance entre l'avant du gbaka et le rond de l'arrêt. */
const ecart = (page: Page, arret: string) =>
  page.evaluate((nom) => {
    const gbaka = document.querySelector('[data-gbaka] svg')!.getBoundingClientRect();
    const bouton = [...document.querySelectorAll('header button')].find((b) => b.textContent === nom)!.getBoundingClientRect();
    return bouton.x + bouton.width / 2 - (gbaka.x + gbaka.width / 2);
  }, arret);

test('le gbaka du menu roule vers l’arrêt choisi et y reste', async ({ page }) => {
  await page.goto('/');
  const depart = await ecart(page, 'Papiers et droits');
  await page.getByRole('button', { name: 'Papiers et droits' }).click();
  // Il roule : on le voit en chemin avant de le voir arrivé.
  await expect.poll(async () => { const e = await ecart(page, 'Papiers et droits'); return e > 60 && e < depart - 60; }, { intervals: [30] }).toBe(true);
  await expect.poll(() => ecart(page, 'Papiers et droits')).toBeCloseTo(31, 0);
  await page.getByRole('link', { name: 'Papiers', exact: true }).first().click();
  await expect(page).toHaveURL('/demarches');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await ecart(page, 'Papiers et droits')).toBeCloseTo(31, 0);
});

test('mouvement réduit : le gbaka est déjà arrivé, et la page ne s’élargit jamais', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Culture et sorties' }).click();
  await expect(page.locator('[data-gbaka="5"]')).toBeAttached();
  expect(await ecart(page, 'Culture et sorties')).toBeCloseTo(31, 0);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
});
