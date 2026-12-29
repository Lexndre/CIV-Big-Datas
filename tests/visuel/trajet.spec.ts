import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 800 } });

test('je chronomètre un trajet, même page fermée, puis je le télécharge', async ({ page }) => {
  // Le lundi 4 janvier 2027, à 6 h 30.
  await page.clock.install({ time: new Date('2027-01-04T06:30:00Z') });
  await page.goto('/releves/trajet?de=Yopougon&vers=Plateau');
  await expect(page.getByLabel(/^Tu pars/)).toHaveValue('Yopougon');

  await page.getByRole('button', { name: "Je suis à l'arrêt" }).click();
  await page.clock.fastForward('12:00');
  await expect(page.locator('#trajet')).toContainText(/12\smind'attente/);
  await page.getByRole('button', { name: 'Je monte' }).click();
  await page.goto('/releves/trajet?de=Yopougon&vers=Plateau');
  await page.clock.fastForward('48:00');
  await page.getByRole('button', { name: 'Je descends' }).click();
  await expect(page.getByLabel('Attente')).toHaveValue('12');
  await expect(page.getByLabel('Route')).toHaveValue('48');
  await expect(page.getByLabel(/^À quelle heure/)).toHaveValue('06:30');
  await expect(page.getByLabel('Prix payé')).toBeFocused();

  await page.getByLabel('Prix payé').fill('500');
  await page.getByRole('button', { name: 'Garder ce trajet' }).click();
  await expect(page.locator('#trajet')).toContainText("Écris l'arrêt, la gare ou le carrefour.");
  await page.getByLabel('Où tu montes').fill('Siporex');
  await page.getByLabel('Où tu descends').fill('Cité administrative');
  await page.getByLabel(/^Comment/).selectOption('Gbaka');
  await page.getByRole('button', { name: 'Garder ce trajet' }).click();
  await expect(page.locator('#mes-trajets')).toContainText('De Yopougon au Plateau, le matin, gbaka');
  await expect(page.locator('#mes-trajets')).toContainText('Encore 4 fois, dont un autre jour');

  await page.getByRole('button', { name: 'Inverser pour le retour' }).click();
  await expect(page.getByLabel(/^Tu pars/)).toHaveValue('Plateau');
  await expect(page.getByLabel('Où tu montes')).toHaveValue('Cité administrative');
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const fichier = await attente;
  expect(fichier.suggestedFilename()).toBe('trajets-2027-01-04.csv');
  expect(readFileSync(await fichier.path(), 'utf8')).toContain('Siporex');
});

test('sans réseau, le chronomètre continue', async ({ page, context }) => {
  await page.goto('/releves/trajet');
  await expect(page.getByText('Prête pour la route')).toBeVisible();
  await page.getByRole('button', { name: "Je suis à l'arrêt" }).click();
  await context.setOffline(true);
  await page.goto('/releves/trajet?de=Abobo&vers=Adjamé');
  await expect(page.getByLabel(/^Tu pars/)).toHaveValue('Abobo');
  await page.getByRole('button', { name: 'Je monte' }).click();
  await page.getByRole('button', { name: 'Je descends' }).click();
  await expect(page.getByLabel('Attente')).toHaveValue('0');
  await expect(page.getByLabel('Route')).toHaveValue('1');
});

test('la page Transport montre les temps publiés et les dix trajets à chronométrer', async ({ page }) => {
  await page.goto('/temps-de-trajet#ta-route');
  await expect(page.locator('#ta-route')).toContainText(/24\sh\s12 par mois/);
  await page.getByLabel('Minutes par trajet').fill('');
  await expect(page.locator('#ta-route')).toContainText('Écris tes trajets pour voir le temps.');
  await page.getByRole('button', { name: 'Dabou' }).click();
  await expect(page.locator('#autour')).toContainText('66 sur 100');
  await expect(page.locator('#attente')).toContainText(/22\sh par mois/);
  await page.getByLabel("Minutes d'attente").fill('0');
  await expect(page.locator('#attente')).toContainText('Écris ton attente pour voir le total.');
  await expect(page.locator('#attentes-vues dt')).toHaveCount(6);
  await expect(page.locator('#attente dt')).toHaveCount(5);
  await expect(page.locator('#dix-trajets li')).toHaveCount(10);
  await page.getByRole('link', { name: 'Abobo, Adjamé' }).click();
  await expect(page.getByLabel(/^Tu vas/)).toHaveValue('Adjamé');
});
