import { expect, test } from '@playwright/test';

test('je calcule ce qu’on retire de ma paie', async ({ page }) => {
  await page.goto('/travail');
  const bloc = page.locator('#ta-paie');
  await bloc.getByLabel(/Ton salaire brut/).fill('200000');
  await expect(bloc).toContainText(/186\s900\sF/);
  await page.locator('#prive').getByRole('button', { name: "Avec de l'expérience" }).click();
  await expect(page).toHaveURL(/prive=confirme/);
});

test('mon année d’université change les frais et la bourse', async ({ page }) => {
  await page.goto('/etudes');
  const bloc = page.locator('#universite');
  await expect(bloc).toContainText(/30\s000\sF/);
  await bloc.getByRole('button', { name: 'Doctorat' }).click();
  await expect(bloc).toContainText(/90\s000\sF/);
  await expect(bloc).toContainText(/50\s000\sF par mois/);
  await expect(page.locator('#bourse')).toBeVisible();
});

test('je compte mes sacs de ciment dans ma ville', async ({ page }) => {
  await page.goto('/logement?ville=korhogo');
  const bloc = page.locator('#ciment');
  await expect(bloc).toContainText(/5\s450\sF/);
  await bloc.getByLabel(/Combien de sacs/).fill('10');
  await expect(bloc).toContainText(/54\s500\sF/);
});

test('je partage la récolte de cacao avec un métayer', async ({ page }) => {
  await page.goto('/agriculture');
  const bloc = page.locator('#planteur');
  await expect(bloc).not.toContainText('Pour le métayer');
  await bloc.getByRole('button', { name: 'La moitié au métayer' }).click();
  await expect(bloc).toContainText('Pour le métayer');
  await page.locator('#elevage').getByRole('button', { name: 'Volailles' }).click();
  await expect(page.locator('#elevage')).toContainText(/149\s174\s871/);
});

test('je passe d’une grande ville à l’autre', async ({ page }) => {
  await page.goto('/villes');
  await expect(page.locator('#faits')).toContainText(/7\s768\s858 tonnes/);
  await page.getByRole('group', { name: 'Choisis une ville' }).getByRole('button', { name: 'Man' }).click();
  await expect(page.locator('#habitants')).toContainText(/241\s969/);
  await expect(page.locator('#vivre')).toContainText('n.d.');
  await expect(page.getByRole('link', { name: 'Sa région sur la carte' })).toHaveAttribute('href', '/carte/tonkpi');
});

test('je compare les départements', async ({ page }) => {
  await page.goto('/elections');
  const bloc = page.locator('#departements');
  await expect(bloc.getByRole('listitem').first()).toContainText('Sinématiali');
  await bloc.getByRole('button', { name: 'Le score du premier' }).click();
  await expect(bloc.getByRole('listitem').first()).toContainText('Dikodougou');
});
