import { expect, test } from '@playwright/test';

test('je choisis une musique et je vois ses artistes', async ({ page }) => {
  await page.goto('/musique');
  const genres = page.locator('#musiques');
  await expect(genres).toContainText('Magic System');
  await genres.getByRole('button', { name: 'Reggae' }).click();
  await expect(page).toHaveURL(/musique=reggae/);
  await expect(genres).toContainText('Alpha Blondy');
  await expect(genres).not.toContainText('Magic System');
  await genres.getByRole('button', { name: 'Rap ivoire' }).click();
  await expect(genres).toContainText('Kiff No Beat');
});

test('je lis les concerts, les prix, les labels et les droits', async ({ page }) => {
  await page.goto('/musique#musiques');
  await expect(page.locator('#musique')).toBeInViewport();
  await expect(page.locator('#concerts')).toContainText(/Himra, 2026/);
  await expect(page.locator('#concerts')).toContainText("Aucun n'est un comptage officiel.");
  await expect(page.locator('#primud')).toContainText(/2024\s*Roseline Layo/);
  await expect(page.locator('#maisons dt')).toHaveCount(12);
  await expect(page.locator('#promoteurs')).toContainText('Tikerama');
  await expect(page.locator('#droits')).toContainText(/252\s386\sF par personne/);
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, la musique tient dans ses caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const genre of ['pionniers', 'reggae', 'zouglou', 'coupe-decale', 'rap', 'varietes']) {
      await page.goto(`/musique?musique=${genre}`);
      await expect(page.locator('#ecoutes li')).toHaveCount(10);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const trop = await page.locator('#musique article').evaluateAll((caisses) =>
        caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, dt, dd, li b, button')].filter((e) => e.getBoundingClientRect().right > face.right - 17).map((e) => e.textContent);
        }),
      );
      expect(trop, genre).toEqual([]);
    }
  });
