import { expect, test } from '@playwright/test';

test('la tontine, le mariage et la rentrée se calculent', async ({ page }) => {
  await page.goto('/famille');
  const mienne = page.locator('#ta-tontine');
  await mienne.getByLabel('Vous êtes').fill('20');
  await expect(mienne).toContainText(/200\s000\sF/);
  await mienne.getByRole('button', { name: 'Chaque semaine' }).click();
  await expect(mienne).toContainText(/20\ssemaines/);
  await mienne.getByLabel('Chacun met').fill('');
  await expect(mienne).toContainText(/0\sF/);

  const mariage = page.locator('#mariage');
  await mariage.getByRole('button', { name: 'Hôtel' }).click();
  await mariage.getByRole('combobox', { name: /^Mairie/ }).selectOption('Cocody');
  await mariage.getByLabel('Invités').fill('0');
  await expect(mariage).toContainText(/1\s600\s000 à 4\s100\s000\sF/);
  await expect(page).toHaveURL(/salle=hotel/);
});

test("Une année d'école : le total suit l'école choisie et ce qu'on paie en plus", async ({ page }) => {
  // Un ancien lien mène au bloc qui a déménagé.
  await page.goto('/famille?ecole=prive#rentree');
  await expect(page).toHaveURL(/\/education\?ecole=prive#prix-annee$/);
  const annee = page.locator('#prix-annee');
  await expect(annee).toContainText(/123\s000\sF/);
  await annee.getByLabel('Transport').fill('10000');
  await expect(annee).toContainText(/213\s000\sF/);
  await annee.getByLabel('Enfants').fill('2');
  await expect(annee).toContainText('pour 2 enfants');
  await annee.getByRole('button', { name: 'Primaire public' }).click();
  await expect(annee.getByRole('button', { name: 'Livres loués' })).toHaveCount(0);
});
