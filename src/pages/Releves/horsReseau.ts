/** Garde la fiche dans le téléphone, pour l'ouvrir au marché sans réseau. Ne concerne aucune autre page. */
import { CHEMIN_FICHE } from '../../domaines/registre';

/** Le même nom que dans public/fiche.js. */
const RESERVE = 'fiche-de-releve';

const possible = () => import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window;

/** Vrai quand la page et tout ce qu'elle a chargé sont gardés. */
export async function garderLaPage(): Promise<boolean> {
  if (!possible()) return false;
  try {
    await navigator.serviceWorker.register('/fiche.js', { scope: CHEMIN_FICHE });
    const reserve = await caches.open(RESERVE);
    if (!navigator.onLine) return Boolean(await reserve.match(CHEMIN_FICHE));
    await document.fonts.ready;
    const charges = [...new Set(performance.getEntriesByType('resource').map((r) => new URL(r.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/')).map((u) => u.pathname))];
    const page = await fetch(CHEMIN_FICHE);
    const texte = await page.clone().text();
    const voulus = [...texte.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]!);
    // Le site a changé pendant la visite : la prochaine ouverture gardera la nouvelle version.
    if (!page.ok || !voulus.length || !voulus.every((v) => charges.includes(v))) return Boolean(await reserve.match(CHEMIN_FICHE));
    await reserve.addAll(charges);
    await reserve.put(CHEMIN_FICHE, page);
    const utiles = new Set([CHEMIN_FICHE, ...charges]);
    for (const r of await reserve.keys()) if (!utiles.has(new URL(r.url).pathname)) await reserve.delete(r);
    return true;
  } catch {
    return false;
  }
}
