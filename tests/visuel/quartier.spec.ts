import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('je choisis ma commune puis mon quartier, et le lien se partage', async ({ page }) => {
  await page.goto('/quartier?commune=Abobo');
  const bloc = page.locator('#a-pied');
  await expect(bloc.getByRole('combobox', { name: /^Commune/ })).toHaveValue('Abobo');
  await expect(bloc).toContainText("La moitié des rues d'Abobo");
  await bloc.getByRole('combobox', { name: /^Quartier/ }).selectOption({ index: 3 });
  await expect(bloc).toContainText('Le départ est au centre du quartier.');
  await page.reload();
  await expect(bloc).toContainText('Le départ est au centre du quartier.');
  await page.locator('#par-commune').getByRole('button', { name: 'Pharmacie' }).click();
  await expect(page).toHaveURL(/vers=pharmacie/);
  await expect(page.locator('#notre-carnet li')).toHaveCount(3);
});

test('je note une coupure, même page fermée, puis je mesure internet', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-04T19:30:00Z') });
  await page.goto('/releves/coupures');
  await expect(page.getByRole('button', { name: 'Le courant est parti' })).toBeDisabled();
  await page.getByLabel('Ta commune').selectOption('Yopougon');
  await page.getByLabel('Ton quartier').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Le courant est parti' }).click();
  await page.clock.fastForward('45:00');
  await page.reload();
  await expect(page.locator('#carnet')).toContainText('sans courant, depuis 19:30');
  await page.getByRole('button', { name: 'Le courant est revenu' }).click();
  await expect(page.locator('#mon-mois')).toContainText(/45\smin/);

  await page.getByText('Tu as oublié de toucher').click();
  await page.getByRole('button', { name: 'Garder cette coupure' }).click();
  await expect(page.locator('#carnet')).toContainText("Choisis le courant ou l'eau.");
  await page.getByLabel('Quoi ?').selectOption('eau');
  await page.getByLabel('Quel jour').fill('2027-01-01');
  await page.getByLabel('Parti à').fill('22:00');
  await page.getByLabel('Revenu à').fill('06:00');
  await page.getByRole('button', { name: 'Garder cette coupure' }).click();
  await expect(page.locator('#mon-mois')).toContainText('4 jours de carnet');

  await page.getByRole('button', { name: 'MTN' }).click();
  await page.getByRole('button', { name: 'Mesurer' }).click();
  await expect(page.locator('#vitesse')).toContainText('Dernière mesure');
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const texte = readFileSync(await (await attente).path(), 'utf8');
  expect(texte.trim().split('\r\n')).toHaveLength(4);
  expect(texte).toContain(';eau;2027-01-01;22:00;480;');
});

test('sans réseau, le carnet continue', async ({ page, context }) => {
  await page.goto('/releves/coupures');
  await expect(page.getByText('Prêt, même sans réseau')).toBeVisible();
  await page.getByLabel('Ta commune').selectOption('Abobo');
  await page.getByLabel('Ton quartier').selectOption({ index: 1 });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: "L'eau est partie" }).click();
  await page.reload();
  await page.getByRole('button', { name: "L'eau est revenue" }).click();
  await expect(page.locator('#mon-mois')).toContainText('en 1 fois');
  await page.getByRole('button', { name: 'Orange' }).click();
  await page.getByRole('button', { name: 'Mesurer' }).click();
  await expect(page.locator('#carnet')).toContainText("La mesure n'a pas marché.");
});
