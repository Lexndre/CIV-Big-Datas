import { expect, test } from '@playwright/test';

test('je choisis où et qui, et je vois le tarif', async ({ page }) => {
  await page.goto('/se-soigner');
  const bloc = page.locator('#public');
  await expect(bloc).toContainText(/500\sF/);
  await bloc.getByRole('button', { name: 'Hôpital général' }).click();
  await bloc.getByRole('button', { name: 'Un spécialiste' }).click();
  await expect(bloc).toContainText(/2\s000\sF/);
  await expect(bloc).toContainText(/Avec la CMU\s: 600\sF/);
  await expect(page).toHaveURL(/niveau=general&visite=specialiste/);
  await bloc.getByRole('button', { name: 'Dispensaire de village' }).click();
  await expect(bloc).toContainText('Pas de tarif publié');
});

test('la page Sécurité donne les numéros à appeler', async ({ page }) => {
  await page.goto('/securite');
  await expect(page.locator('#urgences').getByRole('link', { name: '180' })).toHaveAttribute('href', 'tel:180');
  await expect(page.locator('#route')).toContainText(/1\s300 morts/);
});
