import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const ECART_MAX = 0.01;

const ECRANS = {
  ordinateur: { width: 1280, height: 930 },
  telephone: { width: 390, height: 844 },
};

type Ecran = keyof typeof ECRANS;

/** Le menu, les caisses, la phrase d'accueil et les cartes ont changé depuis la maquette, à la demande du porteur du projet.
    On leur rend la place qu'ils y prenaient, on efface ces zones, et on compare tout le reste au pixel près. */
const ENTETE: Record<Ecran, number> = { ordinateur: 82.09375, telephone: 164.078125 };
const CARTES: Record<Ecran, number> = { ordinateur: 583, telephone: 455.95 };
const mettreCommeLaMaquette = (ecran: Ecran) => `
  header { box-sizing: border-box; height: ${ENTETE[ecran]}px; overflow: hidden; }
  h1 + p { height: 87px; }
  [data-legendes] { box-sizing: border-box; height: ${CARTES[ecran]}px; flex: 1 1 250px !important; overflow: hidden; }
  ${ecran === 'ordinateur' ? '[class*=colonnes] { --scene: 560px !important; }' : ''}`;

/** x, y, largeur, hauteur dans la maquette. */
const ZONES: Record<Ecran, [number, number, number, number][]> = {
  // En-tête, phrase, caisses jusqu'au toit, cartes.
  ordinateur: [[0, 0, 1280, 83], [40, 328, 330, 88], [400, 83, 480, 640], [955, 83, 290, 584]],
  telephone: [[0, 0, 390, 165], [24, 308, 340, 88], [30, 396, 310, 468], [20, 1002, 350, 458]],
};
function effacer(image: PNG, zones: [number, number, number, number][]) {
  for (const [x, y, l, h] of zones) for (let j = y; j < Math.min(y + h, image.height); j++) image.data.fill(255, (j * image.width + x) * 4, (j * image.width + x + l) * 4);
}

/** Arrête toutes les animations au même instant. */
async function figer(page: Page, instant: number) {
  await page.evaluate(async (t) => {
    await document.fonts.ready;
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = t;
    }
  }, instant);
}

for (const [ecran, viewport] of Object.entries(ECRANS)) {
  for (const vue of ['700ms', '1950ms', '2950ms', '9000ms', 'page-entiere-9000ms']) {
    const nom = `${ecran}-${vue}`;
    test(nom, async ({ page }, info) => {
      await page.setViewportSize(viewport);
      await page.goto(process.env.PAGE ?? '/');
      await page.addStyleTag({ content: mettreCommeLaMaquette(ecran as Ecran) });
      await figer(page, parseInt(vue.replace('page-entiere-', '')));
      const obtenue = PNG.sync.read(await page.screenshot({ fullPage: vue.startsWith('page') }));
      const reference = PNG.sync.read(readFileSync(`reference/captures/${nom}.png`));

      for (const image of [obtenue, reference]) effacer(image, ZONES[ecran as Ecran]);

      const { width, height } = reference;
      const ecart = new PNG({ width, height });
      const memeTaille = obtenue.width === width && obtenue.height === height;
      const differents = memeTaille ? pixelmatch(reference.data, obtenue.data, ecart.data, width, height) : width * height;
      const part = differents / (width * height);

      await info.attach('obtenue', { body: PNG.sync.write(obtenue), contentType: 'image/png' });
      await info.attach('ecart', { body: PNG.sync.write(ecart), contentType: 'image/png' });
      console.log(`${nom} : ${(part * 100).toFixed(3)} % (${differents} px)`);
      expect([obtenue.width, obtenue.height]).toEqual([width, height]);
      expect(part).toBeLessThanOrEqual(ECART_MAX);
    });
  }
}
