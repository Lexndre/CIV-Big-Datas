/** Un nombre entier positif, ou null tant que la case est vide. */
export const lireNombre = (texte: string, max: number) => (/^\d+$/.test(texte.trim()) ? Math.min(Number(texte), max) : null);

interface QuantiteProps {
  nom: string;
  valeur: string;
  max: number;
  changer: (valeur: string) => void;
}

export const Quantite = ({ nom, valeur, max, changer }: QuantiteProps) => (
  <label>
    {nom}
    <input type="number" inputMode="numeric" min={0} max={max} step={1} value={valeur} onChange={(e) => changer(e.target.value)} />
  </label>
);
