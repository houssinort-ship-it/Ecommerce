# KANZ — le grand magasin en ligne

**KANZ** est une boutique e-commerce complète construite avec la stack **MERN**
(MongoDB, Express, React, Node). Elle réunit cinq rayons — électronique,
informatique, sport, beauté, épicerie — dans une interface française au design
éditorial : typographie serif, papier ivoire, terre cuite, photos produits plein
cadre et micro-interactions discrètes.

Le site est fonctionnel de bout en bout : compte client, panier persistant,
commande avec paiement à la livraison, historique, et administration du catalogue
et des utilisateurs.

| Accueil | Boutique |
| --- | --- |
| ![Page d'accueil](docs/apercus/accueil.png) | ![Catalogue](docs/apercus/boutique.png) |

![Fiche produit](docs/apercus/fiche-produit.png)

## Fonctionnalités

### Côté client

- **Accueil éditorial** : héros plein écran, rayons, sélection de la maison,
  épicerie, engagements (livraison, paiement, stock).
- **Catalogue** : recherche plein texte, filtres par rayon, sous-catégorie,
  marque, prix et disponibilité, tri, pagination progressive, filtres mobiles.
- **Fiche produit** : photo, prix, stock réel, quantité, ajout au panier,
  informations de livraison, produits du même rayon.
- **Compte** : inscription, connexion JWT, profil (nom, email), changement de
  mot de passe, déconnexion, session restaurée au rafraîchissement.
- **Panier privé** : enregistré dans MongoDB pour chaque compte, restauré à la
  connexion, quantités plafonnées au stock, compteur dans l'en-tête.
- **Commande** : adresse de livraison, livraison 7 DT (offerte dès 250 DT),
  paiement à la livraison, numéro de commande, confirmation, historique.
- **Pages d'aide** : livraison, paiement, retours, contact.

### Côté administration

- Rôle **admin** obligatoire pour toute écriture du catalogue (articles,
  catégories, sous-catégories), relu en base à chaque requête.
- Onglet **Catalogue** dans le compte : tableau des articles, ajout, modification,
  suppression.
- Page **Utilisateurs** : liste paginée, recherche, filtre par rôle,
  promotion/rétrogradation, garde-fous (pas d'auto-rétrogradation, dernier admin
  protégé).
- Laboratoire IA (`/articleIA`, `/ia-mcp/*`) : agent Gemini connecté au serveur
  MCP du backend, chargé à la demande.

## Pages

| Route | Description |
| --- | --- |
| `/` | Accueil |
| `/articles` | Catalogue (filtres, recherche, tri) |
| `/article/:id` | Fiche produit |
| `/panier` | Panier (connexion requise pour le contenu) |
| `/commande` | Tunnel de commande (connecté) |
| `/commande/:id/confirmation` | Confirmation de commande |
| `/compte` | Profil, commandes, mot de passe, catalogue admin |
| `/admin/utilisateurs` | Gestion des comptes (admin) |
| `/addArticle`, `/editArticle/:id` | Édition du catalogue (admin) |
| `/livraison` | Livraison, paiement, retours |
| `/login`, `/signup` | Connexion / inscription |
| `/articleIA`, `/ia-mcp/*` | Laboratoire IA (MCP + Gemini) |

## Stack

- **Frontend** : React 19, Vite, React Router, CSS maison (aucun framework UI),
  design system documenté dans [`Frontend/DESIGN.md`](Frontend/DESIGN.md).
- **Backend** : Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`,
  validation Zod, Helmet, `express-rate-limit`.
- **Serveur MCP** : SDK Model Context Protocol, 25 tools (articles, catégories,
  recherche, stock, panier) pour ChatGPT / Claude / Cursor.
- **Base** : MongoDB (Atlas en production).

## Architecture

```
.
├── Backend/
│   ├── app.js                  # Express (CORS, helmet, connexion Mongo, /mcp)
│   ├── middleware/             # auth (JWT) + admin (rôle)
│   ├── models/                 # article, categorie, scategorie, user, cart, order
│   ├── routes/                 # articles, catégories, auth, cart, orders, admin
│   ├── services/               # panier (prix et stocks recalculés côté serveur)
│   ├── validators/             # schémas Zod
│   ├── scripts/                # transfert de base, attribution des rôles
│   ├── mcp-server/             # serveur MCP + tools
│   └── seed.js                 # jeu de données de démonstration
└── Frontend/
    ├── DESIGN.md               # tokens, composants, règles visuelles
    ├── public/produits/        # photos produits locales
    └── src/
        ├── api.js              # axios + JWT + gestion de session expirée
        ├── components/         # layout, UI, pages admin, laboratoire IA
        ├── context/            # Auth, Cart, Toast
        ├── hooks/              # facettes du catalogue
        ├── lib/                # formatage (prix, dates, images)
        ├── pages/              # accueil, boutique, fiche, panier, commande, compte…
        └── styles/             # app.css, pages.css, commerce.css
```

## Démarrage

Prérequis : Node.js 20+, une base MongoDB (locale ou Atlas).

### 1. Backend

```bash
cd Backend
npm install
cp .env.example .env      # renseignez DATABASE_CLOUD et JWT_SECRET
npm run seed              # (optionnel) données de démonstration
npm start                 # http://localhost:4000
```

| Variable | Rôle |
| --- | --- |
| `PORT` | Port local (4000 par défaut) |
| `DATABASE_CLOUD` | Chaîne de connexion MongoDB |
| `JWT_SECRET` | Secret de signature des jetons (`openssl rand -hex 32`) |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules |
| `MCP_API_KEY` | Clé de service des tools MCP (écriture) |
| `MCP_ACCESS_TOKEN` | Protection optionnelle de `/mcp` |

### 2. Frontend

```bash
cd Frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:4000/api
npm run dev               # http://localhost:5173
```

## Comptes et administration

Les inscriptions créent des comptes `user`. Pour nommer un administrateur :

```bash
cd Backend
npm run user:role -- email@exemple.tn admin    # promouvoir
npm run user:role -- email@exemple.tn user     # rétrograder
npm run user:role -- --list                    # lister les admins
```

Un administrateur voit l'onglet **Catalogue** dans `/compte` et la page
`/admin/utilisateurs`. Les autres comptes reçoivent un 403 de l'API et une page
« Accès réservé ». Le rôle est relu en base à chaque écriture : une rétrogradation
est immédiate.

## Images produits

Le champ `imageart` accepte :

- une **URL https** (Cloudinary, autre CDN) ;
- un **fichier local** dans `Frontend/public/`, référencé par
  `/produits/mon-image.jpg`.

Format conseillé : carré 1200 × 1200 px, JPG/WebP, fond clair, moins de 300 Ko.
Les images Cloudinary sont optimisées automatiquement (`f_auto`, `q_auto`, largeur).

## API

| Méthode | Route | Accès |
| --- | --- | --- |
| GET | `/api/articles` | public — `q`, `marque`, `categorie`, `scategorie`, `prixMin`, `prixMax`, `enStock`, `sort`, `limit` |
| GET | `/api/articles/facets` | public — rayons, marques, fourchette de prix |
| GET | `/api/articles/:id` | public |
| POST / PUT / DELETE | `/api/articles…` | admin |
| GET | `/api/categories`, `/api/scategories` | public |
| POST / PUT / DELETE | `/api/categories…`, `/api/scategories…` | admin |
| POST | `/api/auth/register`, `/api/auth/login` | public (limités) |
| GET / PUT | `/api/auth/me` | connecté |
| PUT | `/api/auth/password` | connecté (limité) |
| GET / POST / PATCH / DELETE | `/api/cart…` | connecté |
| POST / GET | `/api/orders`, `/api/orders/:id` | connecté, propriétaire uniquement |
| GET | `/api/admin/users` | admin — `q`, `role`, `page`, `limit` |
| PATCH | `/api/admin/users/:id/role` | admin — `{ role: "user" \| "admin" }` |

Les routes protégées attendent `Authorization: Bearer <token>`.
Le serveur MCP s'authentifie avec `x-mcp-key`.

## Tests

```bash
cd Backend
npm test        # tests de fumée REST + MCP
```

Parcours vérifiés manuellement : inscription → connexion → ajout panier →
commande → confirmation → historique, isolation des paniers entre comptes,
plafonnement au stock, refus des articles épuisés, rôles et administration,
rendu responsive de 320 à 1440 px.

## Déploiement Vercel

Le dépôt contient deux projets Vercel distincts (monorepo) : `Backend` et
`Frontend` (Root Directory à définir dans chaque projet).

- **Backend** (`kanz-api`) : `DATABASE_CLOUD` (ou son alias `MONGO_URI`), `JWT_SECRET`, `CORS_ORIGINS`,
  `API_URL`, `FRONTEND_URL`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_SENDER_NAME`,
  `MCP_API_KEY`, `MCP_ACCESS_TOKEN`. `EMAIL_HOST`/`EMAIL_PORT`/`EMAIL_SECURE`
  uniquement si le fournisseur SMTP n'est pas Gmail/Outlook/Yahoo.
  `API_URL` est la racine de l'API (`https://<backend>.vercel.app`), elle sert
  aussi de base au lien d'activation envoyé par email.
- **Frontend** (`kanz-shop`) : `VITE_API_URL=https://<backend>.vercel.app/api`
  (lue au build : redéployer après tout changement).
- `CORS_ORIGINS` doit contenir l'URL du frontend, séparée par des virgules.
- Atlas : Network Access doit autoriser Vercel (`0.0.0.0/0`, les IP de Vercel
  sont dynamiques). Données : `npm run db:export`, puis
  `npm run db:import -- "<url_atlas>"`.
- Emails d'activation : le SMTP doit être configuré, sinon l'inscription
  réussit mais le compte ne peut pas être activé. Vérification :
  `cd Backend && npm run mail:test`.
- Désactivez **Deployment Protection → Vercel Authentication** pour rendre le
  site et `/api` publics.
- Comptes créés avant l'activation par email : `npm run user:activate-all`.

Déploiement :

```bash
cd Backend  && npx vercel --prod
cd Frontend && npx vercel --prod
```

Guide détaillé du serveur MCP (ChatGPT, tunnels) :
[`Backend/mcp-server/README.md`](Backend/mcp-server/README.md).

## Sécurité et limites

Voir [`SECURITY.md`](SECURITY.md). En résumé : mots de passe bcrypt, JWT 24 heures,
activation des comptes par email, validation Zod, rate limiting, CORS restreint,
catalogue réservé aux admins.

Limites connues : paiement à la livraison uniquement, retours non gérés en ligne,
pas d'upload d'image intégré, pas de réinitialisation de mot de passe,
JWT stocké dans `localStorage`.

## Licence

ISC.
