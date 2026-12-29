import { expect, test } from '@playwright/test';

test('je compare mon salaire au SMIG', async ({ page }) => {
  await page.goto('/travail');
  const caisse = page.locator('#ton-salaire');
  await expect(caisse).toContainText('2 fois');
  await page.getByLabel('Ton salaire brut par mois').fill('60000');
  await expect(caisse).toContainText(/− 15\s000\sF/);
  await expect(caisse).toContainText(/En un an\s*720\s000\sF/);
  await page.getByLabel('Ton salaire brut par mois').fill('');
  await expect(caisse).toContainText('1 fois');
});

test('je choisis une année et une région', async ({ page }) => {
  await page.goto('/entreprises?annee=1991&region=gbeke#region');
  await expect(page.locator('#region')).toBeInViewport();
  await expect(page.locator('#region')).toContainText(/83\s676/);
  await expect(page.locator('#region')).toContainText('3 sur 33');
  await page.getByLabel('Ta région').selectOption('Poro');
  await expect(page).toHaveURL(/annee=1991&region=poro/);
  await expect(page.locator('#region')).toContainText(/41\s654/);
  await page.goto('/travail?annee=1991');
  await expect(page.locator('#metiers')).toContainText('qui travaillaient en 1991');
  await page.getByLabel('Année', { exact: true }).fill('12');
  await expect(page.locator('#metiers')).toContainText('Écris une année entre 1991 et 2025.');
  await page.getByRole('link', { name: 'Les mots compliqués' }).click();
  await expect(page.locator('#mot-emploi')).toBeInViewport();
});
