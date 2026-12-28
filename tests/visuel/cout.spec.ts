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
