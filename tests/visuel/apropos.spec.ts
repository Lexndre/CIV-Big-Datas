import { expect, test } from '@playwright/test';

for (const largeur of [1440, 360])
  test(`à ${largeur} px, le menu mène à « À propos » en deux clics au plus`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 800 });
    await page.goto('/');
    if (largeur < 861) await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('link', { name: 'À propos', exact: true }).click();
    await expect(page).toHaveURL('/a-propos');
    await expect(page.locator('#fiabilite article')).toHaveCount(4);
    await expect(page.locator('#fiabilite article').first()).toContainText('Vérifiée sur le terrain');
  });

test('chaque sujet renvoie à sa méthode', async ({ page }) => {
  await page.goto('/a-propos#sources');
  await page.getByRole('link', { name: 'La méthode en détail : Pharmacies' }).click();
  await expect(page).toHaveURL('/pharmacies#methode');
  await expect(page.locator('#methode')).toBeInViewport();
});
