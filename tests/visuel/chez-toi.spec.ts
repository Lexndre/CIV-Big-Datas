import { expect, test, type Page } from '@playwright/test';

const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');
const lire = async (page: Page, selecteur: string) => net(await page.locator(selecteur).first().innerText());
const bloc = (page: Page, titre: string | RegExp) => page.locator('#chez-toi article', { has: page.getByRole('heading', { name: titre }) });

test('ton âge : les boutons et la règle changent le chiffre et les cent personnes', async ({ page }) => {
  await page.goto('/');
  const age = bloc(page, /quel âge/);
  const allumes = () => age.locator('path[fill="#f5b32a"]').count();
  await expect(age.locator('[aria-live=polite]')).toContainText('49');
  expect(await allumes()).toBe(49);
  await age.getByRole('button', { name: 'Un an de plus' }).click();
  await expect(age).toContainText(/21\sans/);
  await age.getByRole('slider', { name: 'Ton âge' }).focus();
  await page.keyboard.press('Home');
  await expect(age).toContainText(/À 5\sans, tu fais partie de la moitié la plus jeune/);
  await expect(age.getByRole('button', { name: 'Un an de moins' })).toBeDisabled();
  expect(await allumes()).toBe(13);
  // L'âge reste dans l'appareil.
  await page.reload();
  await expect(age).toContainText(/À 5\sans/);
});

test('la question du jour : une réponse, son explication, et une autre le lendemain', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-29T10:00:00Z');
  await page.goto('/');
  const question = bloc(page, /Tu le savais/);
  await expect(question).toContainText('Une nouvelle question chaque jour');
  const enonce = await question.locator('#question-du-jour').innerText();
  await expect(question.getByRole('button')).toHaveCount(4);
  await question.getByRole('button').nth(1).click();
  await expect(question.locator('[data-bonne]')).toHaveCount(1);
  await expect(question).toContainText(/Bien vu|Raté/);
  await expect(question).toContainText('Source');
  // On ne répond qu'une fois.
  await question.getByRole('button').nth(3).click({ force: true });
  await expect(question.getByRole('button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(question.locator('[data-bonne]')).toHaveCount(1);
  await page.clock.setFixedTime('2026-12-30T10:00:00Z');
  await page.reload();
  await expect(question.locator('[data-bonne]')).toHaveCount(0);
  expect(await question.locator('#question-du-jour').innerText()).not.toBe(enonce);
});

test('chaque situation montre trois chiffres, et ses liens arrivent au bon endroit', async ({ page }) => {
  await page.goto('/');
  const choix = page.getByRole('group', { name: /Tu fais quoi/ });
  await expect(choix.getByRole('button')).toHaveCount(5);
  await expect(bloc(page, "Ton mois d'étudiant, à Abidjan")).toContainText(/12\s700\sF/);
  const liens = new Set<string>();
  for (const bouton of await choix.getByRole('button').all()) {
    await bouton.click();
    await expect(bouton).toHaveAttribute('aria-pressed', 'true');
    const cartes = page.locator('#chez-toi article');
    await expect(cartes).toHaveCount(5);
    for (let i = 2; i < 5; i++) {
      expect(net(await cartes.nth(i).innerText())).toMatch(/Date : /);
      liens.add((await cartes.nth(i).getByRole('link').getAttribute('href'))!);
    }
  }
  expect(liens.size).toBe(15);
  await page.reload();
  await expect(choix.getByRole('button', { name: 'Je me lance' })).toHaveAttribute('aria-pressed', 'true');
  for (const lien of liens) {
    await page.goto(lien);
    await expect(page.locator(`[id="${lien.split('#')[1]}"]`), lien).toBeVisible();
  }
});

test('le compteur avance, et Pause l’arrête', async ({ page }) => {
  await page.goto('/');
  await page.locator('#chez-toi aside').scrollIntoViewIfNeeded();
  const total = async () => Number((await lire(page, '#chez-toi aside strong')).replace(/\D/g, ''));
  await expect.poll(total).toBeGreaterThan(1e6);
  const avant = await total();
  await expect.poll(total).toBeGreaterThan(avant);
  // Le bouton est en haut : on le presse sans bouger la page.
  await page.getByRole('button', { name: 'Pause' }).evaluate((b: HTMLElement) => b.click());
  const fige = await total();
  await page.waitForTimeout(700);
  expect(await total()).toBe(fige);
});

test('mouvement réduit : le compteur donne une minute, sans bouger', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const bande = page.locator('#chez-toi aside');
  await expect(bande).toContainText('En une minute, le pays produit');
  await expect(bande).toContainText(/110\s500\s000\sF/);
});

for (const width of [360, 600, 768, 1024, 1280, 1920]) {
  test(`toutes les situations tiennent dans ${width} px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('[aria-labelledby=question-du-jour] button').first().click();
    for (const bouton of await page.getByRole('group', { name: /Tu fais quoi/ }).getByRole('button').all()) {
      await bouton.click();
      const deborde = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // Un texte plus large que sa face : 28 px de marge de chaque côté.
        blocs: [...document.querySelectorAll('#chez-toi article strong, #chez-toi article dd:not([aria-hidden]), #chez-toi article dt, #chez-toi article button')]
          .filter((e) => e.getBoundingClientRect().right > e.closest('article')!.getBoundingClientRect().right - 20 || e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.textContent),
      }));
      expect(deborde, (await bouton.textContent())!).toEqual({ page: 0, blocs: [] });
    }
  });
}
