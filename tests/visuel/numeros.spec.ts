import { expect, test } from '@playwright/test';

test('sur téléphone, le SAMU est visible sans défiler et s’appelle d’un geste', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/numeros-utiles');
  const samu = page.getByRole('link', { name: 'SAMU 185' });
  await expect(samu).toBeInViewport({ ratio: 1 });
  await expect(samu).toHaveAttribute('href', 'tel:185');
  await expect(page.getByRole('link', { name: 'Corruption 800 800 11' })).toHaveAttribute('href', 'tel:80080011');
});

test('la recherche mène au bon numéro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Cherche', exact: true }).click();
  await page.getByRole('searchbox', { name: /Que cherches-tu/ }).fill('coupure eau');
  await page.getByRole('dialog').getByRole('link', { name: /^175/ }).click();
  await expect(page).toHaveURL('/numeros-utiles#eau');
  await expect(page.locator('#eau')).toBeInViewport({ ratio: 1 });
});
