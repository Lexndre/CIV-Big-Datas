import { expect, test } from '@playwright/test';

test('je compare mon salaire au SMIG', async ({ page }) => {
  await page.goto('/travail');
  const caisse = page.locator('#ton-salaire');
  await expect(caisse).toContainText('2 fois');
  await page.getByLabel('Ton salaire brut par mois').fill('60000');
  await expect(caisse).toContainText(/− 15\s000\sF/);
  await expect(caisse).toContainText(/En un an\s*720\s000\sF/);
  await page.getByLabel('Ton salaire brut par mois').fill('');
  await expect(caisse).toContainText('1 fois');
});

test('je choisis une année et une région', async ({ page }) => {
  await page.goto('/travail?annee=1991&region=gbeke#region');
  await expect(page.locator('#region')).toBeInViewport();
  await expect(page.locator('#region')).toContainText(/83\s676/);
  await expect(page.locator('#region')).toContainText('3 sur 33');
  await expect(page.locator('#metiers')).toContainText('qui travaillaient en 1991');
  await page.getByLabel('Ta région').selectOption('Poro');
  await expect(page).toHaveURL(/annee=1991&region=poro/);
  await expect(page.locator('#region')).toContainText(/41\s654/);
  await page.getByLabel('Année', { exact: true }).fill('12');
  await expect(page.locator('#metiers')).toContainText('Écris une année entre 1991 et 2025.');
  await page.getByRole('link', { name: 'Les mots compliqués' }).click();
  await expect(page.locator('#mot-emploi')).toBeInViewport();
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto('/travail');
    await expect(page.locator('#mots dt')).toHaveCount(12);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
    const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
      const morceaux = caisses.flatMap((c) => {
        const face = c.lastElementChild!.getBoundingClientRect();
        return [...c.lastElementChild!.querySelectorAll('h2, h3 b, th, td, dd, li > *, li b, input, select')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
      });
      return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
    });
    expect(vus).toBeGreaterThan(250);
    expect(trop).toEqual([]);
    // Aucun nom de secteur ou de région n'écrase la ligne du dessous.
    const chevauches = await page.locator('#secteurs li, #densite li').evaluateAll((lignes) => lignes.filter((l) => l.scrollHeight > l.clientHeight + 1).map((l) => l.textContent));
    expect(chevauches).toEqual([]);
  });
