import { expect, test } from '@playwright/test';

test('un papier, un cas, et le chemin vers les papiers qui manquent', async ({ page }) => {
  await page.goto('/demarches');
  await page.getByRole('link', { name: /^Carte d'identité/ }).click();
  await expect(page).toHaveURL('/demarches#cni-premiere');
  await expect(page.getByRole('heading', { level: 2, name: "Carte d'identité" })).toBeInViewport();
  const cas = page.getByRole('navigation', { name: /^Ton cas/ });
  await cas.getByRole('link', { name: 'Carte perdue' }).click();
  await expect(cas.getByRole('link', { name: 'Carte perdue' })).toHaveAttribute('aria-current', 'true');
  await page.getByRole('checkbox', { name: 'La déclaration de perte' }).check();
  // Un autre cas repart avec des cases vides.
  await cas.getByRole('link', { name: 'Première demande' }).click();
  await expect(page.getByRole('checkbox', { name: "Le reçu d'enrôlement" })).toBeVisible();
  await expect(cas.getByRole('link', { name: 'Première demande' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
  await page.getByRole('link', { name: /^Comment l'avoir : Un certificat de nationalité/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Certificat de nationalité' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 2, name: "Carte d'identité" })).toBeVisible();
});

test('sur téléphone, la recherche ouvre la fiche demandée', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demarches#passeport-mineur');
  await expect(page.getByRole('heading', { level: 2, name: 'Passeport' })).toBeInViewport();
  await expect(page.getByText('Une autorisation parentale légalisée à la mairie')).toBeVisible();
});
