import { memo } from 'react';
import { Banque } from './batiments/Banque';
import { CentreSante } from './batiments/CentreSante';
import { Ecole } from './batiments/Ecole';
import { Etal } from './batiments/Etal';
import { Immeuble } from './batiments/Immeuble';
import { Maison } from './batiments/Maison';
import { Maquis } from './batiments/Maquis';
import { Pharmacie } from './batiments/Pharmacie';
import { Supermarche } from './batiments/Supermarche';
import { Tour } from './batiments/Tour';
import {
  BALLON,
  CONSTRUCTIONS,
  DUREES,
  EN_FACE,
  MARCHEURS_DROITE,
  MARCHEURS_GAUCHE,
  PANNEAUX,
  QUI_DOUBLENT,
  SUR_PLACE,
  type Construction,
  type Present,
} from './composition';
import { Manguier, Palmier } from './decor/Arbres';
import { Bande } from './decor/Bande';
import { Horizon } from './decor/Horizon';
import { Nuages } from './decor/Nuages';
import { Panneau } from './decor/Panneau';
import { Route } from './decor/Route';
import { Trottoir } from './decor/Trottoir';
import { HAUTEUR, PERIODE, PERIODE_ROUTE, ROUTE, SOL } from './dimensions';
import { Habitant } from './habitants/Habitant';
import { Berline } from './vehicules/Berline';
import { Moto } from './vehicules/Moto';
import { Passage } from './vehicules/Passage';

function Batiment(b: Construction) {
  switch (b.type) {
    case 'palmier':
      return <Palmier {...b} />;
    case 'manguier':
      return <Manguier {...b} />;
    case 'maison':
      return <Maison {...b} />;
    case 'immeuble':
      return <Immeuble {...b} />;
    case 'pharmacie':
      return <Pharmacie x={b.x} />;
    case 'banque':
      return <Banque x={b.x} />;
    case 'maquis':
      return <Maquis x={b.x} />;
    case 'tour':
      return <Tour x={b.x} />;
    case 'supermarche':
      return <Supermarche x={b.x} />;
    case 'sante':
      return <CentreSante x={b.x} />;
    case 'ecole':
      return <Ecole x={b.x} />;
    case 'etal':
      return <Etal x={b.x} />;
  }
}

const Habitants = ({ liste }: { liste: readonly Present[] }) => liste.map((h) => <Habitant key={h.x} {...h} />);

const Ballon = () => (
  <g transform={`translate(${BALLON.x} ${BALLON.y})`}>
    <g className="saute">
      <circle r="6" cy="-6" fill="#ffffff" />
      <path d="M-3 -8l3 -2l3 2l-1 4h-4z" fill="#1d1a22" />
    </g>
  </g>
);

/** Tout ce qui passe derrière le gbaka, du fond vers l'avant. */
export const Fond = memo(function Fond() {
  return (
    <>
      <Bande y={0} h={180} periode={PERIODE} duree={DUREES.nuages}>
        <Nuages />
      </Bande>
      <Bande y={340} h={400} periode={PERIODE} duree={DUREES.horizon}>
        <Horizon />
      </Bande>
      <Bande y={420} h={SOL + 46 - 420} periode={PERIODE} duree={DUREES.rue}>
        <Trottoir />
        {CONSTRUCTIONS.map((c) => (
          <Batiment key={c.x} {...c} />
        ))}
        <Habitants liste={SUR_PLACE} />
        <Ballon />
        {PANNEAUX.map((p) => (
          <Panneau key={p.x} {...p} />
        ))}
      </Bande>
      <Bande y={SOL - 90} h={130} periode={PERIODE} duree={DUREES.marcheursGauche}>
        <Habitants liste={MARCHEURS_GAUCHE} />
      </Bande>
      <Bande y={SOL - 90} h={130} periode={PERIODE} duree={DUREES.marcheursDroite}>
        <Habitants liste={MARCHEURS_DROITE} />
      </Bande>
      <Bande y={ROUTE} h={HAUTEUR - ROUTE} periode={PERIODE_ROUTE} duree={DUREES.route}>
        <Route />
      </Bande>
      {EN_FACE.map((v) =>
        v.type === 'berline' ? (
          <Passage key={v.depart} largeur={240} sol={ROUTE + 44} duree={DUREES.enFace} depart={v.depart} versLaGauche>
            <Berline c={v.c} taxi={v.taxi} versLaGauche />
          </Passage>
        ) : (
          <Passage key={v.depart} largeur={110} sol={ROUTE + 48} duree={DUREES.enFace} depart={v.depart} versLaGauche>
            <g transform="translate(100 0) scale(-1 1)">
              <Moto {...v} />
            </g>
          </Passage>
        ),
      )}
    </>
  );
});

/** Les motos qui doublent, devant le gbaka. */
export const PremierPlan = memo(function PremierPlan() {
  return QUI_DOUBLENT.map(({ depart, sol, ...moto }) => (
    <Passage key={depart} largeur={110} sol={sol} duree={DUREES.quiDoublent} depart={depart}>
      <Moto {...moto} />
    </Passage>
  ));
});
