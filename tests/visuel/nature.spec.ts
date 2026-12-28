import { expect, test } from '@playwright/test';

test('la page s\'ouvre sur le mois en cours, et je change de ville', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-15T10:00:00'));
  await page.goto('/nature');
  const mois = page.locator('#mois');
  await expect(mois).toContainText('Juin à Abidjan');
  await expect(mois).toContainText(/260\smm de pluie dans le mois/);
  await mois.getByRole('button', { name: 'Korhogo' }).click();
  await mois.getByRole('button', { name: /^Août/ }).click();
  await expect(page).toHaveURL(/ville=korhogo&mois=8/);
  await expect(mois).toContainText('Août à Korhogo');
  await expect(mois).toContainText(/Le mois le plus mouillé\s*Août, 205\smm/);
});

test('je remonte les années, pour la chaleur, l\'air et la forêt', async ({ page }) => {
  await page.goto('/nature');
  const annees = page.locator('#annees');
  await expect(annees).toContainText(/27,4\s°C en 2024/);
  await annees.getByLabel('Année', { exact: true }).fill('1927');
  await expect(annees).toContainText(/−\s0,8\s°C/);
  await annees.getByRole('button', { name: "L'air" }).click();
  await expect(annees).toContainText("La limite conseillée par l'OMS");
  await annees.getByLabel('Année', { exact: true }).fill('1950');
  await expect(annees).toContainText('Écris une année entre 1990 et 2023.');
  const foret = page.locator('#foret');
  await foret.getByLabel('Année', { exact: true }).fill('2000');
  await expect(foret).toContainText(/61\s626\skm²/);
});

test('les cent carrés et les parcs', async ({ page }) => {
  await page.goto('/nature');
  const sol = page.locator('#sol');
  await expect(sol.locator('ul').first().locator('li')).toHaveCount(100);
  await sol.getByRole('button', { name: 'Parcs et réserves' }).click();
  await expect(sol.locator('ul').first().locator('li')).toHaveCount(100);
  await expect(sol).toContainText(/La forêt\s*32 carrés/);
  const parcs = page.locator('#parcs');
  await parcs.getByRole('button', { name: /^Taï/ }).click();
  await expect(parcs).toContainText('hippopotames nains');
  await parcs.getByRole('button', { name: 'Réserves', exact: true }).click();
  await expect(parcs).toContainText('Réserve, Haut Bandama');
  await expect(page).toHaveURL(/parc=reserve-haut-bandama/);
  await page.locator('#orages').getByRole('link', { name: "Les numéros d'urgence" }).click();
  await expect(page).toHaveURL('/numeros-utiles');
});

for (const largeur of [360, 768])
  test(`à ${largeur} px, rien ne déborde des caisses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    for (const choix of ['', '?ville=san-pedro&mois=6&mesure=co2&foret=1990&terres=campagne&parc=reserve-abokouamekro']) {
      await page.goto(`/nature${choix}`);
      await expect(page.locator('#mots dt')).toHaveCount(12);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largeur);
      const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
        const morceaux = caisses.flatMap((c) => {
          const face = c.lastElementChild!.getBoundingClientRect();
          return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, dt, dd, li span, li b, button, input')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 18 }));
        });
        return { vus: morceaux.length, trop: morceaux.filter((m) => m.droite > 0) };
      });
      expect(vus).toBeGreaterThan(150);
      expect(trop, choix).toEqual([]);
    }
  });
