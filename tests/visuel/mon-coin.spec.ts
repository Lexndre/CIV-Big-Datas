import { expect, test } from '@playwright/test';

test('chez toi : on le choisit une fois, tout le site s’ouvre dessus, et on l’efface', async ({ page }) => {
  await page.goto('/');
  const coin = page.locator('#ton-coin');
  await coin.getByLabel('Tu habites où').selectOption({ label: 'Gbêkê (Bouaké)' });
  await expect(coin.getByRole('link', { name: 'Gbêkê en chiffres' })).toHaveAttribute('href', '/carte/gbeke');
  expect(page.url()).not.toContain('gbeke');

  for (const [chemin, bloc, attendu] of [
    ['/education#region', '#region select', 'gbeke'],
    ['/education', 'main', 'Bouaké'],
    ['/entreprises', '#region select', 'gbeke'],
    ['/population', '#region select', 'gbeke'],
    ['/prix', '#villes select >> nth=0', 'bouake'],
  ] as const) {
    await page.goto(chemin);
    if (bloc === 'main') await expect(page.locator(bloc)).toContainText(attendu);
    else await expect(page.locator(bloc)).toHaveValue(attendu);
  }
  await page.goto('/logement');
  await expect(page.locator('#foyers button[aria-pressed=true]', { hasText: 'Vallée du Bandama' })).toBeVisible();

  // Un lien qu'on reçoit garde son lieu à lui.
  await page.goto('/education?region=poro');
  await expect(page.locator('#region select')).toHaveValue('poro');

  await page.goto('/carte');
  await expect(page.locator('main').getByRole('heading', { name: 'Gbêkê' })).toBeVisible();

  await page.goto('/carte/gbeke');
  const bouton = page.getByRole('button', { name: "C'est chez moi" });
  await expect(bouton).toHaveAttribute('aria-pressed', 'true');
  await bouton.click();
  await expect(bouton).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => localStorage.getItem('statsci-chez-toi'))).toBeNull();
});

test('chez toi dans une commune : la carte, la comparaison et les fiches', async ({ page }) => {
  await page.goto('/abidjan/cocody');
  await page.getByRole('button', { name: "C'est chez moi" }).click();
  await page.goto('/quartier');
  await expect(page.locator('#a-pied select').first()).toHaveValue('Cocody');
  await page.goto('/abidjan');
  await expect(page.getByLabel('Ou choisis une commune')).toHaveValue('commune-cocody');
  await page.goto('/comparer');
  await expect(page.getByLabel('Premier lieu')).toHaveValue('cocody');
  await page.goto('/releves/fiche');
  await expect(page.locator('select[name=commune]')).toHaveValue('Cocody');
  await page.goto('/');
  await page.getByRole('button', { name: 'Oublie' }).click();
  await expect(page.locator('#ton-coin')).toContainText('Ton choix reste dans cet appareil');
});
