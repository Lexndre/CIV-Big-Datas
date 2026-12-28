import { expect, test } from '@playwright/test';

test('« Coût de la vie » compte le mois avec le prix du visiteur', async ({ page }) => {
  await page.goto('/cout-de-la-vie');
  const mois = page.locator('#mois');
  await expect(mois).toContainText(/22\s000\sF/);
  await mois.getByLabel('Prix du plat').fill('500');
  await mois.getByLabel('Plats par jour').fill('2');
  await mois.getByLabel('Jours par mois').fill('30');
  await expect(mois).toContainText(/30\s000\sF/);
  await expect(mois).toContainText(/40\s%/);
  await mois.getByLabel('Prix du plat').fill('');
  await expect(mois.locator('strong').first()).toHaveText(/^0\sF$/);
});

test('un plat sans prix écrit n.d. et mène à la fiche, déjà réglée', async ({ page }) => {
  await page.goto('/cout-de-la-vie');
  const placali = page.locator('#placali');
  await expect(placali.getByText('n.d.', { exact: true })).toHaveCount(2);
  await placali.getByRole('link', { name: /Noter un prix/ }).click();
  await expect(page).toHaveURL(/\/releves\/fiche\?produit=placali/);
  await expect(page.getByText('Avec sa sauce, sans viande ni poisson en plus').first()).toBeVisible();
});

test('les petites dépenses s\'ajoutent sur un mois', async ({ page }) => {
  await page.goto('/cout-de-la-vie#petites');
  const bloc = page.locator('#petit-a-petit');
  await expect(bloc.locator('strong').first()).toHaveText(/^7\s890\sF$/);
  for (const [nom, n] of [["Sachets d'eau", '0'], ['Savons', '0'], ['Lessive', '0'], ['Téléphone', '0'], ['Couches', '5']] as const) await bloc.getByLabel(nom).fill(n);
  await expect(bloc.locator('strong').first()).toHaveText(/^16\s650\sF$/);
  await expect(page.locator('#sachet')).toContainText(/400 fois/);
});

test('la coiffure se compte sur un an, et quatre salons ne suffisent pas', async ({ page }) => {
  await page.goto('/cout-de-la-vie#services');
  const total = page.locator('#coiffure strong').first();
  await expect(total).toHaveText(/^48\s000\sF$/);
  await page.locator('#coiffure').getByLabel('Personnes').fill('3');
  await expect(total).toHaveText(/^144\s000\sF$/);
  await page.locator('#coiffure').getByLabel('Prix de la coiffure').fill('');
  await expect(total).toHaveText(/^0\sF$/);
  await expect(page.locator('#coupe-homme')).toContainText(/Yopougon4 salons, il en faut 5n\.d\./);
  await page.locator('#charge').getByRole('link', { name: /Noter un prix/ }).click();
  await expect(page).toHaveURL(/produit=charge/);
});
