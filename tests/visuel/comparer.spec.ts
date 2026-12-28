import { expect, test } from '@playwright/test';

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('du menu à deux villes, puis à deux autres', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/carte');
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Compare' }).click();
  await expect(page).toHaveURL('/comparer');
  await expect(page.getByText("Bouaké a 2,4 fois plus d'habitants que Yamoussoukro.")).toBeVisible();
  await page.getByLabel('Premier lieu').selectOption('Korhogo');
  await expect(page).toHaveURL('/comparer?a=korhogo&b=yamoussoukro');
  // Choisir le lieu d'en face échange les deux.
  await page.getByLabel('Premier lieu').selectOption('Yamoussoukro');
  await expect(page).toHaveURL('/comparer?a=yamoussoukro&b=korhogo');
  await expect(page.getByLabel('Deuxième lieu')).toHaveValue('korhogo');
  await expect(page.getByRole('row', { name: /^340.234 Habitants, avec les villages autour/ })).toBeVisible();
});

test('une fiche mène à la comparaison, qui ramène à la fiche', async ({ page }) => {
  for (const [fiche, url] of [['/carte/poro', '/comparer/regions?a=poro'], ['/villes/bouake', '/comparer/villes?a=bouake'], ['/abidjan/cocody', '/comparer/communes?a=cocody']] as const) {
    await page.goto(fiche);
    await page.getByRole('main').getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page).toHaveURL(url);
    await page.getByRole('main').getByRole('link', { name: /^Vois/ }).first().click();
    await expect(page).toHaveURL(fiche);
  }
});

test('une sorte de lieu inconnue mène aux villes ; un tableau sans chiffre disparaît', async ({ page }) => {
  await page.goto('/comparer/planetes');
  await expect(page).toHaveURL('/comparer/villes');
  await page.goto('/comparer/villes?a=duekoue&b=sinfra');
  await expect(page.getByRole('heading', { name: 'Population' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pharmacies et cars' })).toHaveCount(0);
  await expect(page.locator('main p').filter({ hasText: 'Pas de chiffre pour ces deux lieux' })).toContainText('Pharmacies au registre');
});

test('deux tableaux voisins finissent à la même hauteur', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/comparer/regions?a=poro&b=abidjan');
  const bas = await page.locator('main table').evaluateAll((t) => t.map((x) => Math.round(x.closest('section')!.getBoundingClientRect().bottom - x.getBoundingClientRect().bottom)));
  // Sous chaque tableau, seulement l'explication et les sources.
  expect(Math.max(...bas)).toBeLessThan(150);
});
