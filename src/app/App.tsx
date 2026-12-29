import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { adresse } from '../domaines/demenagements';
import { SERIES } from '../domaines/fiches';
import { CHEMIN_A_PROPOS, CHEMIN_ABIDJAN, CHEMIN_BESOINS, CHEMIN_COMPARER, CHEMIN_COUPURES, CHEMIN_DONNEES, CHEMIN_FICHE, CHEMIN_PAYS, CHEMIN_QUESTIONS, CHEMIN_TRAJET, cheminVille, PRATIQUES, REGISTRE } from '../domaines/registre';
import { Accueil } from '../pages/Accueil/Accueil';
import { Cadre } from './Cadre';
import { pageDomaine } from './prechargement';
import { Secours } from './Secours';

const Domaine = lazy(pageDomaine);
const Abidjan = lazy(() => import('../pages/Abidjan/Abidjan'));
const Pays = lazy(() => import('../pages/Pays/Pays'));
const Region = lazy(() => import('../pages/Pays/Region'));
const Ville = lazy(() => import('../pages/Ville/Ville'));
const Commune = lazy(() => import('../pages/Abidjan/Commune'));
const Comparer = lazy(() => import('../pages/Comparer/Comparer'));
const Donnees = lazy(() => import('../pages/Donnees/Donnees'));
const Besoins = lazy(() => import('../pages/Besoins/Besoins'));
const APropos = lazy(() => import('../pages/APropos/APropos'));
const Pratiques = PRATIQUES.map((p) => ({ ...p, Page: lazy(p.charger) }));
const UneFiche = lazy(() => import('../pages/Fiches/UneFiche'));
const Fiche = lazy(() => import('../pages/Releves/Fiche'));
const Trajet = lazy(() => import('../pages/Releves/Trajet'));
const Coupures = lazy(() => import('../pages/Releves/Coupures'));
const Questions = lazy(() => import('../pages/Releves/Questions'));
const Bientot = lazy(() => import('../pages/Bientot/Bientot'));

/** Une nouvelle page commence en haut. */
function RetourEnHaut() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Accolades nécessaires : scrollTo renvoie une promesse dans les navigateurs récents.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Pages() {
  const { pathname, search, hash } = useLocation();
  const ici = `${pathname}${search}${hash}`;
  // Une page coupée ou renommée : l'ancien lien mène au bon endroit.
  const la = adresse(ici);
  if (la !== ici) return <Navigate to={la} replace />;
  return (
    <Secours chemin={pathname}>
      <Suspense fallback={<Cadre pleinEcran />}>
        <Routes>
          <Route path="/" element={<Accueil />} />
          {REGISTRE.map((d) => (
            <Route key={d.id} path={d.chemin} element={<Domaine key={d.id} entree={d} />} />
          ))}
          {Pratiques.map(({ id, chemin, Page }) => (
            <Route key={id} path={chemin} element={<Page />} />
          ))}
          {SERIES.map((s) => (
            <Route key={s.id} path={`${s.chemin}/:id`} element={<UneFiche key={s.id} serie={s} />} />
          ))}
          <Route path={CHEMIN_PAYS} element={<Pays />} />
          <Route path={`${CHEMIN_PAYS}/:adresse`} element={<Region />} />
          <Route path={cheminVille(':adresse')} element={<Ville />} />
          <Route path={CHEMIN_ABIDJAN} element={<Abidjan />} />
          <Route path={`${CHEMIN_ABIDJAN}/:adresse`} element={<Commune />} />
          <Route path={`${CHEMIN_COMPARER}/:sorte?`} element={<Comparer />} />
          <Route path={CHEMIN_DONNEES} element={<Donnees />} />
          <Route path={CHEMIN_FICHE} element={<Fiche />} />
          <Route path={CHEMIN_TRAJET} element={<Trajet />} />
          <Route path={CHEMIN_COUPURES} element={<Coupures />} />
          <Route path={CHEMIN_QUESTIONS} element={<Questions />} />
          <Route path={CHEMIN_BESOINS} element={<Besoins />} />
          <Route path={CHEMIN_A_PROPOS} element={<APropos />} />
          <Route path="*" element={<Bientot />} />
        </Routes>
      </Suspense>
    </Secours>
  );
}

export const App = () => (
  <BrowserRouter>
    <RetourEnHaut />
    <Pages />
  </BrowserRouter>
);
