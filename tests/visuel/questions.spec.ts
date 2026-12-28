import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 800 } });

async function commencer(page: Page, sujet: RegExp) {
  await page.getByRole('button', { name: sujet }).click();
  await page.getByLabel(/^Tu habites où/).selectOption('Abobo');
  await page.getByLabel(/^Tu as quel âge/).selectOption('25 à 34 ans');
  await page.getByRole('button', { name: 'Commencer' }).click();
  // Sans accord, on n'avance pas.
  await expect(page.getByText('question 1 sur 7')).toHaveCount(0);
  await page.getByLabel(/^J'ai 18 ans ou plus/).check();
  await page.getByRole('button', { name: 'Commencer' }).click();
}

test('je réponds, je reviens en arrière, je passe, et le fichier ne dit pas qui je suis', async ({ page }) => {
  await page.goto('/releves/questions');
  await commencer(page, /^Ton trajet/);
  await expect(page.getByRole('heading', { name: /^Tu vas où/ })).toBeFocused();
  await page.getByRole('button', { name: 'Au travail' }).click();
  await expect(page.getByText('question 2 sur 7')).toBeVisible();
  await page.getByRole('button', { name: 'Retour' }).click();
  await expect(page.getByRole('button', { name: 'Au travail' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Au travail' }).click();
  await page.getByRole('button', { name: 'Gbaka' }).click();
  for (let i = 3; i < 7; i++) {
    await expect(page.getByText(`question ${i} sur 7`)).toBeVisible();
    await page.getByRole('button', { name: 'Je préfère ne pas répondre' }).click();
  }
  await page.getByRole('button', { name: /^300 à 499/ }).click();
  await expect(page.locator('#questions')).toContainText('Tes réponses sont gardées');
  await expect(page.locator('#reponses')).toContainText('1 sur 30');

  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger' }).click();
  const lignes = readFileSync(await (await attente).path(), 'utf8').trimEnd().split('\r\n');
  expect(lignes).toHaveLength(8);
  expect(lignes[7]).toMatch(/^1;trajet;\d{4}-\d\d;Abobo;25 à 34 ans;prix;.*;300 à 499 F$/);

  await page.reload();
  await expect(page.locator('#reponses')).toContainText('1 sur 30');
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await page.getByRole('button', { name: 'Oui, tout effacer' }).click();
  await expect(page.locator('#reponses')).not.toContainText('1 sur 30');
});

test('arrêter en route ne garde rien', async ({ page }) => {
  await page.goto('/releves/questions');
  await commencer(page, /^Ton métier/);
  // Un double appui ne répond qu'à une question, même si la suivante arrive entre les deux.
  const couture = (await page.getByRole('button', { name: 'Couture' }).boundingBox())!;
  await page.waitForTimeout(450);
  await page.mouse.click(couture.x + 40, couture.y + 20);
  await page.waitForTimeout(80);
  await page.mouse.click(couture.x + 40, couture.y + 20);
  await page.waitForTimeout(450);
  await expect(page.getByText('question 2 sur 7')).toBeVisible();
  await page.getByRole('button', { name: 'Tout arrêter' }).click();
  await expect(page.getByRole('heading', { name: 'Choisis un sujet' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Télécharger' })).toHaveCount(0);
});

test('sans réseau, les deux pages s’ouvrent, chacune avec sa réserve', async ({ page, context }) => {
  for (const chemin of ['/releves/fiche', '/releves/questions']) {
    await page.goto(chemin);
    await expect(page.getByText(/^Prêt/)).toBeVisible();
  }
  await context.setOffline(true);
  await page.goto('/releves/questions');
  await commencer(page, /^Chez toi/);
  await expect(page.getByText('question 1 sur 7')).toBeVisible();
  await page.goto('/releves/fiche');
  await expect(page.getByRole('button', { name: 'Garder ce prix' })).toBeVisible();
});
