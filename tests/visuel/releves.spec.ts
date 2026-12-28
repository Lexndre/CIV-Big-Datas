import { expect, test } from '@playwright/test';

test("j'entre des prix, la règle répond", async ({ page }) => {
  await page.goto('/releves');
  const essai = page.locator('#essai');
  await expect(essai).toContainText(/Oui\s:\s950\sF/);
  await essai.getByLabel('Prix 1, en francs').fill('');
  await expect(essai).toContainText('Il manque 1 prix sur 5');
  await essai.getByLabel('Prix 1, en francs').fill('9000 F');
  await expect(essai.getByLabel('Prix 1, en francs')).toHaveValue('9000');
  await expect(essai).toContainText('À revérifier');
  await essai.getByLabel("Redemandé sur place, c'est bien le prix").check();
  await expect(essai).toContainText(/Oui\s:\s1\s000\sF/);
  // Un nouveau prix se confirme à son tour.
  await essai.getByLabel('Prix 2, en francs').fill('100');
  await expect(essai).toContainText('À revérifier');
});

test('un prix monte, la moyenne le suit et le milieu ne bouge pas', async ({ page }) => {
  await page.goto('/releves');
  const bloc = page.locator('#milieu');
  const [milieu, moyenne] = [bloc.locator('dd').first(), bloc.locator('dd').last()];
  const avant = [await milieu.textContent(), await moyenne.textContent()];
  await bloc.getByRole('slider').press('End');
  await expect(moyenne).not.toHaveText(avant[1]!);
  await expect(milieu).toHaveText(avant[0]!);
});

test('un prix de nourriture vieillit avant un loyer', async ({ page }) => {
  await page.goto('/releves#age');
  const bloc = page.locator('#age');
  const etat = (nom: string) => bloc.getByRole('listitem').filter({ hasText: nom }).locator('b');
  await bloc.getByRole('slider').fill('4');
  await expect(etat('Nourriture')).toHaveText('Hors des calculs');
  await expect(etat('Loyers')).toHaveText('À jour');
});
