import { expect, test } from '@playwright/test';

test('je remonte à 1978, et le calcul est écrit', async ({ page }) => {
  await page.goto('/calculs');
  const journee = page.locator('#journee');
  await expect(journee).toContainText(/Par habitant\s*4\s863\sF/);
  await expect(journee).toContainText(/58\s061 milliards de PIB ÷ 32,7\smillions d'habitants ÷ 365 jours = 4\s863\sF\./);
  await journee.getByLabel('Année', { exact: true }).fill('1978');
  await expect(journee).toContainText(/Par habitant\s*5\s966\sF/);
  await expect(journee).toContainText(/= 642\sF, puis remis aux prix de 2025/);
  await journee.getByLabel('Année', { exact: true }).fill('1960');
  await expect(journee).toContainText(/En un an\s*n\.d\./);
  await journee.getByLabel('Année', { exact: true }).fill('12');
  await expect(journee).toContainText('Écris une année entre 1960 et 2025');
});

test('le chrono part, compte et s\'arrête', async ({ page }) => {
  await page.goto('/calculs');
  const chrono = page.locator('#chrono');
  await expect(chrono).toContainText('En 1 seconde, le pays produit');
  await chrono.getByRole('button', { name: 'Lance le chrono' }).click();
  await expect(chrono).toContainText('En 3 secondes, le pays produit');
  await chrono.getByRole('button', { name: 'Arrête le chrono' }).click();
  const arrete = await chrono.innerText();
  await page.waitForTimeout(1200);
  expect(await chrono.innerText()).toBe(arrete);
});

test("l'argent de l'État par personne, et un lien vers une année", async ({ page }) => {
  await page.goto('/calculs?etat=2012#etat');
  const etat = page.locator('#etat');
  await expect(etat).toContainText(/Voici 2012/);
  // Les impôts reçus ne sont connus que depuis 2015.
  await expect(etat).toContainText(/Impôts reçus\s*n\.d\./);
  await etat.getByLabel('Année du budget').fill('2025');
  await expect(etat).toContainText(/Impôts reçus\s*715\sF/);
  await expect(page.locator('#budget')).toContainText(/Rembourser la dette\s*404\sF/);
});

test('je passe du jour à la minute, puis au compteur depuis minuit', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T12:00:00Z') });
  await page.goto('/calculs#une-journee');
  const jour = page.locator('#jour');
  await expect(jour).toContainText(/Naissances\s*2\s760\s*bébés/);
  await jour.getByRole('button', { name: 'Une minute' }).click();
  await expect(jour).toContainText(/Naissances\s*1,9\s*bébé/);
  await jour.getByRole('button', { name: 'Depuis minuit' }).click();
  await expect(jour).toContainText(/Il est 12\sh\s00/);
  // Midi : la moitié de la journée, à quelques secondes près.
  await expect(jour).toContainText(/Naissances\s*1\s38\d\s*bébés/);
  const avant = await jour.locator('li', { hasText: 'Eau du robinet' }).innerText();
  await page.clock.runFor(3000);
  await expect(jour.locator('li', { hasText: 'Eau du robinet' })).not.toHaveText(avant);
  await jour.getByRole('link', { name: /Cacao récolté/ }).click();
  await expect(page).toHaveURL(/\/agriculture$/);
});

test('un lien mène à une journée de 1980', async ({ page }) => {
  await page.goto('/calculs?jadis=1980#jadis');
  const jadis = page.locator('#jadis');
  await expect(jadis).toContainText(/Naissances\s*1\s110/);
  await expect(jadis).toContainText(/Cacao\s*1\s140\st/);
  await jadis.getByLabel('Année').fill('1960');
  await expect(jadis).toContainText(/Cacao\s*n\.d\./);
});

test('je choisis ma ville sur la carte, puis un aliment', async ({ page }) => {
  await page.goto('/calculs?ville=daloa#ici');
  await expect(page.locator('#ici')).toContainText(/La marmite à Daloa\s*18\s700\sF/);
  await expect(page.locator('#ici')).toContainText(/24\s% de moins qu'à Abidjan/);
  const carte = page.locator('#carte-des-prix');
  await expect(carte.locator('path[class*="touche"]')).toHaveCount(24);
  await carte.locator('path', { hasText: 'Bondoukou' }).click();
  await expect(carte.getByLabel('Ta ville')).toHaveValue('bondoukou');
  await carte.getByLabel('Ta ville').selectOption({ label: 'Yamoussoukro' });
  await expect(page.locator('#ici')).toContainText('sans oignon');
  await expect(carte.getByRole('listitem').filter({ hasText: 'Yamoussoukro' })).toContainText('n.d.');
  await carte.getByLabel('Que comparer').selectOption({ label: 'Le kilo de riz' });
  await expect(carte.getByRole('listitem').filter({ hasText: 'Yamoussoukro' })).toContainText(/500\sF/);
});

test('je change de foyer, de commune et de quantités, et le reste se refait', async ({ page }) => {
  await page.goto('/calculs#smig');
  const mois = page.locator('#mois');
  await expect(mois).toContainText(/Il reste\s*31\s000\sF/);
  await expect(page.locator('#paie')).toContainText(/Reçu\s*99\s775\sF/);
  await mois.getByRole('button', { name: 'Une famille de 5' }).click();
  await expect(mois).toContainText(/Il manque\s*90\s900\sF/);
  await expect(mois).toContainText('Il faudrait 2 SMIG pour ce foyer.');
  await expect(mois.getByLabel('Logement')).toHaveValue('deux');
  await mois.getByRole('button', { name: 'Une personne seule' }).click();
  await mois.getByLabel('Commune').selectOption({ label: 'Cocody' });
  await expect(mois.getByLabel('Loyer')).toHaveValue('80000');
  await expect(mois).toContainText(/Il manque\s*19\s000\sF/);
  await mois.getByLabel('Loyer').fill('30000');
  await expect(mois).toContainText(/Il reste\s*31\s000\sF/);
  // Sans contrat : ni retenue, ni prime.
  await mois.getByRole('button', { name: 'Non déclaré' }).click();
  await expect(page.locator('#paie')).toContainText(/Reçu\s*75\s000\sF/);
  await page.locator('#marmite').getByLabel('Riz importé, en kg').fill('0');
  await expect(page.locator('#marmite')).toContainText(/Par personne\s*20\s800\sF/);
  // Ce qu'on écrit ici ne part pas dans l'adresse.
  expect(new URL(page.url()).search).toBe('');
});

test('je convertis un prix en heures de travail', async ({ page }) => {
  await page.goto('/calculs#temps');
  const heures = page.locator('#heures');
  const reponse = heures.locator('[aria-live]');
  await expect(reponse).toContainText(/Un mois de loyer\s*8,7\sjours/);
  await heures.getByRole('button', { name: /Une bouteille de gaz/ }).click();
  await expect(heures.getByRole('button', { name: /Une bouteille de gaz/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(reponse).toContainText(/4\sh\s37/);
  await heures.getByLabel('Un autre prix, en F').fill('150000');
  await expect(reponse).toContainText(/Ton prix\s*2\smois/);
  await heures.getByLabel('Salaire du mois, en F').fill('300000');
  await expect(reponse).toContainText(/11\sjours/);
  await heures.getByLabel('Salaire du mois, en F').fill('75000');
  await heures.getByRole('button', { name: /Gardien/ }).click();
  await expect(heures).toContainText(/309\sF de l'heure/);
  await expect(page.locator('#en-2013')).toContainText(/Gaz, la bouteille de 6 kg\s*2013\s*5\sh\s47\s*2026\s*4\sh\s37/);
  await page.locator('#terrain').getByRole('button', { name: '500 m²' }).click();
  await expect(page.locator('#terrain')).toContainText(/Plateau\s*278\sans/);
  expect(new URL(page.url()).search).toBe('');
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const choix of ['', '?annee=1980&etat=2012&jadis=1960']) {
      await page.goto(`/calculs${choix}`);
      await expect(page.locator('#mots dt')).toHaveCount(6);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
        const morceaux = caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, dt, dd, li, li span, li b, h3 b, button, input, p')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 18 }));
        });
        return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
      });
      expect(vus).toBeGreaterThan(80);
      expect(trop, choix).toEqual([]);
    }
  });
