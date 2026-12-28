import { expect, test } from '@playwright/test';

test('du district au département, sur la carte et dans la liste', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.locator('[data-lieu]')).toHaveCount(33);
  await page.getByRole('button', { name: 'Départements 111' }).click();
  await expect(page.locator('[data-lieu]')).toHaveCount(111);
  await page.getByRole('button', { name: 'Districts 14' }).click();
  await page.getByRole('button', { name: /^Savanes/ }).click();
  await expect(page).toHaveURL(/niveau=districts&lieu=savanes/);
  await expect(page.getByText("Ce district n'a plus d'administration")).toBeVisible();
  await expect(page.locator('[data-choisi=savanes]')).toBeVisible();
  await page.getByRole('button', { name: /^Poro/ }).click();
  await page.getByRole('button', { name: /^Korhogo/ }).click();
  await expect(page).toHaveURL(/niveau=departements&lieu=korhogo/);
  await expect(page.getByRole('heading', { name: 'Korhogo' })).toBeVisible();
  await page.getByRole('button', { name: 'Reviens à la liste' }).click();
  await expect(page.getByRole('heading', { name: '111 départements' })).toBeVisible();
});

test('un clic sur la carte choisit, un second relâche', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/carte');
  const nom = page.locator('svg text', { hasText: /^Hambol$/ });
  await nom.scrollIntoViewIfNeeded();
  const clic = async () => {
    const b = (await nom.boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  };
  await clic();
  await expect(page.getByRole('heading', { name: 'Hambol' })).toBeVisible();
  await clic();
  await expect(page.getByRole('heading', { name: '33 régions' })).toBeVisible();
});

test('une carte masquée un instant garde sa place', async ({ page }) => {
  await page.goto('/carte?lieu=poro');
  const main = page.locator('main');
  const groupe = page.locator('svg[aria-label^="Carte de la"] > g');
  await expect(page.locator('[data-choisi=poro]')).toBeVisible();
  await main.evaluate((e) => void (e.style.display = 'none'));
  await page.waitForTimeout(100);
  await main.evaluate((e) => void (e.style.display = ''));
  await page.getByRole('button', { name: 'Reviens à la liste' }).click();
  await expect(page.getByRole('heading', { name: '33 régions' })).toBeVisible();
  await page.waitForTimeout(600);
  expect(await groupe.getAttribute('transform')).not.toContain('NaN');
});

test('les couleurs disent un chiffre, et le lien garde les choix', async ({ page }) => {
  await page.goto('/carte?niveau=departements&couleur=evolution');
  await expect(page.getByRole('button', { name: 'Depuis 2014' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('list', { name: 'Légende' }).getByRole('listitem')).toHaveCount(5);
  await page.getByRole('searchbox', { name: 'Cherche un nom' }).fill('tabou');
  await page.getByRole('button', { name: /^Tabou/ }).click();
  await expect(page).toHaveURL(/couleur=evolution.*lieu=tabou|lieu=tabou.*couleur=evolution/);
  await page.getByRole('button', { name: 'Par district' }).click();
  await expect(page.getByRole('list', { name: 'Légende' })).toHaveCount(0);
});

test('le menu mène à la carte du pays, puis à Abidjan et retour', async ({ page }) => {
  await page.goto('/population');
  if ((page.viewportSize()?.width ?? 0) < 900) await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Carte', exact: true }).click();
  await expect(page).toHaveURL('/carte');
  await page.getByRole('link', { name: "Les quartiers d'Abidjan" }).click();
  await expect(page).toHaveURL('/abidjan');
  await page.getByRole('link', { name: 'Reviens à la carte du pays' }).click();
  await expect(page).toHaveURL('/carte');
});

for (const largeur of [360, 768])
  test(`rien ne dépasse à ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 800 });
    for (const suite of ['', '?niveau=departements&couleur=evolution', '?niveau=districts&lieu=sassandra-marahoue']) {
      await page.goto(`/carte${suite}`);
      await expect(page.locator('[data-lieu]').first()).toBeAttached();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largeur);
    }
  });
