import { expect, test } from '@playwright/test';
import nos from '../../donnees/nos-releves.json' with { type: 'json' };

test('« Coût de la vie » compte le mois avec le prix du visiteur', async ({ page }) => {
  await page.goto('/cout-de-la-vie');
  const mois = page.locator('#mois');
  await expect(mois).toContainText(/22\s000\sF/);
  await mois.getByLabel('Prix du plat').fill('500');
  await mois.getByLabel('Plats par jour').fill('2');
  await mois.getByLabel('Jours par mois').fill('30');
  await expect(mois).toContainText(/30\s000\sF/);
  await expect(mois).toContainText(/40\s%/);
  await mois.getByLabel('Prix du plat').fill('');
  await expect(mois.locator('strong').first()).toHaveText(/^0\sF$/);
});

test('un plat sans prix écrit n.d. et mène à la fiche, déjà réglée', async ({ page }) => {
  await page.goto('/cout-de-la-vie');
  const placali = page.locator('#placali');
  await expect(placali.getByText('n.d.', { exact: true })).toHaveCount(2);
  await placali.getByRole('link', { name: /Noter un prix/ }).click();
  await expect(page).toHaveURL(/\/releves\/fiche\?produit=placali/);
  await expect(page.getByText('Avec sa sauce, sans viande ni poisson en plus').first()).toBeVisible();
});

test('les petites dépenses s\'ajoutent sur un mois', async ({ page }) => {
  await page.goto('/cout-de-la-vie#petites');
  const bloc = page.locator('#petit-a-petit');
  await expect(bloc.locator('strong').first()).toHaveText(/^7\s890\sF$/);
  for (const [nom, n] of [["Sachets d'eau", '0'], ['Savons', '0'], ['Lessive', '0'], ['Téléphone', '0'], ['Couches', '5']] as const) await bloc.getByLabel(nom).fill(n);
  await expect(bloc.locator('strong').first()).toHaveText(/^16\s650\sF$/);
  await expect(page.locator('#sachet')).toContainText(/400 fois/);
});

test('la coiffure se compte sur un an, et quatre salons ne suffisent pas', async ({ page }) => {
  await page.goto('/cout-de-la-vie#services');
  const total = page.locator('#coiffure strong').first();
  await expect(total).toHaveText(/^48\s000\sF$/);
  await page.locator('#coiffure').getByLabel('Personnes').fill('3');
  await expect(total).toHaveText(/^144\s000\sF$/);
  await page.locator('#coiffure').getByLabel('Prix de la coiffure').fill('');
  await expect(total).toHaveText(/^0\sF$/);
  await expect(page.locator('#coupe-homme')).toContainText(/Yopougon4 salons, il en faut 5n\.d\./);
  await page.locator('#charge').getByRole('link', { name: /Noter un prix/ }).click();
  await expect(page).toHaveURL(/produit=charge/);
});

test('quatre budgets, et un montant écrit change le mois', async ({ page }) => {
  await page.goto('/cout-de-la-vie#budgets');
  const bloc = page.locator('#un-budget');
  const total = bloc.locator('strong').first();
  await expect(total).toHaveText(/^20\s900\sF$/);
  await bloc.getByRole('button', { name: 'Un étudiant' }).click();
  await expect(bloc.getByRole('button', { name: 'Un étudiant' })).toHaveAttribute('aria-pressed', 'true');
  await expect(total).toHaveText(/^32\s700\sF$/);
  await expect(bloc).toContainText(/Il manque12\s700\sF/);
  await bloc.getByLabel('La chambre').fill('0');
  await expect(total).toHaveText(/^26\s700\sF$/);
  // Chaque vie garde ses montants.
  await bloc.getByRole('button', { name: 'Un élève' }).click();
  await expect(total).toHaveText(/^20\s900\sF$/);
});

test("l'indice du garba : rien sans relevés, 110 après un deuxième mois plus cher", async ({ page }) => {
  await page.goto('/cout-de-la-vie#indice');
  const suivi = page.locator('#suivi');
  if (nos.releves.length === 0) await expect(suivi.getByText('n.d.', { exact: true })).toHaveCount(3);
  await page.locator('#lire').getByLabel("Aujourd'hui").fill('600');
  await expect(page.locator('#lire strong')).toHaveText('120');

  // Des prix d'essai, donnés seulement à cette page.
  const releves = ['2027-01', '2027-02'].flatMap((mois, m) => [0, 1, 2, 3, 4].map((i) => ({ id: `${m}${i}`, produit: 'garba', prix: m ? 550 : 500, quantite: 1, commune: 'Abobo', endroit: i % 2 ? 'Gare' : 'Marché', vendeur: 'Étal ou table', date: `${mois}-1${i}` })));
  await page.route(/\/nos-releves-[^/]*\.js$/, (r) => r.fulfill({ contentType: 'text/javascript', body: `export default ${JSON.stringify({ essai: { produit: 'garba', communes: ['Abobo', 'Yopougon'] }, releves, confirmes: [] })};` }));
  await page.reload();
  const abobo = suivi.getByRole('listitem').filter({ hasText: 'Abobo' }).first();
  await expect(abobo.locator('strong')).toHaveText('110');
  await expect(abobo).toContainText(/\+\s10\s% depuis janvier 2027/);
  await expect(suivi).toContainText('Il en faut 3, il y en a 1');
});
