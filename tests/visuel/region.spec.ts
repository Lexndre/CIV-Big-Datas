import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('de la carte à la fiche d’une région, puis à une autre', async ({ page }) => {
  await page.goto('/carte?lieu=gbeke');
  await page.getByRole('link', { name: 'Ouvre la fiche complète' }).click();
  await expect(page).toHaveURL('/carte/gbeke');
  await expect(page.getByRole('heading', { level: 1, name: 'Gbêkê' })).toBeVisible();
  await expect(page.locator('[data-foyer=gbeke]')).toHaveCount(1);
  await page.getByRole('button', { name: /^Bac/ }).click();
  await page.getByLabel('Change de région').selectOption('Poro');
  // Le chiffre comparé reste le même.
  await expect(page).toHaveURL('/carte/poro?chiffre=bac');
  await expect(page.getByRole('heading', { level: 3, name: 'Qui a réussi le bac' })).toBeVisible();
  await expect(page.locator('[data-foyer=poro]')).toHaveCount(1);
});

test('un département montre ses sous-préfectures et ses hôpitaux', async ({ page }) => {
  await page.goto('/carte/tonkpi');
  await page.getByRole('button', { name: /^Danané \d/ }).click();
  await expect(page).toHaveURL('/carte/tonkpi?departement=danane');
  const panneau = page.getByLabel('Carte et lieux');
  await expect(panneau.getByRole('heading', { level: 2, name: 'Danané' })).toBeVisible();
  await expect(panneau).toContainText('Hôpital général de Danané');
  await expect(panneau).not.toContainText('CHR de Man');
  await page.getByRole('button', { name: 'Reviens à toute la région' }).click();
  await expect(page).toHaveURL('/carte/tonkpi');
});

test('sur la carte, on touche un département, ou la région voisine', async ({ page }) => {
  await page.goto('/carte/gbeke');
  const carte = page.getByRole('img', { name: 'Carte de la région Gbêkê' });
  await carte.getByText('Sakassou', { exact: true }).click({ force: true });
  await expect(page).toHaveURL('/carte/gbeke?departement=sakassou');
  await carte.getByText('Bélier', { exact: true }).click({ force: true });
  await expect(page).toHaveURL('/carte/belier');
});

test('Abidjan renvoie à sa carte, une région inconnue à celle du pays', async ({ page }) => {
  await page.goto('/carte/abidjan');
  await page.getByRole('link', { name: "ouvre la carte d'Abidjan" }).click();
  await expect(page).toHaveURL('/abidjan');
  await page.goto('/carte/paris');
  await expect(page).toHaveURL('/carte');
});

test('la recherche ouvre la fiche, le catalogue le bon graphique', async ({ page }) => {
  await page.goto('/carte');
  await page.getByRole('link', { name: 'Cherche' }).or(page.getByRole('button', { name: 'Cherche' })).first().click();
  await page.getByRole('searchbox').or(page.getByRole('combobox')).first().fill('gbêkê');
  await page.getByRole('link', { name: /^Gbêkê/ }).first().click();
  await expect(page).toHaveURL('/carte/gbeke');
  await page.goto('/carte/gbeke?chiffre=par-pharmacie#statistiques');
  await expect(page.getByRole('heading', { level: 3, name: 'Combien de gens pour une pharmacie' })).toBeInViewport();
});

for (const largeur of [360, 768, 1280])
  test(`sans défilement de côté, à ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const adresse of ['gbeke', 'abidjan', 'belier?chiffre=bac', 'agneby-tiassa?departement=tiassale']) {
      await page.goto(`/carte/${adresse}`);
      await expect(page.locator('#statistiques')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
  });
