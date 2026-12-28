import { expect, test } from '@playwright/test';

test('je choisis un métier et je vois qui a donné le chiffre', async ({ page }) => {
  await page.goto('/metiers');
  const bloc = page.locator('#ton-metier');
  await expect(bloc).toContainText(/20\s000\sF/);
  await bloc.getByLabel('Métier').selectOption('Livraison à moto');
  await expect(bloc).toContainText(/7\s000 à 10\s000\sFCe qui reste, par jour\. Un livreur, Abobo, 2026/);
  await expect(page).toHaveURL(/metier=livraison/);
  await bloc.getByLabel('Métier').selectOption('Coiffure ou tresses');
  await expect(bloc).toContainText('n.d.');
  await expect(bloc).toContainText(/92\s990/);
});

test('un lien ouvre un métier, et la recherche y mène', async ({ page }) => {
  await page.goto('/metiers?metier=cireur#ton-metier');
  await expect(page.locator('#ton-metier')).toContainText(/environ 4\s000\sF/);
  await page.locator('#cote-a-cote').getByRole('link', { name: /^Tu fais un de ces métiers/ }).click();
  await expect(page).toHaveURL(/\/releves\/questions$/);
});

for (const largeur of [360, 820, 1440])
  test(`rien ne déborde des caisses à ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto('/metiers?metier=garba');
    await page.locator('#cote-a-cote').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
      const tout = caisses.flatMap((c) => {
        const face = c.lastElementChild!.getBoundingClientRect();
        return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, dt, dd, li span, li b, select, a')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right }));
      });
      return { vus: tout.length, trop: tout.filter((e) => e.droite > -8) };
    });
    expect(vus).toBeGreaterThan(50);
    expect(trop).toEqual([]);
  });
