import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 800 } });

async function remplir(page: Page, prix: string, endroit: string) {
  await page.getByLabel(/^Quoi/).selectOption({ label: 'Garba' });
  await page.getByLabel(/^Quel prix/).fill(prix);
  await page.getByLabel(/^Où/).selectOption({ label: 'Cocody' });
  await page.getByLabel(/^À quel endroit/).fill(endroit);
  await page.getByLabel(/^Chez qui/).selectOption({ label: 'Étal ou table' });
  await page.getByRole('button', { name: 'Garder ce prix' }).click();
}

test('je relève un prix, il reste après une fermeture, je le corrige et je l’envoie', async ({ page }) => {
  await page.goto('/releves/fiche');
  await page.getByRole('button', { name: 'Garder ce prix' }).click();
  await expect(page.getByLabel(/^Quoi/)).toBeFocused();
  await expect(page.locator('#fiche')).toContainText('Choisis ce que tu relèves.');

  await remplir(page, '500', "Marché d'Anono");
  await expect(page.locator('#fiche')).toContainText('Encore 4 vendeurs, dont un ailleurs');
  await expect(page.getByLabel(/^Quel prix/)).toBeFocused();
  await expect(page.getByLabel(/^Quel prix/)).toHaveValue('');
  await page.getByLabel(/^Quel prix/).fill('600');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '2 relevés dans ton téléphone' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: '2 relevés dans ton téléphone' })).toBeVisible();
  await expect(page.getByLabel(/^Où/)).toHaveValue('Cocody');
  await page.getByText('Voir et corriger').click();
  await page.getByRole('button', { name: /^Supprimer Garba, 600/ }).click();
  await expect(page.getByRole('heading', { name: '1 relevé dans ton téléphone' })).toBeVisible();
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.getByRole('heading', { name: '2 relevés dans ton téléphone' })).toBeVisible();

  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const fichier = await attente;
  expect(fichier.suggestedFilename()).toMatch(/^releves-\d{4}-\d\d-\d\d\.csv$/);
  expect(readFileSync(await fichier.path(), 'utf8').trim().split('\r\n')).toHaveLength(3);

  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await page.getByRole('button', { name: 'Oui, tout effacer' }).click();
  await expect(page.getByRole('heading', { name: 'Tes relevés' })).toBeVisible();
});

test('sans réseau, la fiche s’ouvre encore et garde un prix', async ({ page, context }) => {
  await page.goto('/releves');
  await page.getByRole('link', { name: 'Relever un prix' }).click();
  await expect(page.getByText('Prête pour le marché')).toBeVisible();
  await context.setOffline(true);
  await page.goto('/releves/fiche');
  await remplir(page, '500', "Marché d'Anono");
  await expect(page.getByRole('heading', { name: '1 relevé dans ton téléphone' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '1 relevé dans ton téléphone' })).toBeVisible();
  await expect(page.getByText('Prête pour le marché')).toBeVisible();
});

test('un lien règle la fiche, avec ou sans réseau', async ({ page, context }) => {
  await page.goto('/releves/fiche?produit=garba&commune=Abobo');
  await expect(page.getByLabel(/^Quoi/)).toHaveValue('garba');
  await expect(page.getByLabel(/^Où/)).toHaveValue('Abobo');
  await expect(page.getByText('Prête pour le marché')).toBeVisible();
  await context.setOffline(true);
  await page.goto('/releves/fiche?produit=garba&commune=Yopougon');
  await expect(page.getByLabel(/^Où/)).toHaveValue('Yopougon');
  await page.goto('/releves/fiche?produit=nimporte&commune=Paris');
  await expect(page.getByLabel(/^Quoi/)).toHaveValue('');
  await expect(page.getByLabel(/^Où/)).toHaveValue('');
});
