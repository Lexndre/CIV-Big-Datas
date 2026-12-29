import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { Besoins } from './Besoins';
import { Contribuer } from './Contribuer';
import { Entete } from './Entete';
import { EtToi } from './EtToi';
import { Heros } from './Heros';

export function Accueil() {
  const [enPause, setEnPause] = useState(false);

  const rejouer = () => {
    flushSync(() => setEnPause(false));
    // Sans appeler play() : il rendrait les animations sourdes au bouton Pause.
    for (const animation of document.getAnimations()) animation.currentTime = 0;
  };

  return (
    <Cadre enPause={enPause}>
      <title>{NOM_SITE}</title>
      <Entete />
      <main>
        <Heros enPause={enPause} onPause={() => setEnPause(!enPause)} onRejouer={rejouer} />
        <EtToi enPause={enPause} />
        <Besoins />
        <Contribuer />
      </main>
    </Cadre>
  );
}
