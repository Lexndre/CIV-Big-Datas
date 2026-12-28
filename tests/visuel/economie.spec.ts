import { expect, test } from '@playwright/test';

test('je lis une année, au clavier ou sur la courbe', async ({ page }) => {
  await page.goto('/economie');
  const caisse = page.locator('#annee');
  await expect(caisse).toContainText(/Croissance 6,5\s%/);
  await expect(caisse).toContainText('Pour 2026, le gouvernement attend');
  await page.getByLabel('Année', { exact: true }).fill('1994');
  await expect(caisse).toContainText(/Inflation 26,1\s%/);
  await expect(caisse).toContainText('perd la moitié de sa valeur');
  await page.getByLabel('Année', { exact: true }).fill('19');
  await expect(caisse).toContainText('Écris une année entre 1960 et 2025.');
  const zone = (await caisse.locator('svg').first().boundingBox())!;
  await page.mouse.click(zone.x + 1, zone.y + 40);
  await expect(page.getByLabel('Année', { exact: true })).toHaveValue('1960');
  await expect(caisse).toContainText('Croissance n.d.');
});

test("je calcule ce que vaut l'argent d'avant", async ({ page }) => {
  await page.goto('/economie');
  const caisse = page.locator('#valeur');
  await expect(caisse).toContainText(/3\s300\sF/);
  await page.getByLabel('Montant en francs').fill('5000');
  await page.getByLabel('En quelle année').fill('2025');
  await expect(caisse).toContainText(/acheter ce qui coûtait 5\s000\sF en 2025/);
  await page.getByLabel('Montant en francs').fill('');
  await expect(caisse).toContainText(/1\s000\sF/);
});

test("je suis l'argent de l'État et je retrouve un mot", async ({ page }) => {
  await page.goto('/economie?budget=2012#etat');
  await expect(page.locator('#etat')).toBeInViewport();
  await expect(page.getByLabel('Année du budget')).toHaveValue('2012');
  await expect(page.locator('#etat')).toContainText(/Dette 24,7\s%/);
  await expect(page.locator('#etat')).toContainText('n.d.');
  await page.getByLabel('Année du budget').fill('2027');
  await expect(page.locator('#etat')).toContainText('ce sont des prévisions');
  await expect(page.locator('#etat')).toContainText('Dette n.d.');
  await expect(page.locator('#budget li')).toHaveCount(13);
  await page.getByRole('link', { name: 'Les mots compliqués' }).click();
  await expect(page.locator('#mot-pib')).toBeInViewport();
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto('/economie');
    await expect(page.locator('#mots dt')).toHaveCount(12);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
    const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
      const morceaux = caisses.flatMap((c) => {
        const face = c.lastElementChild!.getBoundingClientRect();
        return [...c.lastElementChild!.querySelectorAll('h2, h3 b, dd, li > *, li b, input')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
      });
      return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
    });
    expect(vus).toBeGreaterThan(80);
    expect(trop).toEqual([]);
    // Trois colonnes ou une seule : jamais deux et un trou.
    const lignes = await page.locator('#etat h3').evaluateAll((h) => new Set(h.map((e) => Math.round(e.parentElement!.getBoundingClientRect().top))).size);
    expect(lignes).toBe(largeur === 360 ? 3 : 1);
  });
