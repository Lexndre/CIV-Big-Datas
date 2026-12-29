import { expect, test } from '@playwright/test';

test('je choisis ma ville et un produit', async ({ page }) => {
  await page.goto('/prix-du-marche');
  const ligne = (nom: string) => page.locator('#villes').getByRole('row', { name: nom });
  await expect(ligne('Riz importé')).toContainText(/595\sF/);
  await page.getByLabel('Ta ville').selectOption('Aboisso');
  await expect(page).toHaveURL('/prix-du-marche#aboisso');
  await expect(ligne('Tomate')).toContainText('n.d.');
  await page.getByRole('button', { name: 'Manioc doux' }).click();
  await expect(page.getByRole('button', { name: 'Manioc doux' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Manioc doux, ville par ville' })).toBeVisible();
  await expect(page.getByText('Pas de prix cette semaine')).toContainText('Aboisso');
  await expect(page.locator('#comparer li')).toHaveCount(23);
  // Un lien partagé rouvre la même ville.
  await page.reload();
  await expect(page.getByLabel('Ta ville')).toHaveValue('aboisso');
});

test('un relevé de plus d’un mois est signalé', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-20T12:00:00Z'));
  await page.goto('/prix-du-marche');
  await expect(page.getByRole('main').getByText('dans 24 villes')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-21T12:00:00Z'));
  await page.reload();
  await expect(page.getByText('Les prix ont pu changer.')).toBeVisible();
});

test('sur un petit téléphone, rien ne déborde des caisses', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/prix-du-marche#ouangolodougou');
  for (const produit of ['Riz importé', 'Bœuf']) {
    await page.getByRole('button', { name: produit }).click();
    const trop = await page.locator('main article').evaluateAll((caisses) =>
      caisses.flatMap((c) => {
        const face = c.lastElementChild!.getBoundingClientRect();
        return [...c.lastElementChild!.querySelectorAll('td, li b, li span, select')].filter((e) => e.getBoundingClientRect().right > face.right - 20 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent);
      }),
    );
    expect(trop).toEqual([]);
  }
});
