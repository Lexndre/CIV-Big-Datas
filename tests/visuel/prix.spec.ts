import { expect, test } from '@playwright/test';

test('la facture suit ce que j’écris', async ({ page }) => {
  await page.goto('/prix-officiels');
  const elec = page.getByRole('article', { name: 'Électricité' });
  await elec.getByLabel('Kilowattheures en 2 mois').fill('80');
  // 80 × 31,72 + 614,90 + 100 + 80 × (3 + 2,5)
  await expect(elec.getByText('Environ')).toHaveText(/3\s?693\sF/);
  await elec.getByLabel("J'habite à Abidjan").uncheck();
  await expect(elec.getByText('Environ')).toHaveText(/3\s?573\sF/);
  await elec.getByLabel('Kilowattheures en 2 mois').fill('250');
  await expect(elec.getByText(/tu passes au tarif général/)).toBeVisible();
  await elec.getByLabel('Ton compteur').selectOption('Général, 10 ampères');
  await expect(elec.getByText(/tu passes au tarif général/)).toHaveCount(0);
  await elec.getByLabel('Kilowattheures en 2 mois').fill('');
  await expect(elec.getByText('Écris ta consommation')).toBeVisible();
  const eau = page.getByRole('article', { name: 'Eau' });
  await eau.getByLabel('Mètres cubes en 3 mois').fill('5');
  await expect(eau.getByText('Environ')).toHaveText(/2\s?115\sF/);
});

test('un prix du mois passé est signalé', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T12:00:00Z'));
  await page.goto('/prix-officiels');
  await expect(page.getByText('En décembre 2026', { exact: true })).toHaveCount(2);
  await page.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'));
  await page.reload();
  await expect(page.getByText('Ceux de janvier 2027 ne sont pas encore relevés.')).toHaveCount(2);
});

test('sur un petit écran d’ordinateur, toutes les familles se voient dès l’accueil', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  // La police de secours est plus large : on mesure avec la vraie.
  await page.evaluate(() => document.fonts.ready);
  // Les caisses se balancent : on les mesure une fois posées.
  for (const caisse of await page.locator('main svg a').all()) {
    const place = await caisse.boundingBox();
    expect(place!.y).toBeGreaterThanOrEqual(0);
    expect(place!.y + place!.height).toBeLessThanOrEqual(720);
  }
});

test('sur un petit téléphone, les tableaux ne débordent pas de leur caisse', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/prix-officiels');
  await expect(page.getByRole('table')).toHaveCount(4);
  const trop = await page.getByRole('table').evaluateAll((tables) => tables.map((t) => t.getBoundingClientRect().right - t.parentElement!.querySelector('h2, h3')!.getBoundingClientRect().right));
  for (const d of trop) expect(d).toBeLessThanOrEqual(1);
});
