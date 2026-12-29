import { use } from 'react';
import { ouvrirSerie, SERIES, type Serie } from '../domaines/fiches';
import { ouvrirSujet } from '../domaines/sujets';
import { propre } from './Culture/propre';
import { PageSujet } from './PageSujet';

const Fiches = ({ id, serie }: { id: string; serie: Serie }) => <Contenu id={id} fiches={[serie, use(ouvrirSerie(serie))]} />;

/** Le sommaire suit l'ordre de la page. */
function sommaireDe(parties: readonly { id: string; titre: string }[], serie?: Serie) {
  const blocs = parties.map((p) => [p.id, p.titre] as const);
  if (!serie) return blocs;
  const liste = [serie.ancre, serie.nom] as const;
  return serie.dAbord ? [liste, ...blocs] : [...blocs, liste];
}

function Contenu({ id, fiches }: { id: string; fiches?: Parameters<typeof PageSujet>[0]['fiches'] }) {
  const { page, parties } = use(ouvrirSujet(id)!);
  const { titre, phrase, voisines } = page!;
  return (
    <PageSujet
      id={id}
      titre={propre(titre)}
      phrase={propre(phrase)}
      sommaire={sommaireDe(parties, fiches?.[0]).slice(0, 6)}
      voisines={voisines}
      methode={null}
      sources={[]}
      {...(fiches && { fiches })}
    />
  );
}

/** Une page faite tout entière de `donnees/sujets/<id>.json`, avec sa série de fiches si elle en a une. */
export function pageEnDonnees(id: string) {
  const serie = SERIES.find((s) => s.page === id);
  return { default: () => (serie ? <Fiches id={id} serie={serie} /> : <Contenu id={id} />) };
}
