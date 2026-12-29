import { expect, test } from '@playwright/test';

test('je calcule mon mois et je vois si l’abonnement est moins cher', async ({ page }) => {
  await page.goto('/transport');
  const mois = page.locator('#mois');
  const eleve = mois.getByRole('row', { name: 'Élève' });
  await expect(mois).toContainText(/8\s800\sF/);
  await expect(eleve).toContainText(/Tu\sgagnes 5\s800\sF/);
  await page.getByRole('button', { name: 'Express' }).click();
  await expect(page.getByRole('heading', { name: 'Ton mois en Express' })).toBeVisible();
  await expect(mois).toContainText(/22\s000\sF/);
  // Rien ne dit que chaque formule couvre l'Express : la condition reste au-dessus des gains.
  await expect(mois.getByText('si la formule couvre ta ligne')).toBeVisible();
  await page.locator('#mois').getByLabel('Trajets par jour').fill('');
  await expect(mois).toContainText('Écris tes trajets pour voir le prix.');
  await expect(eleve).toContainText(/Dès 7\strajets/);
});

test('sur un petit téléphone, rien ne déborde des caisses', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/transport');
  await page.locator('#mois').getByLabel('Trajets par jour').fill('20');
  await page.evaluate(() => document.fonts.ready);
  const { vus, trop } = await page.locator('main article').evaluateAll((caisses) => {
    const cellules = caisses.flatMap((c) => {
      const face = c.lastElementChild!.getBoundingClientRect();
      return [...c.lastElementChild!.querySelectorAll('td, th, li strong, li b, input')].map((e) => ({ texte: e.textContent, droite: e.getBoundingClientRect().right - face.right + 20 }));
    });
    return { vus: cellules.length, trop: cellules.filter((c) => c.droite > 0) };
  });
  expect(vus).toBeGreaterThan(40);
  expect(trop).toEqual([]);
});

test('je vois ce qu’on paie à Cocody depuis mon arrêt', async ({ page }) => {
  await page.goto('/transport#taxis-cocody');
  const taxis = page.locator('#taxis-cocody');
  await taxis.getByLabel('Tu pars de').selectOption('La Vie');
  await expect(taxis.locator('dl > div').first()).toContainText(/200\sFSaint-JeanBlockhaus/);
  await page.goto('/lignes#numeros-bus');
  await expect(page.locator('#numeros-bus dl > div').last()).toContainText(/500\sF715719/);
});

test('je vois la part de mon salaire et de ma journée qui part dans le trajet', async ({ page }) => {
  await page.goto('/transport#part');
  const part = page.locator('#part');
  await expect(part).toContainText(/11,7\s% de ton salaire/);
  await expect(part).toContainText(/2\sh\s01 par jour/);
  await part.getByLabel("Prix de l'aller-retour").fill('1000');
  await expect(part).toContainText(/29,3\s% de ton salaire\s: 22\s000\sF par mois/);
  await part.getByLabel('Ton salaire par mois').fill('');
  await expect(part).toContainText('Écris ton salaire pour voir la part.');
  const selon = page.locator('#selon-le-trajet');
  await expect(selon.getByRole('listitem').first()).toContainText(/Le bus.*11,7\s%/);
  await selon.getByRole('button', { name: "Agent de l'État" }).click();
  await expect(selon.getByRole('listitem').first()).toContainText(/2,4\s%/);
});

test('je cherche ma ligne et je la vois sur la carte', async ({ page }) => {
  await page.goto('/lignes');
  const bloc = page.locator('#chercher');
  await bloc.getByLabel('Un quartier, une gare, un numéro').fill('aéroport sud');
  await bloc.getByRole('button', { name: /^06/ }).click();
  await expect(page).toHaveURL(/ligne=\d+/);
  await expect(bloc.getByRole('img', { name: /Bus 06, de Aéroport à Gare Sud/ })).toBeVisible();
  await bloc.getByRole('button', { name: 'Gbaka', exact: true }).click();
  await expect(bloc).toContainText('Aucune ligne notée');
  await bloc.getByLabel('Un quartier, une gare, un numéro').fill('bingerville');
  await expect(bloc.getByRole('listitem').first()).toContainText('Bingerville');
  await expect(bloc).toContainText("Le chemin exact n'est pas encore dessiné");
});

test('je choisis ma ligne de wôrô-wôrô, puis ma ville de départ en car', async ({ page }) => {
  await page.goto('/transport');
  const woro = page.locator('#woro-woro');
  await expect(woro.getByRole('row')).toHaveCount(8);
  await expect(woro).toContainText(/30\s800\sF par mois/);
  await woro.getByLabel('Ligne').selectOption({ label: 'Riviera 2 – Angré' });
  await expect(woro.getByRole('row', { name: 'Fin de la ligne' })).toContainText('n.d.');
  await expect(woro).toContainText(/13\s200\sF par mois/);
  await page.goto('/transport#cars');
  await expect(page).toHaveURL(/\/lignes#cars$/);
  const cars = page.locator('#cars');
  await expect(cars.getByRole('listitem').filter({ hasText: 'Yamoussoukro' })).toContainText(/4\s000\sFVIP 9\s100\sF/);
  await expect(cars.getByRole('listitem').filter({ hasText: 'estimation' })).toHaveCount(2);
  await cars.getByRole('button', { name: 'Depuis Bouaké' }).click();
  await expect(cars.getByRole('listitem')).toHaveCount(22);
  await expect(cars.getByRole('listitem').filter({ hasText: 'Korhogo' })).toContainText(/5\s000\sF/);
});
