// Compare notre page à reference/gbaka.html, forme par forme et texte par texte.
// À la demande du porteur du projet, le menu, les caisses, leurs cartes et l'espace du dessous ont changé depuis, et les douze besoins sont venus après : on ne les compare plus.
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Accueil } from '../../src/pages/Accueil/Accueil';

/** `data-ajout` : liseré et intérieur des caisses, invisibles tant qu'on n'y touche pas. */
const AJOUT = '[data-ajout], [data-ajout] *';
const FORMES = 'path, rect, circle, ellipse, text';
const HERITES = ['fill', 'stroke', 'opacity', 'transform'];
const CLASSES = /^(arrivee|chute|ombre|tasse|moteur|balance|roue|fruit|defile|passe|vg|vd|ja|jb|za|zb|br|saute|clig)$/;

/** « .60 », « 0.6 » et « 0.600 » deviennent identiques. */
const nombres = (s: string) =>
  s.replace(/-?\d*\.?\d+/g, (n) => String(Math.round(Number(n) * 1000) / 1000 || 0)).replace(/\s+/g, ' ');

const attributs = (e: Element) =>
  [...e.attributes]
    .filter((a) => !['class', 'style', 'clip-path', 'filter', 'id'].includes(a.name))
    .map((a) => `${a.name}=${nombres(a.value)}`)
    .sort()
    .join(' ');

const animation = (e: Element) => {
  const classes = [...e.classList].filter((c) => CLASSES.test(c));
  const style = (e.getAttribute('style') ?? '')
    .split(';')
    .map((r) => r.trim().replace(/:\s*/, ':'))
    .filter((r) => /^(transform-origin|animation-)/.test(r));
  const references = ['clip-path', 'filter'].filter((a) => e.hasAttribute(a));
  return [...classes, ...style.map(nombres), ...references].sort().join(' ');
};

/** Une forme, avec tout ce qu'elle reçoit de ses groupes. */
function decrire(forme: Element): string {
  const chaine: string[] = [];
  for (let e = forme.parentElement; e && e.tagName !== 'svg'; e = e.parentElement) {
    const herite = HERITES.filter((a) => e.hasAttribute(a)).map((a) => `${a}=${nombres(e.getAttribute(a)!)}`);
    const tout = [...herite, animation(e)].filter(Boolean).join(' ');
    if (tout) chaine.unshift(tout);
  }
  const texte = forme.tagName === 'text' ? forme.textContent!.replace(/\u00a0/g, ' ') : '';
  return `${chaine.join(' > ')} | ${forme.tagName} ${attributs(forme)} ${animation(forme)} ${texte}`;
}

const cadre = (svg: Element) => `${nombres(svg.getAttribute('viewBox')!)} ${animation(svg)}`;

const lire = (html: string) => new JSDOM(html).window.document;
const reference = lire(readFileSync('reference/gbaka.html', 'utf8').replace(/base64,[^)]*/g, ''));
const page = lire(
  renderToStaticMarkup(
    <MemoryRouter>
      <Accueil />
    </MemoryRouter>,
  ),
);

/** Les caisses et leurs ombres (`.balance`), et les zones qui découpent ces ombres. */
const CAISSES = '.balance *, clipPath *';
/** Dans la référence, la rue est la première section, l'espace du dessous la deuxième. */
const DESSOUS = 'section:nth-of-type(2)';
/** Sans le menu, l'espace du dessous, ni les pointes des anciennes légendes. */
const svgs = (d: Document) => [...d.querySelectorAll('svg')].filter((e) => !e.closest(`header, .legende, ${DESSOUS}`));
/** Le gbaka est le seul dessin qui porte des caisses. */
const gbaka = (svg: Element) => svg.querySelector('.balance') !== null;

describe('fidélité à la référence', () => {
  it('a les mêmes SVG, dans le même ordre', () => {
    expect(svgs(page).map(cadre)).toEqual(svgs(reference).map(cadre));
  });

  it.each(svgs(reference).map((svg, i) => [i, cadre(svg)] as const))('SVG %i (%s) : mêmes formes', (i) => {
    const formes = (d: Document) => {
      const svg = svgs(d)[i]!;
      return [...svg.querySelectorAll(FORMES)].filter((f) => !f.matches(AJOUT) && !(gbaka(svg) && f.matches(CAISSES))).map(decrire);
    };
    expect(formes(page)).toEqual(formes(reference));
  });

  it('a les mêmes textes', () => {
    const textes = (d: Document) => {
      d.querySelectorAll(`script, style, title, svg, header, .legende, h1 + p, ${DESSOUS}, [aria-labelledby=tu-cherches]`).forEach((e) => e.remove());
      return d.body.textContent!.replace(/\s+/g, '');
    };
    expect(textes(page)).toBe(textes(reference));
  });
});
