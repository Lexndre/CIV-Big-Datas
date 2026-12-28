import { expect, test, type Page } from '@playwright/test';

const DOMAINES = [
  ['Banques', '/banques', 'Où sont les guichets bancaires\u00a0?'],
  ['Pharmacies', '/pharmacies', 'Qui a une pharmacie près de chez soi\u00a0?'],
  ['Supermarchés', '/supermarches', 'Qui remplit nos paniers\u00a0?'],
  ['Santé', '/sante', 'Où se faire soigner\u00a0?'],
] as const;

const etats = (page: Page, selecteur: string) =>
  page.locator(selecteur).evaluateAll((els) => els.flatMap((e) => e.getAnimations().map((a) => a.playState)));

test('Pause arrête tout, Reprendre relance', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();
  const enCours = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  await expect.poll(enCours).toBe(0);
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect.poll(enCours).toBeGreaterThan(100);
});

test('Rejouer repart du début, et Pause marche encore ensuite', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => etats(page, '.arrivee')).toEqual(['finished']);
  await page.getByRole('button', { name: 'Pause' }).click();
  // Lu dans la page, juste après le clic : le délai du test ne compte pas.
  const debut = await page.getByRole('button', { name: 'Rejouer' }).evaluate(async (bouton: HTMLElement) => {
    bouton.click();
    await new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite)));
    return document.querySelector('.arrivee')!.getAnimations().map((a) => ({ etat: a.playState, temps: Number(a.currentTime) }));
  });
  expect(debut.map((a) => a.etat)).toEqual(['running']);
  expect(debut[0]!.temps).toBeLessThan(800);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(async () => new Set(await etats(page, '.arrivee, .roue, .defile, .ja'))).toEqual(new Set(['paused']));
});

test('le choix de la ville change le chiffre', async ({ page }) => {
  await page.goto('/');
  const resultat = page.locator('[aria-live=polite]');
  await expect(resultat).toContainText('44');
  for (const [ville, nombre] of [['Man', '11'], ['Abidjan', '678']] as const) {
    const bouton = page.getByRole('button', { name: ville, exact: true });
    await bouton.click();
    await expect(bouton).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[aria-pressed=true]')).toHaveCount(1);
    await expect(resultat).toContainText(nombre);
    await expect(resultat).toContainText(`à ${ville}`);
  }
});

for (const ecran of [{ width: 1280, height: 930 }, { width: 390, height: 844 }, { width: 667, height: 375 }]) {
  test(`les blocs tombent une fois visibles (${ecran.width} × ${ecran.height})`, async ({ page }) => {
    await page.setViewportSize(ecran);
    await page.goto('/');
    await page.waitForTimeout(300);
    expect(new Set(await etats(page, 'article'))).toEqual(new Set(['paused']));
    await page.locator('.attente').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY));
    await expect.poll(async () => new Set(await etats(page, 'article'))).toEqual(new Set(['finished']));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    expect(new Set(await etats(page, 'article'))).toEqual(new Set(['finished']));
  });
}

test('la scène dort hors de l’écran', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(async () => new Set(await etats(page, '.roue, .defile'))).toEqual(new Set(['paused']));
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => new Set(await etats(page, '.roue, .defile'))).toEqual(new Set(['running']));
});

test('sans animation si le visiteur le demande', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.getByRole('group', { name: /santé et école 4.119, argent et courses 957.*nature et culture/i })).toBeVisible();
  await expect(page.locator('article').last()).toHaveCSS('opacity', '1');
});

test('zones tactiles de 44 px, clavier et aucun appel extérieur', async ({ page }) => {
  const exterieurs: string[] = [];
  page.on('request', (r) => {
    if (!/^(http:\/\/localhost:4173|data:)/.test(r.url())) exterieurs.push(r.url());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const cibles = page.locator('a:visible, button:visible');
  const petites = await cibles.evaluateAll((els) =>
    els.map((e) => ({ t: e.textContent, h: e.getBoundingClientRect().height, l: e.getBoundingClientRect().width })).filter((c) => c.h < 44 || c.l < 44),
  );
  expect(petites).toEqual([]);
  const parcourues = new Set<string>();
  // Le nom du site et le bouton Menu sont déjà derrière nous.
  for (let i = 0; i < (await cibles.count()) - 2; i++) {
    await page.keyboard.press('Tab');
    const [nom, contour] = await page.evaluate(() => [document.activeElement!.textContent!, getComputedStyle(document.activeElement!).outlineStyle]);
    // Les caisses ont leur propre liseré, testé plus bas.
    const caisse = await page.evaluate(() => document.activeElement!.closest('svg') !== null);
    if (!caisse) expect(contour, nom).toBe('solid');
    parcourues.add(nom!);
  }
  expect(parcourues.size).toBeGreaterThanOrEqual(20);
  expect(exterieurs).toEqual([]);
});

for (const width of [360, 390, 768, 1024, 1280, 1920]) {
  test(`pas de défilement horizontal à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 9000; }));
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

const ARRETS: Record<string, string> = { Banques: 'Argent et courses', Pharmacies: 'Santé et école', Supermarchés: 'Argent et courses', Santé: 'Santé et école' };

test('le menu mène aux quatre domaines, puis au catalogue', async ({ page }) => {
  page.setDefaultTimeout(5000);
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Menu' });
  for (const [lien, chemin, question] of DOMAINES) {
    // Deux clics : l'arrêt, puis le sujet.
    const arret = menu.getByRole('button', { name: ARRETS[lien]! });
    await arret.click();
    await menu.getByRole('link', { name: lien, exact: true }).click();
    await expect(page).toHaveURL(chemin);
    await expect(arret).toHaveAttribute('aria-expanded', 'false');
    await expect(arret).toHaveAttribute('aria-current', 'true');
    await arret.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(question);
    await expect(menu.getByRole('link', { name: lien })).toHaveAttribute('aria-current', 'page');
  }
  await menu.getByRole('link', { name: 'Toutes les données' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Toutes les données');
});

test('un arrêt se ferme avec Échap, à côté, ou quand un autre s’ouvre', async ({ page }) => {
  await page.goto('/banques');
  const arret = (name: string) => page.getByRole('button', { name, exact: true });
  await arret('Santé et école').click();
  await arret('Argent et courses').click();
  await expect(page.locator('header [aria-expanded=true]')).toHaveCount(1);
  await page.getByRole('link', { name: 'Supermarchés', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(arret('Argent et courses')).toBeFocused();
  await expect(page.locator('header [aria-expanded=true]')).toHaveCount(0);
  // Un arrêt dit aussi ce qui arrive.
  await arret('Nature et culture').click();
  await expect(page.getByText(/^À venir.*Petites données/)).toBeVisible();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(page.locator('header [aria-expanded=true]')).toHaveCount(0);
});

test('sur téléphone, le menu montre toute la ligne et mène à un sujet en deux touches', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/pharmacies');
  const menu = page.getByRole('navigation', { name: 'Menu' });
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(menu.getByRole('listitem')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await menu.getByRole('link', { name: 'Supermarchés' }).click();
  await expect(page).toHaveURL('/supermarches');
  await expect(menu).toBeHidden();
});

const FAMILLES = [
  ['Santé et école', 'Pharmacies', '/pharmacies'],
  ['Argent et courses', 'Banques', '/banques'],
  ['Habitants et État', 'Numéros utiles', '/numeros-utiles'],
] as const;

for (const ecran of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  for (const [nom, sujet, chemin] of FAMILLES) {
    test(`la caisse ${nom} s'ouvre et montre ses sujets (${ecran.width} px)`, async ({ page }) => {
      page.setDefaultTimeout(5000);
      await page.setViewportSize(ecran);
      await page.goto('/');
      const caisse = page.getByRole('link', { name: new RegExp(`^${nom}.*Ouvre la caisse`) });
      // La dernière caisse se pose après 4 s : on laisse de la marge aux machines chargées.
      await expect.poll(() => etats(page, '.chute'), { timeout: 12_000 }).toEqual(Array(6).fill('finished'));
      // Clic au centre de la face avant : aucune autre caisse ne doit le voler.
      const { x, y } = await caisse.locator('text').first().evaluate((t) => {
        const r = t.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      await page.mouse.click(x, y);
      await expect(page.locator('[class*=ouverte]')).toHaveCount(1);
      // Seul le couvercle de la caisse choisie se lève.
      const leves = () => page.locator('.chute').evaluateAll((els) => els.map((e) => e.querySelector('[class*=couvercle]')).filter((c) => c && getComputedStyle(c).translate !== 'none').length);
      expect(await leves()).toBe(1);
      const carte = page.locator('[data-legendes] section', { has: page.getByRole('heading', { name: nom }) });
      await expect(carte).toBeFocused();
      const lien = carte.getByRole('link', { name: sujet });
      await expect(lien).toBeInViewport({ ratio: 1 });
      await lien.click();
      await expect(page).toHaveURL(chemin);
    });
  }
}

test('les caisses marchent au clavier et sans animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const caisse = page.getByRole('link', { name: /^Argent et courses.*Ouvre la caisse/ });
  await page.getByRole('link', { name: /^Santé et école.*Ouvre la caisse/ }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: /^Nature et culture.*Ouvre la caisse/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: /^Habitants et État.*Ouvre la caisse/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: /^Travail et économie.*Ouvre la caisse/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(caisse).toBeFocused();
  await expect(caisse.locator('[data-ajout]').first()).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  // La carte prend le clavier : le premier sujet est à une touche.
  await page.locator('#famille-argent-courses:focus').waitFor({ timeout: 5000 });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/banques');
});

test('les cartes et la bande finale mènent quelque part', async ({ page }) => {
  page.setDefaultTimeout(5000);
  await page.goto('/');
  await expect(page.locator('[data-legendes] a')).toHaveCount(21);
  await page.locator('[data-legendes] a', { hasText: 'Pharmacies' }).click();
  await expect(page).toHaveURL('/pharmacies');
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Regarde le code source' })).toHaveAttribute('href', /^https:\/\/github\.com\//);
  await page.getByRole('link', { name: 'Ajoute ta donnée' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bientôt');
});

for (const [width, height] of [[1430, 740], [1280, 640], [1024, 700], [1920, 760], [1440, 900]] as const) {
  test(`le gbaka tient dans une fenêtre de ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 9000; }));
    const bas = await page.locator('.arrivee .roue').first().evaluate((e) => e.parentElement!.getBoundingClientRect().bottom);
    expect(bas).toBeLessThan(height);
    // En fin de boucle, le décor couvre encore toute la largeur.
    const droite = await page.evaluate(() => {
      const bandes = [...document.querySelectorAll('svg.defile')];
      return Math.min(...bandes.map((b) => {
        const cadre = b.getBoundingClientRect();
        const anim = b.getAnimations()[0]!;
        anim.currentTime = Number(anim.effect!.getTiming().duration) - 1;
        const fin = b.getBoundingClientRect().right;
        return fin + (getComputedStyle(b).overflow === 'visible' ? cadre.width / 2 : 0);
      }));
    });
    expect(droite).toBeGreaterThanOrEqual(width);
  });
}

for (const ecran of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`« Ouvre les caisses » descend jusqu'aux blocs (${ecran.width} px)`, async ({ page }) => {
    await page.setViewportSize(ecran);
    await page.goto('/');
    await page.getByRole('link', { name: 'Ouvre les caisses', exact: true }).click();
    const haut = () => page.locator('#chez-toi').evaluate((e) => Math.abs(Math.round(e.getBoundingClientRect().top)));
    await expect.poll(haut).toBeLessThanOrEqual(1);
    await expect.poll(async () => new Set(await etats(page, 'article'))).toEqual(new Set(['finished']));
  });
}
