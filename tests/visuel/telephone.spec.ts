import { expect, test } from '@playwright/test';

test('je change de service et je vois qui a le plus de clients', async ({ page }) => {
  await page.goto('/telephone');
  const operateurs = page.locator('#operateurs');
  await expect(operateurs).toContainText(/60,9\smillions/);
  await operateurs.getByRole('button', { name: 'Argent mobile' }).click();
  await expect(page).toHaveURL(/service=argent/);
  await expect(operateurs).toContainText(/32,5\smillions/);
  await expect(operateurs).toContainText('Wave manque');
  await operateurs.getByRole('button', { name: 'Internet à la maison' }).click();
  await expect(operateurs).toContainText('Starlink');
});

test('je choisis une région, une question et une année', async ({ page }) => {
  await page.goto('/telephone');
  const gens = page.locator('#gens');
  await gens.getByRole('button', { name: 'Internet', exact: true }).click();
  await gens.getByRole('button', { name: 'Savanes, 18 femmes et 40 hommes sur 100' }).click();
  await expect(gens.getByRole('heading', { level: 3 })).toHaveText('Savanes');
  await expect(page).toHaveURL(/question=internet&lieu=savanes/);
  const annees = page.locator('#annees');
  await annees.getByRole('button', { name: 'Les gens en ligne' }).click();
  await expect(annees).toContainText('sur 100, de 1995 à 2024');
  await annees.getByLabel('Année', { exact: true }).fill('2014');
  await expect(annees).toContainText(/En 2024\s*41/);
  await annees.getByLabel('Année', { exact: true }).fill('1950');
  await expect(annees).toContainText('Écris une année entre 1995 et 2024.');
});

test('mon budget choisit le forfait, mon envoi donne les frais', async ({ page }) => {
  await page.goto('/telephone');
  const forfaits = page.locator('#forfaits');
  const budget = forfaits.getByLabel("J'ai, en F", { exact: true });
  await expect(budget).toHaveValue('1000');
  await budget.fill('800');
  await expect(forfaits).toContainText(/à ce prix\. Le premier coûte 1\s000\sF\./);
  await expect(forfaits).toContainText(/pour 750\sF, pendant 7\sjours/);
  await forfaits.getByRole('button', { name: 'Un mois' }).click();
  await expect(budget).toHaveValue('5000');
  await expect(forfaits).toContainText(/pour 4\s900\sF, pendant 30\sjours/);
  const transferts = page.locator('#transferts');
  await transferts.getByLabel("J'envoie, en F", { exact: true }).fill('25000');
  await expect(transferts.getByText(/250\sF de frais/)).toHaveCount(3);
  await expect(transferts).toContainText(/MTN MoMo\s*n\.d\./);
  // Rien de ce qui est écrit dans un champ ne part dans l'adresse.
  expect(page.url()).not.toMatch(/25000|5000/);
  await page.locator('#numeros').getByRole('link', { name: 'Les numéros utiles' }).click();
  await expect(page).toHaveURL('/numeros-utiles');
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const choix of ['', '?service=maison&question=argent&lieu=sassandra-marahoue&mesure=fixe&duree=mois']) {
      await page.goto(`/telephone${choix}`);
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
