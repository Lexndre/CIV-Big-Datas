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
  const zone = (await caisse.locator('svg').first().boundingBox())!;
  await page.mouse.click(zone.x + 2, zone.y + 40);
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

test('sur un petit téléphone, rien ne déborde des caisses', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/education?direction=ferkessedougou');
  await expect(page.getByLabel('Ta direction régionale')).toHaveValue('ferkessedougou');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
    const cellules = caisses.flatMap((c) => {
      const face = c.lastElementChild!.getBoundingClientRect();
      return [...c.lastElementChild!.querySelectorAll('h2, h3 b, td, th, dd, li > *, input, select, button')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
    });
    return { vus: cellules.length, trop: cellules.filter((c) => c.droite > 0) };
  });
  expect(vus).toBeGreaterThan(130);
  expect(trop).toEqual([]);
});
