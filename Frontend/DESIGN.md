# KANZ — système de design

Boutique généraliste tunisienne : papier ivoire, encre chaude, terre cuite.
L'identité est éditoriale (grand magasin), pas « startup ».

## Tokens

| Rôle | Valeur |
| --- | --- |
| Fond papier | `#F8F4EC` |
| Papier profond | `#EFE7D8` |
| Encre | `#17140F` |
| Encre douce | `#3B352B` |
| Texte secondaire | `#6B6254` |
| Filets | `#DDD2BF` / `#C8B9A1` |
| Accent (terre cuite) | `#B4451F` |
| Accent profond | `#8D3213` |
| Vert pin (bandeaux, pied de page) | `#22332A` |
| Succès / erreur | `#2C5A3F` / `#A3341C` |

Typographie :

- Titres : **Fraunces** (serif variable, `SOFT` 20, `WONK` 1), graisse 500, approche -0,02 à -0,03 em.
- Interface : **Instrument Sans**, 400–600.
- Échelle : h1 `clamp(2,65rem, 5,4vw, 4,75rem)`, h2 de section `clamp(1,9rem, 3,4vw, 2,9rem)`, corps 16 px / 1,6.

Formes : rayons 4 px (boutons, champs), 8 px (cartes image), 14–20 px (panneaux).
Ombres : décalage + flou (`--shadow-1`, `--shadow-2`), jamais de halo coloré.
Mouvement : `--ease-out: cubic-bezier(.23,1,.32,1)`, 140–220 ms pour l'interface,
entrée du héros une seule fois au chargement, respect de `prefers-reduced-motion`.

## Composants

- `components/layout/Header.jsx` : bandeau d'annonce, navigation, méga-menu rayons,
  recherche, compte, panier (compteur animé), menu mobile plein écran.
- `components/layout/Footer.jsx` : quatre colonnes, coordonnées, liens légaux.
- `components/ui/ProductCard.jsx` : carte produit, badge stock, ajout rapide.
- `components/ui/QtyStepper.jsx` : quantité accessible (boutons 44 px, saisie directe).
- `components/ui/Icon.jsx` : jeu d'icônes SVG maison, trait 1,5 px.
- `context/CartContext.jsx` : panier serveur, total, livraison, états d'attente.
- `context/ToastContext.jsx` : notifications non bloquantes, `aria-live`.
- `pages/*` : accueil, boutique, fiche, panier, commande, confirmation, compte, aide.

## Règles

1. Un seul couple de boutons (`btn-solid`, `btn-line`) et un seul style de carte.
2. Les prix sont en dinars, chiffres tabulaires, « DT » en petite capitale.
3. Aucune couleur violette, aucun dégradé décoratif, aucun verre dépoli.
4. Toute image de produit a un texte alternatif ; les contrôles ont un nom accessible.
5. Les états chargement (squelettes), vide, erreur et succès existent partout.
6. Le panier et les commandes ne sont jamais rendus côté client sans le serveur :
   prix, stocks et totaux viennent de l'API.
