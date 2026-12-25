export function telecharger(nom: string, contenu: string, type: string) {
  const adresse = URL.createObjectURL(new Blob([contenu], { type }));
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = nom;
  lien.click();
  // Laisse le temps au navigateur de lire le fichier.
  setTimeout(() => URL.revokeObjectURL(adresse), 1000);
}
