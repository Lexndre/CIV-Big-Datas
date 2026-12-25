import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('de la carte à la page d’une commune, puis à une autre', async ({ page }) => {
  await page.goto('/abidjan#commune-cocody');
  await page.getByRole('link', { name: 'Ouvre la page de la commune' }).click();
  await expect(page).toHaveURL('/abidjan/cocody');
  await expect(page.getByRole('heading', { level: 1, name: 'Cocody' })).toBeVisible();
  await expect(page.locator('[data-choisie=Cocody]')).toHaveCount(1);
  await expect(page.locator('#pharmacies')).toContainText('176');
  await page.getByLabel('Change de commune').selectOption('Port-Bouët');
  await expect(page).toHaveURL('/abidjan/port-bouet');
  await expect(page.locator('[data-choisie="Port-Bouët"]')).toHaveCount(1);
});

test('un lieu de la liste s’ouvre sur la carte de la page', async ({ page }) => {
  await page.goto('/abidjan/yopougon');
  await page.getByRole('button', { name: /^Pharmacies \d/ }).click();
  await page.getByRole('searchbox').fill('siporex');
  await page.getByRole('link', { name: 'Pharmacie Siporex' }).click();
  await expect(page).toHaveURL('/abidjan/yopougon#n768587666');
  const titre = page.getByRole('heading', { level: 2, name: 'Pharmacie Siporex' });
  await expect(titre).toBeInViewport();
  await page.getByRole('button', { name: 'Reviens à la liste' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Pharmacies/ })).toBeVisible();
  await page.getByRole('button', { name: 'Reviens au choix' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Que cherches-tu ici ?' })).toBeVisible();
});

test('un lieu d’une autre commune ouvre la bonne page', async ({ page }) => {
  await page.goto('/abidjan/cocody#n768587666');
  await expect(page).toHaveURL('/abidjan/yopougon#n768587666');
  await expect(page.getByRole('heading', { level: 1, name: 'Yopougon' })).toBeVisible();
});

test('le catalogue mène au chiffre d’une commune, une commune inconnue à la carte', async ({ page }) => {
  await page.goto('/donnees');
  await page.getByRole('searchbox').fill('habitants par km² koumassi rang');
  await page.locator('tbody tr').getByRole('link').first().click();
  await expect(page).toHaveURL('/abidjan/koumassi#densite');
  await expect(page.locator('#densite')).toBeInViewport();
  await page.goto('/abidjan/paris');
  await expect(page).toHaveURL('/abidjan');
});

test('la carte et le panneau ont la même hauteur, dans la liste comme dans une fiche', async ({ page }) => {
  await page.goto('/abidjan/cocody');
  const [carte, panneau] = [0, 1].map((i) => page.getByLabel('Carte et lieux').locator('> div').nth(i));
  const pareil = async () => expect((await panneau!.boundingBox())!.height).toBeCloseTo((await carte!.boundingBox())!.height, 0);
  await pareil();
  await page.getByRole('button', { name: /^Quartiers \d/ }).click();
  await pareil();
  await page.getByRole('link', { name: 'Angré', exact: true }).click();
  await pareil();
});

test('un seul graphique, au choix', async ({ page }) => {
  await page.goto('/abidjan/songon');
  await expect(page.getByRole('img', { name: /^Graphique/ })).toHaveCount(1);
  await page.getByRole('button', { name: /^Habitants par km²/ }).click();
  await expect(page.getByText('12,7 fois moins')).toBeVisible();
  // Une valeur inventée le dit dans sa ligne et sous son graphique.
  const bac = page.getByRole('button', { name: /^Réussite au bac/ });
  await expect(bac).toContainText('Exemple');
  await bac.click();
  await expect(page.getByText(/^Exemple\. Ces valeurs sont inventées/)).toBeVisible();
  await expect(page.getByRole('img', { name: /^Graphique/ })).toHaveCount(1);
});

test('sur téléphone, le graphique s’ouvre juste sous son thème', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/abidjan/cocody');
  const bac = page.getByRole('button', { name: /^Réussite au bac/ });
  await bac.click();
  const [ligne, graphique] = [(await bac.boundingBox())!, (await page.getByRole('img', { name: /^Graphique/ }).boundingBox())!];
  expect(graphique.y - (ligne.y + ligne.height)).toBeGreaterThan(0);
  expect(graphique.y - (ligne.y + ligne.height)).toBeLessThan(200);
});
