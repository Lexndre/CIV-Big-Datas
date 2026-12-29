import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

const carte = (page: Page) => page.getByRole('img', { name: /Carte des quartiers/ });
const fiche = (page: Page, nom: string) => page.getByRole('heading', { level: 2, name: nom, exact: true });
/** Le déplacement de la carte, pour savoir si elle a bougé. */
const place = (page: Page) => carte(page).locator('g').first().getAttribute('transform');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/abidjan');
  await carte(page).waitFor();
});

const commune = (page: Page) => page.getByLabel('Ou choisis une commune');

test('un clic ouvre la commune, un second ouvre le quartier', async ({ page }) => {
  await carte(page).scrollIntoViewIfNeeded();
  const viser = async (nom: string) => {
    const b = (await carte(page).getByText(nom, { exact: true }).boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  };
  await viser('COCODY');
  await expect(fiche(page, 'Cocody')).toBeVisible();
  await expect(commune(page)).toHaveValue('commune-cocody');
  // Seuls les quartiers de la commune choisie sont nommés.
  await expect(carte(page).getByText('Angré', { exact: true })).toBeVisible();
  await expect(carte(page).getByText('Macaci', { exact: true })).toHaveCount(0);
  await viser('Angré');
  await expect(fiche(page, 'Angré')).toBeVisible();
  await expect(page.getByText('Quartier de la commune de')).toContainText('Cocody');
});

test('la recherche dit la commune et y emmène', async ({ page }) => {
  await page.getByLabel('Quel quartier cherches-tu ?').fill('bietri');
  const reponse = page.getByRole('button', { name: /Biétri.*Marcory/ });
  await reponse.click();
  await expect(fiche(page, 'Biétri')).toBeVisible();
  await expect(carte(page).locator('[data-choisie=Marcory]')).toHaveCount(1);
  await page.getByLabel('Quel quartier cherches-tu ?').fill('xyzxyz');
  await expect(page.getByText('Aucun quartier de ce nom')).toBeVisible();
});

test('les désaccords et les homonymes sont signalés', async ({ page }) => {
  await page.getByLabel('Quel quartier cherches-tu ?').fill('djorogobite');
  await page.getByRole('button', { name: /Djorogobité.*Cocody/ }).click();
  await expect(page.getByText('Les sources se contredisent. OpenStreetMap')).toContainText('Abobo');
});

test('la carte se déplace, se zoome, et la molette fait défiler la page', async ({ page }) => {
  await carte(page).scrollIntoViewIfNeeded();
  const b = (await carte(page).boundingBox())!;
  const [x, y] = [b.x + 300, Math.max(b.y, 0) + 250];
  const depart = await place(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 40, { steps: 4 });
  await page.mouse.up();
  const apres = await place(page);
  expect(apres).not.toBe(depart);
  // Un glissement n'ouvre pas de fiche.
  await expect(page.getByText('Touche une commune pour voir ses quartiers')).toBeVisible();
  await page.getByRole('button', { name: 'Agrandis la carte' }).click();
  await expect.poll(() => place(page)).not.toBe(apres);
  const zoome = await place(page);
  const defile = await page.evaluate(() => scrollY);
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(defile);
  expect(await place(page)).toBe(zoome);
});

test('un nom de la liste mène à sa place sur la carte', async ({ page }) => {
  await page.locator('#details').getByRole('searchbox').fill('Anoumabo');
  await page.locator('#details').getByRole('link', { name: 'Anoumabo' }).click();
  await expect(fiche(page, 'Anoumabo')).toBeVisible();
  await expect(carte(page)).toBeInViewport();
});

test('une adresse de commune ouvre la bonne fiche, et le clavier suffit', async ({ page }) => {
  await page.goto('/abidjan#commune-port-bouet');
  await expect(fiche(page, 'Port-Bouët')).toBeVisible();
  await commune(page).focus();
  await commune(page).selectOption('Attécoubé');
  await expect(fiche(page, 'Attécoubé')).toBeVisible();
});

test("l'accueil mène à la carte d'Abidjan", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Carte', exact: true }).click();
  await page.locator('main a[href="/abidjan"]').first().click();
  await expect(page).toHaveURL(/\/abidjan$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chaque quartier dans sa commune');
});

test('sur téléphone, la commune demandée tient dans la carte', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#x');
  await page.goto('/abidjan#commune-cocody');
  await expect(fiche(page, 'Cocody')).toBeVisible();
  const cadre = (await carte(page).boundingBox())!;
  const choisie = (await carte(page).locator('[data-choisie=Cocody]').boundingBox())!;
  expect(choisie.x).toBeGreaterThanOrEqual(cadre.x);
  expect(choisie.x + choisie.width).toBeLessThanOrEqual(cadre.x + cadre.width);
});

test('les petites rues arrivent quand on approche', async ({ page }) => {
  const demandes: string[] = [];
  page.on('request', (r) => demandes.push(r.url()));
  const rues = carte(page).locator('[data-rues]');
  await expect(rues).toHaveCount(0);
  await page.getByLabel('Quel quartier cherches-tu ?').fill('siporex');
  await page.getByRole('button', { name: 'Siporex Yopougon', exact: true }).click();
  await expect(carte(page).locator('[data-rues=Yopougon]')).not.toHaveCount(0);
  // Seules les communes visibles sont chargées.
  expect(demandes.some((u) => /yopougon/.test(u))).toBe(true);
  expect(demandes.some((u) => /anyama|songon/.test(u))).toBe(false);
});

test('un commissariat a son dessin et sa fiche', async ({ page }) => {
  // De loin, la carte ne montre que les quartiers.
  await expect(carte(page).locator('[data-service]')).toHaveCount(0);
  await commune(page).selectOption('Cocody');
  const dessins = carte(page).locator('[data-service=commissariat]');
  await expect(dessins).not.toHaveCount(0);
  await page.getByLabel('Quel quartier cherches-tu ?').fill('commissariat 8');
  await page.getByRole('button', { name: /8ᵉ arrondissement.*Cocody/ }).click();
  await expect(fiche(page, 'Commissariat du 8ᵉ arrondissement')).toBeVisible();
  await expect(page.getByText('Fiabilité').first()).toBeVisible();
  // Le clic sur un dessin ouvre la même fiche.
  await page.getByRole('link', { name: 'Cocody', exact: true }).first().click();
  await expect(fiche(page, 'Cocody')).toBeVisible();
  const b = (await dessins.last().boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.7);
  await expect(page.getByRole('heading', { level: 2, name: /^Commissa/ })).toBeVisible();
});

test('un hôpital a son dessin, et les cliniques attendent qu’on les choisisse', async ({ page }) => {
  await commune(page).selectOption('Cocody');
  await expect(carte(page).locator('[data-service=chu]')).toHaveCount(2);
  await expect(carte(page).locator('[data-service=clinique]')).toHaveCount(0);
  await page.goto('/abidjan#w91273250');
  await expect(fiche(page, 'CHU de Yopougon')).toBeVisible();
  await expect(page.getByText('il rouvre par étapes')).toBeVisible();
  await expect(carte(page).locator('[data-service=clinique]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cliniques', exact: true }).click();
  await expect(carte(page).locator('[data-service=clinique]')).not.toHaveCount(0);
});

test('un grand marché et une gare ont leur dessin et leur fiche', async ({ page }) => {
  await commune(page).selectOption('Adjamé');
  await expect(carte(page).locator('[data-service=grandmarche]')).not.toHaveCount(0);
  await expect(carte(page).locator('[data-service=marche]')).toHaveCount(0);
  await page.getByLabel('Quel quartier cherches-tu ?').fill('gare nord');
  await page.getByRole('button', { name: /Gare Nord SOTRA/ }).click();
  await expect(fiche(page, 'Gare Nord SOTRA, Adjamé')).toBeVisible();
});

test('la mairie et l’université ont leur dessin', async ({ page }) => {
  await commune(page).selectOption('Cocody');
  await expect(carte(page).locator('[data-service=mairie]')).toHaveCount(1);
  await expect(carte(page).locator('[data-service=universite]')).not.toHaveCount(0);
  await page.goto('/abidjan#n7888144687');
  await expect(fiche(page, 'Mairie d’Anyama')).toBeVisible();
  await expect(page.getByText('Place approximative')).toBeVisible();
});

test('une seule famille de points à la fois, chargée à la demande', async ({ page }) => {
  const demandes: string[] = [];
  page.on('request', (r) => demandes.push(r.url()));
  const bouton = (nom: string) => page.getByRole('button', { name: nom, exact: true });
  await expect(carte(page).locator('[data-points]')).toHaveCount(0);
  expect(demandes.some((u) => u.includes('abidjan-points'))).toBe(false);
  await bouton('Pharmacies').click();
  await expect(bouton('Pharmacies')).toHaveAttribute('aria-pressed', 'true');
  await expect(carte(page).locator('[data-points=pharmacie]')).toHaveCount(1);
  await expect(page.getByText(/^Pharmacies, tout le district/)).toBeVisible();
  await bouton('Banques').click();
  await expect(carte(page).locator('[data-points=pharmacie]')).toHaveCount(0);
  await expect(carte(page).locator('[data-points=banque]')).toHaveCount(1);
  // Une commune choisie ne garde que ses points, et les liste.
  await commune(page).selectOption('Plateau');
  await expect(page.getByText(/^Banques, Plateau/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: /^Banques/ })).toBeVisible();
  await expect(carte(page).locator('[data-service=banque]')).not.toHaveCount(0);
  await bouton('Banques').click();
  await expect(carte(page).locator('[data-points], [data-service=banque]')).toHaveCount(0);
});

test('une pharmacie se trouve par la recherche et par son adresse', async ({ page }) => {
  await page.getByLabel('Quel quartier cherches-tu ?').fill('pharmacie siporex');
  await page.getByRole('button', { name: /Pharmacie Siporex/ }).click();
  await expect(fiche(page, 'Pharmacie Siporex')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pharmacies', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // La même adresse, ouverte directement : les points ne sont pas encore chargés.
  await page.goto('/');
  await page.goto('/abidjan#n768587666');
  await expect(fiche(page, 'Pharmacie Siporex')).toBeVisible();
  // Une adresse inconnue laisse la carte utilisable.
  await page.goto('/');
  await page.goto('/abidjan#n999');
  await expect(page.getByText('Touche une commune pour voir ses quartiers')).toBeVisible();
});

test('les communes se colorient selon la population ou la densité', async ({ page }) => {
  const bouton = (nom: string) => page.getByRole('button', { name: nom, exact: true });
  const terre = (nom: string) => carte(page).locator(`[data-terre="${nom}"]`);
  await expect(bouton('Une couleur chacune')).toHaveAttribute('aria-pressed', 'true');
  const depart = await terre('Yopougon').getAttribute('fill');
  // Sur grand écran, les 13 communes sont nommées dès l'ouverture.
  for (const nom of await commune(page).locator('option').allTextContents())
    if (nom !== 'Tout le district') await expect(carte(page).getByText(nom.toUpperCase(), { exact: true })).toHaveCount(1);
  await bouton('Population').click();
  await expect(terre('Yopougon')).toHaveAttribute('fill', '#5a1a48');
  await expect(terre('Plateau')).toHaveAttribute('fill', '#dd9cc0');
  await bouton('Densité').click();
  await expect(terre('Koumassi')).toHaveAttribute('fill', '#5a1a48');
  await expect(terre('Songon')).toHaveAttribute('fill', '#dd9cc0');
  await expect(page.getByRole('list', { name: 'Légende : densité' }).getByRole('listitem')).toHaveCount(5);
  await expect(page.getByText(/^La lagune ne compte pas.*Source/)).toBeVisible();
  await bouton('Une couleur chacune').click();
  await expect(terre('Yopougon')).toHaveAttribute('fill', depart!);
});
