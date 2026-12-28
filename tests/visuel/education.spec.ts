import { expect, test } from '@playwright/test';

test('je retrouve l’année de mon examen, au clavier ou sur la courbe', async ({ page }) => {
  await page.goto('/education');
  const caisse = page.locator('#annee');
  await expect(caisse).toContainText(/Bac 40,6\s%/);
  await page.getByLabel('Année').fill('1998');
  await expect(caisse).toContainText(/Bac 36,0\s%/);
  await expect(caisse).toContainText('n.d.');
  await page.getByLabel('Année').fill('2020');
  await expect(caisse).toContainText('Pas de CEPE en 2020');
  await expect(caisse).toContainText('CEPE n.d.');
  await page.getByLabel('Année').fill('19');
  await expect(caisse).toContainText('Écris une année entre 1960 et 2026.');
  // Playwright attend que la courbe ne bouge plus avant de cliquer.
  await caisse.locator('svg').first().locator('..').click({ position: { x: 2, y: 40 } });
  await expect(page.getByLabel('Année')).toHaveValue('1960');
  await expect(caisse).toContainText(/CEPE 46,6\s%/);
});

test('je choisis ma direction régionale et je compare', async ({ page }) => {
  await page.goto('/education');
  await page.getByLabel('Ta direction régionale').selectOption('Korhogo');
  await expect(page).toHaveURL('/education?direction=korhogo');
  await expect(page.locator('#direction')).toContainText(/36,2\s%/);
  await expect(page.locator('#directions li')).toHaveCount(41);
  await expect(page.locator('#directions li').last()).toContainText('Touba');
  await page.getByRole('button', { name: 'CEPE' }).click();
  await expect(page.getByRole('button', { name: 'CEPE' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#directions li').first()).toContainText(/Abidjan 1\s*96,0\s%/);
});

test('un lien ouvre directement une année ou une direction', async ({ page }) => {
  await page.goto('/education?annee=1983#annee');
  await expect(page.getByLabel('Année')).toHaveValue('1983');
  await page.goto('/education?direction=man#direction');
  await expect(page.getByLabel('Ta direction régionale')).toHaveValue('man');
  await expect(page.locator('#direction')).toBeInViewport();
  await page.goto('/education?direction=inconnue');
  await expect(page.getByLabel('Ta direction régionale')).toHaveValue('abidjan-1');
});

test('je regarde une rentrée et ma région', async ({ page }) => {
  await page.goto('/education');
  await page.getByRole('link', { name: 'Écoles, élèves et enseignants' }).click();
  const caisse = page.locator('#rentree');
  await expect(caisse).toBeInViewport();
  await expect(caisse).toContainText(/Primaire 5\s056\s647/);
  await page.getByLabel('Rentrée').fill('2019');
  await expect(caisse).toContainText('Année scolaire 2019-2020');
  await expect(caisse).toContainText('n.d.');
  await page.getByLabel('Rentrée').fill('1990');
  await expect(caisse).toContainText('Écris une année entre 2010 et 2024.');

  await page.getByLabel('Ta région').selectOption('Poro');
  await expect(page).toHaveURL('/education?region=poro');
  await expect(page.locator('#region')).toContainText(/193\s490/);
  await expect(page.locator('#remplies li')).toHaveCount(33);
  await expect(page.locator('#remplies li').first()).toContainText('Bounkani');
  await page.getByRole('button', { name: 'Collège et lycée' }).click();
  await expect(page.locator('#remplies')).toContainText('56 élèves en moyenne');
});

test('un lien garde la rentrée, la région et la direction ensemble', async ({ page }) => {
  await page.goto('/education?rentree=2015&direction=man&region=tonkpi#region');
  await expect(page.locator('#region')).toBeInViewport();
  await expect(page.getByLabel('Rentrée')).toHaveValue('2015');
  await expect(page.getByLabel('Ta région')).toHaveValue('tonkpi');
  await page.getByLabel('Ta région').selectOption('Bafing');
  await expect(page).toHaveURL(/direction=man&region=bafing/);
  await expect(page.getByLabel('Ta direction régionale')).toHaveValue('man');
});

test('sur un petit téléphone, rien ne déborde des caisses', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/education?direction=ferkessedougou&region=indenie-djuablin');
  await expect(page.getByLabel('Ta direction régionale')).toHaveValue('ferkessedougou');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
    const cellules = caisses.flatMap((c) => {
      const face = c.lastElementChild!.getBoundingClientRect();
      return [...c.lastElementChild!.querySelectorAll('h2, h3 b, td, th, dd, li > *, li b, input, select, button')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
    });
    return { vus: cellules.length, trop: cellules.filter((c) => c.droite > 0) };
  });
  expect(vus).toBeGreaterThan(300);
  expect(trop).toEqual([]);
});
