import { expect, test, type Page } from '@playwright/test';
import { PRATIQUES } from '../../src/domaines/registre';

/** Des réglages qui montrent les textes les plus longs de certaines pages. */
const REGLAGES: Record<string, string> = {
  '/economie': '?annee=1980&etat=2012&jadis=1960&jour=1980&budget=2012',
  '/sport': '?can=2006&club=san-pedro&jeux=paralympiques&mondial=2006',
  '/traditions': '?annee=2016&jours=2028',
  '/manger': '?base=viandes',
  '/logement': '?lieu=sassandra-marahoue&question=terre&taille=trois',
  '/terrain': '?terrain=plateau',
  '/eau-et-courant': '?appareil=fer&zone=interieur&mesure=barrages',
  '/elections': '?vote=2015&assemblee=2011&sorte=referendums',
  '/qui-fait-quoi': '?sujet=construire&niveau=senat',
};

/** Tout ce qui dépasse de la face de sa caisse, ou du bord de la page. */
const depasse = (page: Page) =>
  page.locator('main article').evaluateAll((caisses) => {
    const morceaux = caisses.flatMap((c) => {
      const face = c.lastElementChild!.getBoundingClientRect();
      return [...c.lastElementChild!.querySelectorAll('h2, h3, strong, th, td, dt, dd, dd small, li, li span, li b, li small, button, input, select, svg')].filter((e) => e.checkVisibility()).map((e) => ({ texte: e.textContent!.slice(0, 60), droite: Math.round(e.getBoundingClientRect().right - face.right + 10) }));
    });
    // Le texte d'une case de la CAN tient dans sa case.
    const cases = [...document.querySelectorAll('#can li button')].map((b) => ({ texte: b.textContent, droite: b.scrollWidth - b.clientWidth }));
    // Aucun nom n'écrase la ligne du dessous.
    const lignes = [...document.querySelectorAll('#secteurs li, #densite li')].map((l) => ({ texte: l.textContent, droite: l.scrollHeight - l.clientHeight - 1 }));
    return { vus: morceaux.length, trop: [...morceaux, ...cases, ...lignes].filter((m) => m.droite > 0), page: document.documentElement.scrollWidth };
  });

for (const largeur of [360, 768])
  for (const { chemin } of PRATIQUES.filter((p) => p.id !== 'numeros-utiles'))
    test(`${chemin} à ${largeur} px : rien ne déborde des caisses`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: largeur, height: 900 });
      for (const choix of ['', REGLAGES[chemin]].filter((c) => c !== undefined)) {
        await page.goto(`${chemin}${choix}`);
        await page.getByRole('heading', { level: 1 }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const { vus, trop, page: large } = await depasse(page);
        expect(large, choix).toBe(largeur);
        expect(vus).toBeGreaterThan(10);
        expect(trop, choix).toEqual([]);
        // Le sommaire a six liens au plus, chacun mène à un bloc, et un nom de bloc ne sert qu'une fois.
        const { sauts, doubles } = await page.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
          return { sauts: [...document.querySelectorAll('h1 ~ p a[href^="#"]')].map((a) => a.getAttribute('href')!.slice(1)), doubles: ids.filter((id, i) => ids.indexOf(id) !== i) };
        });
        expect(sauts.length).toBeLessThanOrEqual(6);
        for (const id of sauts) await expect(page.locator(`[id="${id}"]`), id).toBeAttached();
        expect(doubles).toEqual([]);
      }
    });

/** Les pages encore trop pleines, et le chantier qui les coupera. */
const TROP_PLEINES: Record<string, number> = { '/transport': 14 };

for (const { chemin } of PRATIQUES)
  test(`${chemin} : douze blocs et dix écrans au plus`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(chemin);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.locator('main article').count()).toBeLessThanOrEqual(TROP_PLEINES[chemin] ?? 12);
    // Les écrans se comptent jusqu'au dernier bloc : la liste des sources vient après.
    const bas = await page.locator('main article').evaluateAll((blocs) => Math.max(...blocs.map((b) => b.getBoundingClientRect().bottom + scrollY)));
    expect(bas / 800).toBeLessThanOrEqual(10);
  });

// Trois colonnes ou une seule : jamais deux et un trou.
test("l'argent de l'État tient sur une rangée, ou sur trois", async ({ page }) => {
  await page.goto('/economie');
  for (const [largeur, rangees] of [[360, 3], [768, 1]] as const) {
    await page.setViewportSize({ width: largeur, height: 900 });
    const lignes = () => page.locator('#etat h3').evaluateAll((h) => new Set(h.map((e) => Math.round(e.parentElement!.getBoundingClientRect().top))).size);
    await expect.poll(lignes).toBe(rangees);
  }
});
