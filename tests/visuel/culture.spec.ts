import { expect, test } from '@playwright/test';

test('je vois le prochain jour férié, et la Tabaski de l\'année suivante', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T10:00:00'));
  await page.goto('/traditions');
  const feries = page.locator('#feries');
  await expect(feries).toContainText('Demain');
  await expect(feries).toContainText(/vendredi 1er\sjanvier 2027/);
  await feries.getByRole('button', { name: '2028' }).click();
  await expect(page).toHaveURL(/jours=2028/);
  await expect(feries).toContainText(/Tabaski \*\s*vendredi 5\smai/);
  await expect(feries).toContainText('Le lundi est chômé aussi.');
});

test('je choisis une année', async ({ page }) => {
  await page.goto('/traditions');
  const annee = page.locator('#annee');
  await expect(annee).toContainText("L'indépendance");
  await annee.getByLabel('Année', { exact: true }).fill('1976');
  await expect(annee).toContainText('SC Gagnoa');
  await expect(annee).toContainText('Pas qualifiés');
  await annee.getByRole('button', { name: '1992' }).click();
  await expect(annee).toContainText("Les Éléphants champions d'Afrique");
  await annee.getByLabel('Année', { exact: true }).fill('12');
  await expect(annee).toContainText('Écris une année entre 1893 et 2026.');
});

test('je suis les Éléphants, un club, des plats et le patrimoine', async ({ page }) => {
  await page.goto('/sport');
  const can = page.locator('#can');
  await can.getByRole('button', { name: /^2023/ }).click();
  await expect(can).toContainText('2-1 contre le Nigeria');
  await expect(page).toHaveURL(/can=2023/);
  await can.getByRole('button', { name: /^1978/ }).click();
  await expect(can).toContainText('Exclus du tournoi');
  await page.locator('#mondial').getByRole('button', { name: '2014' }).click();
  await expect(page.locator('#mondial')).toContainText(/Japon\s*Gagné 2-1/);
  await page.locator('#medailles').getByRole('button', { name: 'Jeux paralympiques' }).click();
  await expect(page.locator('#medailles')).toContainText('Atlanta 1996');
  await page.locator('#clubs').getByRole('button', { name: /^Africa Sports/ }).click();
  await expect(page.locator('#clubs')).toContainText('17 titres');
  await expect(page.locator('#clubs')).toContainText(/Supercoupe, Afrique\s*1993/);
  await page.goto('/manger');
  await page.locator('#plats-du-pays').getByRole('button', { name: 'Sauces' }).click();
  await expect(page.locator('#plats-du-pays')).toContainText('Sauce graine');
  await page.goto('/traditions');
  const patrimoine = page.locator('#patrimoine');
  await patrimoine.getByRole('button', { name: 'Les lieux' }).click();
  await expect(patrimoine.locator('dt')).toHaveCount(5);
  await page.goto('/traditions#zaouli');
  await expect(page.locator('#zaouli')).toBeInViewport();
});
