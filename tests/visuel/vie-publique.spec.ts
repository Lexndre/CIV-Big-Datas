import { expect, test } from '@playwright/test';

test('je relis une présidentielle, puis une Assemblée', async ({ page }) => {
  await page.goto('/vie-publique');
  const vote = page.locator('#presidentielles');
  await expect(vote).toContainText(/50,1\s%\s*des inscrits ont voté/);
  await vote.getByRole('button', { name: '2010, 2e tour' }).click();
  await expect(vote).toContainText(/RDR\s*54,1\s%/);
  await expect(vote).toContainText("certifié par l'ONU");
  const assemblee = page.locator('#assemblee');
  await expect(assemblee.locator('circle')).toHaveCount(255);
  await assemblee.getByRole('button', { name: '1990' }).click();
  await expect(assemblee.getByRole('heading', { level: 3 })).toHaveText('Après le vote de 1990');
  await expect(assemblee.locator('circle')).toHaveCount(175);
  await expect(assemblee).toContainText(/PDCI\s*163/);
  await expect(page).toHaveURL(/vote=2010-2&assemblee=1990/);
});

test('mon année de naissance dit si je pourrai voter', async ({ page }) => {
  await page.goto('/vie-publique');
  const age = page.locator('#age');
  const annee = age.getByLabel('Ton année de naissance', { exact: true });
  await expect(age).toContainText(/Communes et régions, vers 2028\s*Oui, si ton anniversaire est passé/);
  await annee.fill('2014');
  await expect(age).toContainText(/Députés, vers 2030\s*Pas encore/);
  await annee.fill('');
  await expect(age).toContainText(/Députés, vers 2030\s*n\.d\./);
  // Rien de ce qui est écrit dans un champ ne part dans l'adresse.
  await annee.fill('1987');
  expect(page.url()).not.toContain('1987');
});

test('je cherche qui s\'occupe de quoi, et qui dirige', async ({ page }) => {
  await page.goto('/vie-publique');
  const qui = page.locator('#qui');
  await qui.getByRole('button', { name: "L'hôpital général" }).click();
  await expect(qui.locator('strong')).toHaveText("C'est la région");
  const participation = page.locator('#participation');
  await participation.getByRole('button', { name: 'Députés' }).click();
  await expect(participation).toContainText(/1995\s*n\.d\./);
  const locaux = page.locator('#locaux');
  await locaux.getByRole('button', { name: 'Le Sénat' }).click();
  await expect(locaux).toContainText(/Choisis par la présidence \(33 en 2018\)\s*33 sur 99/);
  await page.locator('#confiance').getByRole('button', { name: 'Au village' }).click();
  await expect(page.locator('#confiance')).toContainText(/Les chefs traditionnels\s*73/);
  const femmes = page.locator('#femmes');
  await femmes.getByLabel('Année', { exact: true }).fill('2000');
  await expect(femmes).toContainText(/n\.d\.\s*femmes sur 100 députés/);
  await page.locator('#naissances').getByRole('link').first().click();
  await expect(page).toHaveURL('/demarches');
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const choix of ['', '?vote=2015&assemblee=2011&sorte=referendums&sujet=construire&niveau=senat']) {
      await page.goto(`/vie-publique${choix}`);
      await expect(page.locator('#mots dt')).toHaveCount(12);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
        const morceaux = caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, dt, dd, li, li span, li b, dd small, button, input, svg')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 18 }));
        });
        return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
      });
      expect(vus).toBeGreaterThan(150);
      expect(trop, choix).toEqual([]);
    }
  });
