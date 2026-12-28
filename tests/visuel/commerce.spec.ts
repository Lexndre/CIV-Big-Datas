import { expect, test } from '@playwright/test';

test('je vois où va l\'argent, puis l\'histoire d\'un produit', async ({ page }) => {
  await page.goto('/commerce-exterieur');
  await expect(page.locator('#balance')).toContainText(/\+5\s731\smilliards/);
  const somme = page.locator('#somme');
  await expect(somme).toContainText(/Riz\s*56\sF/);
  await page.getByLabel('Pour, en francs').fill('10000');
  await expect(somme).toContainText(/Riz\s*56\d\sF/);
  await somme.getByLabel('Le pays').selectOption('ventes');
  await expect(somme).toContainText("D'où vient l'argent");
  await expect(somme).toContainText('Cacao en fèves');
  const produits = page.locator('#produits');
  await produits.getByRole('button', { name: "Ce qu'il achète" }).click();
  await produits.getByRole('button', { name: /^Riz/ }).click();
  await expect(page).toHaveURL(/sens=achats&produit=riz/);
  await expect(produits.getByRole('button', { name: /^Riz/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#produit')).toContainText(/641\smilliards/);
  await expect(page.locator('#partenaires')).toContainText('Vietnam');
  await page.locator('#produit').getByLabel('Année').fill('2015');
  await expect(page.locator('#produit')).toContainText('Achats de 2015.');
});

test('je choisis une année et un pays', async ({ page }) => {
  await page.goto('/commerce-exterieur?annee=2022&pays=mali#pays');
  await expect(page.locator('#pays')).toBeInViewport();
  await expect(page.locator('#pays').getByRole('heading', { name: 'Mali' })).toBeVisible();
  await expect(page.locator('#pays')).toContainText('Animaux vivants');
  await expect(page.locator('#balance')).toContainText(/−911\smilliards/);
  await page.locator('#pays').getByLabel('Pays').selectOption('Suisse');
  await expect(page).toHaveURL(/annee=2022&pays=suisse/);
  await expect(page.locator('#pays')).toContainText('1er client du pays');
  await page.locator('#balance').getByLabel('Année').fill('12');
  await expect(page.locator('#balance')).toContainText('Écris une année entre 1960 et 2025.');
  await page.getByRole('link', { name: 'Les mots compliqués' }).click();
  await expect(page.locator('#mot-exportation')).toBeInViewport();
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const choix of ['', '?sens=achats&produit=electrique&pays=emirats-arabes-unis', '?sens=achats&produit=vetements&pays=chine']) {
      await page.goto(`/commerce-exterieur${choix}`);
      await expect(page.locator('#mots dt')).toHaveCount(12);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
        const morceaux = caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3 b, dd, dd b, li b, input, select')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
        });
        return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
      });
      expect(vus).toBeGreaterThan(80);
      expect(trop, choix).toEqual([]);
    }
  });
