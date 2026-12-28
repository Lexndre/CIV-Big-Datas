import { expect, test } from '@playwright/test';

test('je choisis une culture et je compte ma récolte', async ({ page }) => {
  await page.goto('/agriculture');
  const recolte = page.locator('#recolte');
  await expect(recolte).toContainText(/600\s000\sF/);
  await page.locator('#prix').getByRole('button', { name: 'Hévéa' }).click();
  await expect(page).toHaveURL(/culture=hevea/);
  await expect(recolte).toContainText(/277\s500\sF/);
  await page.getByLabel('Kilos récoltés').fill('1000');
  await expect(recolte).toContainText(/555\s000\sF/);
  await page.getByLabel('Kilos récoltés').fill('');
  // Une case vide vaut zéro franc, pas « Gratuit ».
  await expect(recolte).toContainText(/\D0\sF/);
  await expect(recolte).not.toContainText('Gratuit');
  await recolte.getByLabel('Culture').selectOption('Coton');
  await expect(page.locator('#culture')).toContainText('jassides');
  await expect(page.locator('#culture').getByRole('button', { name: 'Coton' })).toHaveAttribute('aria-pressed', 'true');
});

test('je remonte dans le temps', async ({ page }) => {
  await page.goto('/agriculture?culture=cacao&annee=1961&campagne=2016#prix-passes');
  await expect(page.locator('#prix-passes')).toBeInViewport();
  await expect(page.locator('#prix-passes')).toContainText(/1\s100\sF le kilo/);
  await expect(page.locator('#prix-passes')).toContainText(/Petite récolte, vers avril\s*700\sF/);
  await expect(page.locator('#recoltes')).toContainText(/85\s000\stonnes/);
  await page.getByLabel('Campagne').selectOption('2025-2026');
  await expect(page).toHaveURL(/culture=cacao&annee=1961&campagne=2025/);
  await page.getByLabel('Année', { exact: true }).fill('12');
  await expect(page.locator('#recoltes')).toContainText('Écris une année entre 1961 et 2024.');
  // Changer de culture efface l'année et la campagne : elles n'existent pas partout.
  await page.locator('#culture').getByRole('button', { name: 'Hévéa' }).click();
  await expect(page).toHaveURL(/\?culture=hevea$/);
  await expect(page.getByLabel('Mois')).toHaveValue('2026-12');
  await page.getByRole('link', { name: 'Les mots compliqués' }).click();
  await expect(page.locator('#mot-bord-champ')).toBeInViewport();
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const culture of ['cacao', 'cafe', 'anacarde', 'hevea', 'coton']) {
      await page.goto(`/agriculture?culture=${culture}`);
      await expect(page.locator('#mots dt')).toHaveCount(12);
      // Avant Jost, la police de secours est plus large.
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
        const morceaux = caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3 b, th, td, dd, dd b, li > *, li b, input, select, button')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
        });
        return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
      });
      expect(vus).toBeGreaterThan(80);
      expect(trop, culture).toEqual([]);
    }
  });
