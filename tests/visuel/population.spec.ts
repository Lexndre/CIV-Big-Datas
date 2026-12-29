import { expect, test } from '@playwright/test';

test('je regarde mon âge, ma région et ma ville', async ({ page }) => {
  await page.goto('/population');
  const ages = page.locator('#ages');
  await expect(ages).toContainText(/75,6\s% des habitants ont moins de 35\sans/);
  await page.getByLabel('Ton âge').fill('22');
  await expect(ages).toContainText(/2\s997\s759 habitants ont entre 20 et 24\sans, soit 10,2\s%/);
  await page.getByLabel('Ton âge').fill('90');
  await expect(ages).toContainText(/62\s023 habitants ont 85\sans ou plus/);

  await page.getByLabel('Ta région').selectOption('Poro');
  await expect(page).toHaveURL('/population?region=poro');
  await expect(page.locator('#region')).toContainText(/1\s040\s461/);
  await expect(page.locator('#region')).toContainText('8e sur 33');

  await page.getByLabel('Ta ville').fill('odienne');
  await expect(page.locator('#villes li')).toHaveCount(1);
  await expect(page.locator('#villes li')).toContainText('Kabadougou');
  await page.getByLabel('Ta ville').fill('zzz');
  await expect(page.locator('#villes')).toContainText('Aucune sous-préfecture ne porte ce nom.');
});

test('un lien ouvre directement une région ou une ville', async ({ page }) => {
  await page.goto('/population?region=poro#region');
  await expect(page.getByLabel('Ta région')).toHaveValue('poro');
  await expect(page.locator('#region')).toBeInViewport();
  await page.goto('/population?ville=Tabou#villes');
  await expect(page.getByLabel('Ta ville')).toHaveValue('Tabou');
  await expect(page.locator('#villes')).toBeInViewport();
  await page.goto('/population?region=inconnue');
  await expect(page.getByLabel('Ta région')).toHaveValue('abidjan');
});

test('je regarde l’année de ma naissance, au clavier ou sur la courbe', async ({ page }) => {
  await page.goto('/population');
  await page.getByRole('link', { name: 'Avec les années' }).click();
  const caisse = page.locator('#annee');
  await expect(page.locator('#evolution')).toBeInViewport();
  await expect(caisse).toContainText(/En 1990, le pays comptait 12,2\smillions d'habitants/);
  await page.getByLabel('Année', { exact: true }).fill('1960');
  await expect(caisse).toContainText(/37,2\sans/);
  await page.getByLabel('Année', { exact: true }).fill('19');
  await expect(caisse).toContainText('Écris une année entre 1960 et 2024.');
  // Tout à droite de la courbe : la dernière année.
  const zone = (await caisse.locator('svg').first().boundingBox())!;
  await page.mouse.click(zone.x + 2, zone.y + 40);
  await expect(page.getByLabel('Année', { exact: true })).toHaveValue('1960');
  await page.mouse.click(zone.x + zone.width - 2, zone.y + 40);
  await expect(page.getByLabel('Année', { exact: true })).toHaveValue('2024');
  await expect(caisse).toContainText(/62,1\sans/);
});

test('sur un petit téléphone, rien ne déborde des caisses', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/population?region=indenie-djuablin');
  await page.getByLabel('Ton âge').fill('100');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
    const cellules = caisses.flatMap((c) => {
      const face = c.lastElementChild!.getBoundingClientRect();
      return [...c.lastElementChild!.querySelectorAll('h2, strong, td, th, h3 b, li > *, input, select')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
    });
    return { vus: cellules.length, trop: cellules.filter((c) => c.droite > 0) };
  });
  expect(vus).toBeGreaterThan(150);
  expect(trop).toEqual([]);
  // Rien ne sort de sa ligne non plus : un nombre ne passe pas sur la région suivante.
  const debordent = await page.locator('main article li').evaluateAll((lignes) => lignes.filter((l) => l.scrollHeight > l.clientHeight + 1).map((l) => l.textContent));
  expect(debordent).toEqual([]);
});

test('je trouve mon prénom baoulé avec ma date de naissance', async ({ page }) => {
  await page.goto('/peuples');
  await page.getByRole('link', { name: 'Les prénoms' }).click();
  const caisse = page.locator('#prenoms');
  await expect(caisse).toBeInViewport();
  await page.getByLabel('Ta date de naissance').fill('2000-02-29');
  await expect(caisse).toContainText(/C'est un mardi\s: Kouadio pour un garçon, Adjoua pour une fille\./);
  await page.getByLabel('Ta date de naissance').fill('');
  await expect(caisse).toContainText('Chez les Baoulé');
  await expect(page.locator('#langues tbody tr')).toHaveCount(14);
  await expect(page.locator('#religions tbody tr').first()).toContainText('42,5');
});
