import { expect, test } from '@playwright/test';

test('je choisis un métier et je vois qui a donné le chiffre', async ({ page }) => {
  await page.goto('/metiers');
  const bloc = page.locator('#ton-metier');
  await expect(bloc).toContainText(/20\s000\sF/);
  await bloc.getByLabel('Métier').selectOption('Livraison à moto');
  await expect(bloc).toContainText(/Ce qui reste7\s000 à 10\s000\sF par jourUn livreur, Abobo, 2026/);
  await expect(bloc).toContainText(/580 à 830\sF de l'heure/);
  await expect(bloc).toContainText(/Pour se lancer500\s000\sF/);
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

test('je fais mon compte, et une journée à perte se voit', async ({ page }) => {
  await page.goto('/metiers');
  const bloc = page.locator('#ton-compte');
  await expect(bloc).toContainText('n.d.');
  await bloc.getByLabel('Ce qui rentre').fill('20000');
  await bloc.getByLabel('La marchandise').fill('12500');
  await bloc.getByLabel('Heures dans la journée').fill('10');
  await bloc.getByLabel('Jours par semaine').fill('6');
  await expect(bloc).toContainText(/7\s500\sFIl te reste, par jour\./);
  await expect(bloc).toContainText(/Pour une heure750\sF/);
  await expect(bloc).toContainText(/Pour un mois195\s000\sF/);
  await bloc.getByLabel('Ce qui rentre').fill('10000');
  await expect(bloc).toContainText(/2\s500\sFTu perds cet argent, par jour\./);
});

test('les jours de travail changent la place des métiers face au SMIG', async ({ page }) => {
  await page.goto('/metiers');
  const bloc = page.locator('#face-au-smig');
  await expect(bloc).toContainText(/Livraison à motoUn livreur, Abobo, 2026182\s000 à 260\s000\sF/);
  await bloc.getByRole('button', { name: /^5/ }).click();
  await expect(bloc).toContainText(/152\s000 à 217\s000\sF/);
  await expect(page).toHaveURL(/jours=5/);
  await expect(bloc.getByRole('button', { name: /^5/ })).toHaveAttribute('aria-pressed', 'true');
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
