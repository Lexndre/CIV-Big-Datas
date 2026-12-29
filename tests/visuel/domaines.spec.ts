import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const PAGES = ['/cout-de-la-vie', '/banques', '/pharmacies', '/supermarches', '/sante', '/carte', '/carte/gbeke', '/villes/bouake', '/villes/yamoussoukro', '/comparer', '/comparer/regions', '/comparer/communes', '/abidjan', '/abidjan/cocody', '/abidjan/songon', '/donnees', '/a-propos', '/numeros-utiles', '/demarches', '/prix-officiels', '/prix-du-marche', '/transport', '/population', '/education', '/culture', '/telephone', '/logement', '/vie-publique', '/calculs', '/releves', '/releves/fiche', '/releves/questions', '/releves/coupures', '/quartier', '/famille', '/se-soigner', '/securite', '/nature', '/metiers', '/grandes-villes', '/agriculture', '/travail'];

for (const chemin of PAGES) {
  test(`${chemin} : largeurs, zones tactiles, contraste, aucun appel extérieur`, async ({ page }) => {
    const soucis: string[] = [];
    page.on('request', (r) => {
      if (!/^(http:\/\/localhost:4173|data:)/.test(r.url())) soucis.push(`appel ${r.url()}`);
    });
    page.on('pageerror', (e) => soucis.push(`erreur ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') soucis.push(`console ${m.text()}`);
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(chemin);
    await page.getByRole('heading', { level: 1 }).waitFor();
    for (const width of [360, 390, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} px`).toBeLessThanOrEqual(width);
      const petites = await page.locator('a, button, select, input, summary').evaluateAll((els) =>
        els
          .filter((e) => e.checkVisibility())
          // Une case à cocher se touche sur toute son étiquette.
          .map((e) => ({ t: e.textContent?.slice(0, 40), zone: (e.closest('label') ?? e).getBoundingClientRect() }))
          .map(({ t, zone }) => ({ t, h: zone.height, l: zone.width }))
          .filter((c) => c.h < 44 || c.l < 44),
      );
      expect(petites, `${width} px`).toEqual([]);
    }
    const contrastes = await page.evaluate(() => {
      const lire = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
      const clarte = (c: number[]) => {
        const [r, v, b] = c.map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * v! + 0.0722 * b!;
      };
      const faibles: string[] = [];
      for (const e of document.querySelectorAll('body *')) {
        if (e.closest('svg') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
        let fond: Element | null = e;
        while (fond && lire(getComputedStyle(fond).backgroundColor)[3] === 0) fond = fond.parentElement;
        if (!fond) continue;
        const [a, b] = [getComputedStyle(e).color, getComputedStyle(fond).backgroundColor].map((c) => clarte(lire(c).slice(0, 3)));
        const rapport = (Math.max(a!, b!) + 0.05) / (Math.min(a!, b!) + 0.05);
        if (rapport < 4.5) faibles.push(`${rapport.toFixed(2)} ${e.textContent!.slice(0, 40)}`);
      }
      return faibles;
    });
    expect(contrastes).toEqual([]);
    expect(soucis).toEqual([]);
  });
}

test('recherche sans accents, filtre et téléchargement', async ({ page }) => {
  page.setDefaultTimeout(5000);
  await page.goto('/pharmacies');
  const compte = page.locator('#details [aria-live=polite]');
  await expect(compte).toHaveText(/^683 sur 683$/);
  await page.getByRole('searchbox').fill('sainte marie COCODY');
  await expect(compte).not.toHaveText(/^683 /);
  const n = parseInt((await compte.textContent())!);
  expect(n).toBeGreaterThan(0);
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Télécharge en CSV' }).click()]);
  expect(fichier.suggestedFilename()).toBe('pharmacies-abidjan.csv');
  expect(readFileSync(await fichier.path(), 'utf8').trim().split('\r\n')).toHaveLength(n + 1);
  await page.getByRole('searchbox').fill('zzzz');
  await expect(page.getByText('Rien trouvé')).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await page.getByLabel('Commune').selectOption('Plateau');
  await expect(compte).toHaveText(/^22 sur 683$/);
  await page.getByRole('button', { name: /Communes et régions/ }).click();
  await expect(page.locator('#details [aria-live=polite]')).toHaveText(/^46 sur 46$/);
});

test('une fiche montre sa source, ses dates et sa fiabilité', async ({ page }) => {
  await page.goto('/banques');
  const ligne = page.locator('#details tbody tr').first();
  await expect(ligne).toContainText('Relevée le 23/12/2026, pas encore vérifiée');
  await expect(ligne.locator('td[data-nom=Fiabilité]')).toHaveText(/^[ABCD]$/);
});

test('le catalogue trouve une petite donnée et mène à sa place', async ({ page }) => {
  page.setDefaultTimeout(5000);
  await page.goto('/donnees');
  await page.getByRole('searchbox').fill('seule pharmacie folon');
  const lignes = page.locator('tbody tr');
  await expect(lignes).toHaveCount(1);
  await lignes.getByRole('link').click();
  await expect(page).toHaveURL('/pharmacies#folon');
  await expect(page.locator('#folon')).toBeInViewport();
});

test('une page qui ne se charge pas le dit', async ({ page }) => {
  await page.route(/assets\/banques.*js/, (r) => r.abort());
  await page.goto('/banques');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("Cette page ne s'est pas chargée");
  await page.getByRole('button', { name: 'Santé et école' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Santé', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Où se faire soigner');
});
