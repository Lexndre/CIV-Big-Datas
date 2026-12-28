/* Ouvre la fiche de relevé sans réseau. Installé seulement pour /releves/fiche ; la page remplit la réserve elle-même (src/pages/Releves/horsReseau.ts). */
const RESERVE = 'fiche-de-releve';
const PAGE = '/releves/fiche';
/* Au-delà, le réseau est trop faible : on prend la page gardée. */
const PATIENCE = 4000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const gardee = async (adresse) => (await caches.open(RESERVE)).match(adresse);

async function ouvrir(demande) {
  const reseau = fetch(demande);
  try {
    return await Promise.race([reseau, new Promise((_, non) => setTimeout(non, PATIENCE))]);
  } catch {
    return (await gardee(PAGE)) ?? reseau;
  }
}

self.addEventListener('fetch', (e) => {
  const { request: demande } = e;
  const adresse = new URL(demande.url);
  if (demande.method !== 'GET' || adresse.origin !== location.origin) return;
  if (demande.mode === 'navigate') e.respondWith(ouvrir(demande));
  else if (adresse.pathname.startsWith('/assets/')) e.respondWith(gardee(adresse.pathname).then((r) => r ?? fetch(demande)));
});
