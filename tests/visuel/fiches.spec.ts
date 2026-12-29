import { expect, test } from '@playwright/test';

test('je cherche un plat dans la liste, je lis sa fiche, je passe à la voisine et je reviens', async ({ page }) => {
  await page.goto('/manger#plats-du-pays');
  const liste = page.locator('#plats-du-pays');
  await expect(liste).toContainText('17 fiches');
  await liste.getByRole('searchbox').fill('manioc fermenté');
  await liste.getByRole('link', { name: /^Attiéké/ }).click();
  await expect(page).toHaveURL('/manger/attieke');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Attiéké');
  await expect(page.locator('#essentiel')).toContainText(/De quoi c’est fait\s*Du manioc/);
  // Le menu sait dans quelle famille on est.
  await expect(page.locator('header').getByRole('button', { name: 'Argent et courses' })).toHaveAttribute('aria-current', 'true');
  await page.getByRole('navigation', { name: 'À voir aussi' }).getByRole('link', { name: /^Attoukpou/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Attoukpou');
  await page.getByRole('link', { name: 'Tous les plats' }).click();
  await expect(page.locator('#plats-du-pays')).toBeInViewport();
});

test("une fiche dit n.d. quand on ne sait pas, et une fiche qui n'existe pas mène à la liste", async ({ page }) => {
  await page.goto('/metiers/garba');
  await expect(page.locator('#essentiel')).toContainText(/Les études\s*n\.d\./);
  await page.goto('/metiers/boutique');
  await expect(page).toHaveURL('/metiers#fiches');
  await expect(page.locator('#fiches')).toContainText('12 fiches');
});
