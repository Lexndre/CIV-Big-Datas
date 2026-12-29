import { expect, test, type Page } from '@playwright/test';
import { MOTS_DU_QUOTIDIEN } from '../../src/contenu/mots-du-quotidien';

const champ = (page: Page) => page.getByRole('searchbox', { name: /Que cherches-tu/ });
async function ouvrir(page: Page, chemin: string) {
  page.setDefaultTimeout(8000);
  await page.goto(chemin);
  await page.getByRole('button', { name: 'Cherche', exact: true }).click();
  await expect(champ(page)).toBeFocused();
}

test('depuis l’accueil, on trouve un quartier et on arrive dessus', async ({ page }) => {
  await ouvrir(page, '/');
  await champ(page).fill('angre');
  await page.getByRole('dialog').getByRole('link', { name: /^Angré Quartier/ }).click();
  await expect(page).toHaveURL(/\/abidjan\/cocody#/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cocody');
});

test('un résultat de liste ouvre la bonne liste, déjà filtrée', async ({ page }) => {
  await ouvrir(page, '/pharmacies');
  await champ(page).fill('pharmacies de Cocody');
  const lien = page.getByRole('dialog').getByRole('link', { name: /^Pharmacies, .* lignes?$/ }).first();
  const lignes = (await lien.textContent())!.match(/(\d+) ligne/)![1]!;
  await lien.click();
  await expect(page.locator('#details').getByRole('searchbox')).toHaveValue('cocody');
  await expect(page.locator('#details [aria-live=polite]')).toHaveText(new RegExp(`^${lignes} sur `));
  await expect(page.locator('#details')).toBeInViewport();
});

test('tous les chiffres trouvés s’ouvrent dans le catalogue', async ({ page }) => {
  await ouvrir(page, '/donnees');
  await champ(page).fill('cocody');
  await page.getByRole('link', { name: /^Vois les \d+ résultats/ }).and(page.locator('[href*="cherche=cocody"]')).click();
  await expect(page).toHaveURL('/donnees?cherche=cocody#catalogue');
  await expect(page.locator('#catalogue').getByRole('searchbox')).toHaveValue('cocody');
});

test('au clavier : flèches, Entrée et Échap', async ({ page }) => {
  await ouvrir(page, '/banques');
  await champ(page).fill('dentiste');
  await expect(page.getByRole('dialog').getByRole('link').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('dialog').getByRole('link').first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(champ(page)).toBeFocused();
  // Le premier Échap efface le texte, comme dans tout champ de recherche.
  await page.keyboard.press('Escape');
  await expect(champ(page)).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cherche', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await champ(page).fill('dentiste');
  await expect(page.getByRole('dialog').getByRole('link').first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/sante');
});

test('sans la carte, la recherche marche encore et le dit', async ({ page }) => {
  // Les données de la carte et son code portent le même nom : on ne coupe que les données, bien plus lourdes.
  await page.route(/assets\/abidjan-.*js/, async (r) => {
    const reponse = await r.fetch();
    return (await reponse.body()).length > 500_000 ? r.abort() : r.fulfill({ response: reponse });
  });
  await ouvrir(page, '/banques');
  await champ(page).fill('pharmacie');
  await expect(page.getByRole('dialog').getByRole('link', { name: /^Toutes les pharmacies/ }).first()).toBeVisible();
  await expect(page.getByText(/ne s'est pas chargée/)).toBeVisible();
});

test('sur téléphone : tout tient, et chaque cible fait 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Cherche', exact: true }).click();
  await champ(page).fill('marché treichville');
  const boite = page.getByRole('dialog');
  await expect(boite.getByRole('heading', { name: 'Chiffres' })).toBeVisible({ timeout: 8000 });
  expect(await boite.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  const petites = await boite.locator('a, button, input').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).map((e) => e.textContent));
  expect(petites).toEqual([]);
  await champ(page).fill('zzzzz');
  await expect(page.getByText(/^Rien trouvé/)).toBeVisible();
  // Jamais une page vide : les douze besoins.
  await expect(boite.getByRole('listitem')).toHaveCount(12);
  await boite.getByRole('link', { name: 'Je suis malade' }).click();
  await expect(page).toHaveURL('/besoins#malade');
});

test('la recherche se prépare seule : les premières lettres tapées ne se perdent pas', async ({ page }) => {
  const prete = page.waitForResponse((r) => /\/assets\/Dialogue-.*\.js$/.test(r.url()), { timeout: 8000 });
  await page.goto('/');
  // Prête : le fichier, les morceaux dont il dépend et ses styles.
  const adresse = (await prete).url();
  await page.evaluate((url) => import(url), adresse);
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel=stylesheet]')].every((l) => (l as HTMLLinkElement).sheet));
  // Un clic sans survol, comme au doigt.
  await page.getByRole('button', { name: 'Cherche', exact: true }).dispatchEvent('click');
  await page.keyboard.type('prix du riz');
  await expect(champ(page)).toHaveValue('prix du riz');
});

test('avant de taper, douze besoins ; une faute de frappe se corrige', async ({ page }) => {
  await ouvrir(page, '/');
  const boite = page.getByRole('dialog');
  await expect(boite.getByRole('listitem')).toHaveCount(12);
  await champ(page).fill('paludime');
  await expect(boite.getByText(/Voici «\spaludisme\s»/)).toBeVisible({ timeout: 8000 });
  await expect(boite.getByRole('link', { name: /^Le palu,/ })).toBeVisible();
});

// Une cinquantaine de pages : en trois parts, qui passent en même temps.
for (const part of [0, 1, 2])
  test(`chaque mot de tous les jours mène à un endroit qui existe (${part + 1} sur 3)`, async ({ page }) => {
    test.setTimeout(40_000);
    const liens = MOTS_DU_QUOTIDIEN.map(([lien]) => lien.split('#'));
    for (const chemin of [...new Set(liens.map(([c]) => c!))].filter((_, i) => i % 3 === part)) {
      await page.goto(chemin);
      await page.getByRole('heading', { level: 1 }).waitFor();
      for (const [c, ancre] of liens) if (ancre && c === chemin && c !== '/demarches') await expect(page.locator(`[id="${ancre}"]`), `${chemin}#${ancre}`).toBeAttached();
    }
  });
