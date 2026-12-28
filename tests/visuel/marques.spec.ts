import { expect, test } from '@playwright/test';

test('« Nos relevés » explique les deux marques, sans inventer de prix', async ({ page }) => {
  await page.goto('/releves');
  const bloc = page.locator('#marques');
  await expect(bloc.getByText('Notre calcul', { exact: true })).toBeVisible();
  await expect(bloc.getByText('Notre relevé', { exact: true })).toBeVisible();
  await expect(bloc.locator('li').nth(1)).toContainText('Le prix du milieu de');
});

for (const [chemin, bloc] of [
  ['/population', '#region'],
  ['/population', '#annee'],
  ['/education', '#region'],
  ['/telephone', '#usages'],
  ['/vie-publique', '#presidentielles'],
  ['/agriculture', '#culture'],
  ['/pharmacies', '#habitants-par-pharmacie'],
  ['/abidjan/abobo', '#densite'],
] as const)
  test(`${chemin}${bloc} porte la marque`, async ({ page }) => {
    await page.goto(chemin);
    await expect(page.locator(bloc).getByText('Notre calcul', { exact: true })).toBeVisible();
  });

test("la marque suit le chiffre, pas la caisse", async ({ page }) => {
  await page.goto('/agriculture?culture=hevea');
  await expect(page.locator('#culture')).toContainText('Place dans le monde');
  await expect(page.locator('#culture').getByText('Notre calcul', { exact: true })).toHaveCount(0);
});

test('le catalogue se filtre par « Notre calcul »', async ({ page }) => {
  await page.goto('/donnees');
  await page.getByLabel('Sorte').selectOption('Notre calcul');
  const lignes = page.locator('#catalogue tbody tr');
  await expect(lignes.first()).toBeVisible();
  await expect(lignes.getByText('Notre calcul', { exact: true })).toHaveCount(await lignes.count());
});
