# Sécurité

## Ce qui est en place

- **Aucun secret dans le dépôt** : `.env` est ignoré par Git, seuls les `.env.example` sont versionnés (valeurs factices).
- **Mots de passe** hashés avec bcrypt (coût 10), jamais renvoyés par l'API (`select: false` sur le champ).
- **JWT** signé avec `JWT_SECRET`, expiration 24 heures, vérifié par `Backend/middleware/auth.js`. Les routes d'écriture du catalogue et la route `/api/articles/protege` l'exigent.
- **Activation par email** : un compte créé est inactif (`isActive: false`) jusqu'au clic sur le lien signé (JWT 24 h, `purpose: activation`) ; la connexion renvoie `403 ACCOUNT_INACTIVE` tant que le compte n'est pas activé. L'envoi passe par SMTP/Nodemailer (identifiants en variables d'environnement).
- **Rôles** : l'édition du catalogue (articles, catégories, sous-catégories) exige le rôle `admin`, relu en base à chaque écriture (`Backend/middleware/admin.js`). Une rétrogradation est donc immédiate, sans attendre l'expiration du jeton.
- **Clé de service MCP** : `x-mcp-key` permet aux tools d'écrire dans le catalogue. C'est un secret serveur (variable `MCP_API_KEY`) ; le divulguer revient à donner un accès administrateur. En cas de fuite, changez la clé.
- **Gestion des comptes** : `/api/admin/users` (liste, rôles) est réservé aux administrateurs humains ; la clé de service MCP y est refusée. Les mots de passe ne sont jamais sélectionnés ni renvoyés.
- **Anti-verrouillage** : un administrateur ne peut pas retirer son propre rôle, et le dernier administrateur ne peut pas être rétrogradé.
- **Rate limiting** (20 requêtes / 15 min) sur `/api/auth/login` et `/api/auth/register` pour limiter le bruteforce.
- **CORS restreint** aux origines listées dans `CORS_ORIGINS`.
- **Helmet** activé (en-têtes de sécurité, `x-powered-by` désactivé).
- **Corps de requête limité** à 100 kb (`express.json({ limit: '100kb' })`).
- **Mass assignment bloqué** : les `PUT` n'acceptent qu'une liste blanche de champs.
- **Identifiants validés** (`mongoose.isValidObjectId`) avant tout accès base.
- **Erreurs génériques** vers le client, détails uniquement dans les logs serveur.
- **Dépendances** : `npm audit` ne remonte aucune vulnérabilité connue (backend et frontend).

## Limites connues (projet d'apprentissage)

- Le rôle `admin` s'attribue en ligne de commande (pas encore d'interface de gestion des utilisateurs).
- Les comptes ne sont pas verrouillés après plusieurs échecs : seule la limitation par IP (20 / 15 min) s'applique.
- Le JWT est stocké dans `localStorage` (accessible en cas de XSS). Un cookie `HttpOnly` + `SameSite` serait préférable en production.
- Pas de réinitialisation de mot de passe ni de politique de complexité au-delà de 8 caractères.
- `imageart` / `imagescat` acceptent une URL arbitraire (pas de validation de schéma ni d'upload contrôlé).
- Listes non paginées (limite fixe de 200 articles) : à paginer avant un vrai catalogue.
- Rate limiting en mémoire : suffisant pour une instance unique, à remplacer par un store Redis si le service est répliqué.

## Si vous forkez ce projet

1. Générez votre propre `JWT_SECRET` (`openssl rand -hex 32`).
2. Utilisez un utilisateur MongoDB dédié avec des droits limités à votre base.
3. Renseignez `CORS_ORIGINS` avec l'URL exacte de votre frontend.

## Signaler un problème

Ouvrez une issue en décrivant le problème sans publier de secret ni de données personnelles.
