/** Garde une fiche dans le téléphone, pour l'ouvrir au marché sans réseau. Ne concerne aucune autre page. */
import { useEffect, useState } from 'react';

const possible = () => import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window;

/** Vrai quand la page et tout ce qu'elle a chargé sont gardés. */
async function garderLaPage(chemin: string): Promise<boolean> {
  if (!possible()) return false;
  try {
    await navigator.serviceWorker.register('/hors-reseau.js', { scope: chemin });
    // Une réserve par page : en refaire une ne touche pas l'autre.
    const reserve = await caches.open(`hors-reseau${chemin}`);
    const deja = async () => Boolean(await reserve.match(chemin));
    if (!navigator.onLine) return deja();
    await document.fonts.ready;
    const charges = [...new Set(performance.getEntriesByType('resource').map((r) => new URL(r.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/')).map((u) => u.pathname))];
    const page = await fetch(chemin);
    const voulus = [...(await page.clone().text()).matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]!);
    // Le site a changé pendant la visite : la prochaine ouverture gardera la nouvelle version.
    if (!page.ok || !voulus.length || !voulus.every((v) => charges.includes(v))) return deja();
    await reserve.addAll(charges);
    await reserve.put(chemin, page);
    const utiles = new Set([chemin, ...charges]);
    for (const r of await reserve.keys()) if (!utiles.has(new URL(r.url).pathname)) await reserve.delete(r);
    return true;
  } catch {
    return false;
  }
}

export function usePageGardee(chemin: string): boolean {
  const [prete, setPrete] = useState(false);
  useEffect(() => {
    let la = true;
    void garderLaPage(chemin).then((oui) => la && setPrete(oui));
    return () => {
      la = false;
    };
  }, [chemin]);
  return prete;
}
