/* Ouvre sans réseau la fiche de relevé, le chronomètre des trajets, le carnet des coupures et les questionnaires. Installé pour ces quatre adresses seulement ; chaque page remplit sa réserve elle-même (src/pages/Releves/horsReseau.ts). */
/* Au-delà, le réseau est trop faible : on prend la page gardée. */
const PATIENCE = 4000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function ouvrir(demande, chemin) {
  const reseau = fetch(demande);
  try {
    return await Promise.race([reseau, new Promise((_, non) => setTimeout(non, PATIENCE))]);
  } catch {
    return (await caches.match(chemin)) ?? reseau;
  }
}

self.addEventListener('fetch', (e) => {
  const { request: demande } = e;
  const { origin, pathname } = new URL(demande.url);
  if (demande.method !== 'GET' || origin !== location.origin) return;
  if (demande.mode === 'navigate') e.respondWith(ouvrir(demande, pathname));
  else if (pathname.startsWith('/assets/')) e.respondWith(caches.match(pathname).then((r) => r ?? fetch(demande)));
});
