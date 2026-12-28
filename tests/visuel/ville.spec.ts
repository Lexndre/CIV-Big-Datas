import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('de la région à la ville, puis à un quartier et à un lieu', async ({ page }) => {
  await page.goto('/carte/gbeke');
  await page.getByRole('link', { name: 'Entre dans Bouaké, quartier par quartier' }).click();
  await expect(page).toHaveURL('/villes/bouake');
  await expect(page.getByRole('heading', { level: 1, name: 'Bouaké' })).toBeVisible();
  await page.getByRole('button', { name: /^Quartiers \d/ }).click();
  await page.getByRole('searchbox').fill('commerce');
  await page.getByRole('link', { name: 'Commerce', exact: true }).click();
  await expect(page).toHaveURL('/villes/bouake#q-commerce');
  await expect(page.getByText(/au milieu de 4 lieux qui portent son nom/)).toBeVisible();
  await page.getByRole('button', { name: 'Reviens à la liste' }).click();
  await page.getByRole('button', { name: 'Reviens au choix' }).click();
  await page.getByRole('button', { name: /^Santé \d/ }).click();
  await page.getByRole('link', { name: /^CHU de Bouaké/ }).click();
  await expect(page.locator('[data-service=chu]')).toHaveCount(1);
});

test('vue en entier, la ville montre d’abord ses quartiers ; une famille ajoute ses dessins', async ({ page }) => {
  await page.goto('/villes/bouake');
  const carte = page.getByRole('img', { name: /^Carte des quartiers de Bouaké/ });
  await expect(carte.getByText('Koko', { exact: true })).toBeVisible();
  await expect(carte.getByText('Commerce', { exact: true })).toBeVisible();
  await expect(carte.locator('[data-service]')).toHaveCount(0);
  await page.getByRole('button', { name: /^Mairies \d/ }).click();
  await expect(carte.locator('[data-service=mairie]').first()).toBeVisible();
  await expect(carte.locator('[data-service=commissariat]')).toHaveCount(0);
});

test('le chiffre comparé reste dans l’adresse quand on choisit un quartier', async ({ page }) => {
  await page.goto('/villes/bouake?chiffre=riz-local');
  await expect(page.getByRole('button', { name: /^Riz local/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Bœuf/ }).click();
  await expect(page).toHaveURL('/villes/bouake?chiffre=boeuf');
  await page.getByRole('link', { name: 'Ahougnansou' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Ahougnansou' })).toBeInViewport();
});

test('la carte et le panneau ont la même hauteur, une ville inconnue mène à la carte du pays', async ({ page }) => {
  await page.goto('/villes/bouake');
  const [carte, panneau] = [0, 1].map((i) => page.getByLabel('Carte et lieux').locator('> div').nth(i));
  expect((await panneau!.boundingBox())!.height).toBeCloseTo((await carte!.boundingBox())!.height, 0);
  await page.goto('/villes/paris');
  await expect(page).toHaveURL('/carte');
});

test('d’une ville à l’autre, chacune avec ses quartiers nommés dès la première vue', async ({ page }) => {
  await page.goto('/villes/bouake');
  await page.getByLabel('Change de ville').selectOption('Yamoussoukro');
  await expect(page).toHaveURL('/villes/yamoussoukro');
  const carte = page.getByRole('img', { name: /^Carte des quartiers de Yamoussoukro/ });
  for (const nom of ['Habitat', 'Morofé', 'Dioulabougou']) await expect(carte.getByText(nom, { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Sinzibo', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Sinzibo' })).toBeInViewport();
  await page.getByRole('link', { name: 'Tout le district' }).click();
  await expect(page).toHaveURL('/carte/yamoussoukro');
  await expect(page.getByRole('link', { name: 'Entre dans Yamoussoukro, quartier par quartier' })).toBeVisible();
});

test('à 360 px, les tableaux dépliés restent dans leur caisse', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const chemin of ['/villes/yamoussoukro', '/carte/poro']) {
    await page.goto(chemin);
    await page.locator('#statistiques summary').first().waitFor();
    const depassent = await page.evaluate(() => {
      for (const d of document.querySelectorAll('details')) d.open = true;
      return [...document.querySelectorAll('main article table')].filter((t) => t.getBoundingClientRect().right > t.closest('article')!.getBoundingClientRect().right).length;
    });
    expect(depassent, chemin).toBe(0);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), chemin).toBeLessThanOrEqual(360);
  }
});
