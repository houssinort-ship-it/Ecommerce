// Formatage et petits utilitaires partagés par les pages.

// 25 → « 25 DT », 25.5 → « 25,50 DT »
export function formatPrix(valeur) {
  const nombre = Number(valeur);
  if (!Number.isFinite(nombre)) return '— DT';
  const arrondi = Math.round(nombre * 100) / 100;
  const texte = Number.isInteger(arrondi)
    ? String(arrondi)
    : arrondi.toFixed(2).replace('.', ',');
  return `${texte} DT`;
}

// Les images du catalogue sont servies en http par Cloudinary : on passe en
// https et on demande une vignette au bon format pour ne pas charger 2 Mo.
export function imageUrl(url, largeur = 600) {
  if (!url) return '';
  let sortie = String(url).replace(/^http:\/\//i, 'https://');
  if (!/res\.cloudinary\.com/i.test(sortie)) return sortie;
  if (/\/upload\/[^/]*\/v\d+/i.test(sortie)) return sortie;
  return sortie.replace(
    '/upload/',
    `/upload/f_auto,q_auto,c_limit,w_${largeur}/`
  );
}

export function formatDate(valeur) {
  if (!valeur) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(valeur));
}

export const STATUTS = {
  en_attente: 'En préparation',
  confirmee: 'Confirmée',
  expediee: 'Expédiée',
  livree: 'Livrée',
  annulee: 'Annulée',
};

export function statutCommande(statut) {
  return STATUTS[statut] || 'En préparation';
}

// Regroupe les articles d'une liste par rayon, pour les filtres.
export const LIVRAISON = { frais: 7, seuilGratuit: 250 };

export function sousTitreRayon(rayon) {
  return rayon?.scategories?.map((s) => s.nom).join(' · ') || '';
}
