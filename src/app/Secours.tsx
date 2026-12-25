import { Component, type ReactNode } from 'react';
import { Entete } from '../pages/Accueil/Entete';
import { Cadre } from './Cadre';
import styles from './Cadre.module.css';

/** Si une page n'arrive pas à se charger (réseau coupé, par exemple), on le dit et on propose de réessayer. */
export class Secours extends Component<{ chemin: string; children: ReactNode }, { erreur: boolean }> {
  override state = { erreur: false };

  static getDerivedStateFromError() {
    return { erreur: true };
  }

  // Changer de page efface l'erreur, sans démonter le reste.
  override componentDidUpdate(avant: { chemin: string }) {
    if (this.state.erreur && avant.chemin !== this.props.chemin) this.setState({ erreur: false });
  }

  override render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <Cadre pleinEcran>
        <Entete />
        <main className={styles.secours}>
          <h1>Cette page ne s'est pas chargée</h1>
          <p>Vérifie ta connexion, puis réessaie.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Réessaie
          </button>
        </main>
      </Cadre>
    );
  }
}
