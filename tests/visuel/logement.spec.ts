import { expect, test } from '@playwright/test';

test('je choisis un district et une question', async ({ page }) => {
  await page.goto('/logement');
  const foyers = page.locator('#foyers');
  await foyers.getByRole('button', { name: "L'eau chez soi" }).click();
  await foyers.getByRole('button', { name: 'Savanes, 46 foyers sur 100' }).click();
  await expect(foyers.getByRole('heading', { level: 3 })).toHaveText('Savanes');
  await expect(foyers).toContainText(/Ont le courant\s*61/);
  await expect(page).toHaveURL(/question=eau&lieu=savanes/);
  await page.locator('#statut').getByRole('button', { name: 'Au village' }).click();
  await expect(page.locator('#statut')).toContainText(/Propriétaire\s*79/);
});

test('mon budget dit où louer, et combien prévoir', async ({ page }) => {
  await page.goto('/logement');
  const loyers = page.locator('#loyers');
  const budget = loyers.getByLabel('Mon loyer au plus, en F', { exact: true });
  await expect(budget).toHaveValue('100000');
  await expect(loyers).toContainText(/8 communes sur 10.*400\s000\sF/);
  await budget.fill('20000');
  await expect(loyers).toContainText(/Aucune commune à ce prix\. Le premier loyer est à 45\s000\sF\./);
  await loyers.getByRole('button', { name: 'Un studio' }).click();
  await expect(budget).toHaveValue('60000');
  // Rien de ce qui est écrit dans un champ ne part dans l'adresse.
  expect(page.url()).not.toMatch(/20000|60000/);
  const terrains = page.locator('#terrains');
  await terrains.getByRole('button', { name: 'Songon' }).click();
  await terrains.getByLabel('Mètres carrés', { exact: true }).fill('500');
  await expect(terrains).toContainText(/Songon\s: de 15\smillions à 45\smillions\sF/);
  await expect(terrains).toContainText(/Valeur pour les impôts\s: n\.d\./);
});

test('je calcule un appareil et je remonte les années', async ({ page }) => {
  await page.goto('/logement');
  const appareils = page.locator('#appareils');
  await appareils.getByRole('button', { name: 'Un climatiseur' }).click();
  await expect(appareils).toContainText(/pour 216\skWh/);
  await appareils.getByLabel('Heures par jour', { exact: true }).fill('3');
  await expect(appareils).toContainText(/pour 108\skWh/);
  const annees = page.locator('#evolution');
  await annees.getByRole('button', { name: 'Les toilettes' }).click();
  await expect(annees).toContainText('Sur 100, de 2000 à 2024');
  await annees.getByLabel('Année', { exact: true }).fill('2000');
  await expect(annees).toContainText(/Le monde, la même année\s*55/);
  await expect(annees).toContainText(/Dix ans plus tôt\s*n\.d\./);
  await appareils.getByRole('link', { name: 'Calcule ta facture' }).click();
  await expect(page).toHaveURL('/prix-officiels#electricite');
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const choix of ['', '?lieu=sassandra-marahoue&question=terre&taille=trois&terrain=plateau&appareil=fer&zone=interieur&mesure=barrages']) {
      await page.goto(`/logement${choix}`);
      await expect(page.locator('#mots dt')).toHaveCount(12);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
        const morceaux = caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, dt, dd, li, li span, li b, li small, button, input')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 18 }));
        });
        return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
      });
      expect(vus).toBeGreaterThan(150);
      expect(trop, choix).toEqual([]);
    }
  });
