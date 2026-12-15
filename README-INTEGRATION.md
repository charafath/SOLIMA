# SOLIMA — correctif d’intégration

Cette archive est un correctif ciblé à appliquer à la racine du projet `SOLIMA/solima/`. Elle ne contient pas une copie complète du projet et ne remplace pas les autres pages ou composants.

## 1. Fichiers à remplacer

### Frontend (`frontend/`)

- `frontend/.env.example`
- `frontend/app/benevoles/page.tsx`
- `frontend/app/don/page.tsx`
- `frontend/app/layout.tsx`
- `frontend/app/login/page.tsx`
- `frontend/app/missions/page.tsx`
- `frontend/app/terrain/page.tsx`
- `frontend/app/transparence/page.tsx`
- `frontend/components/ImpactCounters.tsx`
- `frontend/components/MediaPublishForm.tsx`
- `frontend/components/NewsFeed.tsx`
- `frontend/components/SiteHeader.tsx`
- `frontend/lib/api.ts`
- `frontend/lib/sync.ts`
- `frontend/tailwind.config.ts`

### API Laravel (`solima-api/`)

- `solima-api/.env.example`
- `solima-api/app/Http/Controllers/Api/AuthController.php`
- `solima-api/app/Http/Controllers/Api/DonationController.php`
- `solima-api/app/Http/Controllers/Api/ReportController.php`
- `solima-api/app/Http/Controllers/Api/VolunteerApplicationController.php`
- `solima-api/app/Models/User.php`
- `solima-api/app/Models/VolunteerApplication.php`
- `solima-api/bootstrap/app.php`
- `solima-api/config/sanctum.php`
- `solima-api/database/seeders/RolesAndCountersSeeder.php`
- `solima-api/routes/api.php`
- `solima-api/routes/media_routes.php`
- `solima-api/tests/Feature/SolimaApiTest.php`

## 2. Nouveaux fichiers à ajouter

### Frontend

- `frontend/app/api/backend/[...path]/route.ts`
- `frontend/app/association/page.tsx`
- `frontend/app/dashboard/page.tsx`
- `frontend/app/dashboard/admin/page.tsx`
- `frontend/app/dashboard/dg/page.tsx`
- `frontend/app/dashboard/tresoriere/page.tsx`
- `frontend/app/dashboard/secretaire/page.tsx`
- `frontend/app/dashboard/partenaire/page.tsx`
- `frontend/app/partenaires/inscription/page.tsx`
- `frontend/components/dashboard/RoleDashboard.tsx`
- `frontend/lib/server-api.ts`

### API Laravel

- `solima-api/app/Console/Commands/AssignInstitutionalRole.php`
- `solima-api/app/Http/Controllers/Api/DashboardController.php`
- `solima-api/app/Http/Controllers/Api/PartnerApplicationController.php`
- `solima-api/app/Http/Middleware/EnsureActiveAccount.php`
- `solima-api/database/migrations/2026_12_09_120000_add_partner_activation_to_users_and_applications.php`

## 3. Configuration

### Frontend

Copier ou fusionner `frontend/.env.example` dans `frontend/.env.local` sans écraser les autres variables locales :

```dotenv
SOLIMA_BACKEND_API_URL=http://127.0.0.1:8000/api
```

Le navigateur appelle le proxy Next.js `/api/backend`. Le proxy transmet les requêtes à Laravel et conserve le jeton Sanctum dans un cookie `HttpOnly`, `SameSite=Lax`, limité à huit heures. Le jeton n’est plus conservé dans `localStorage`.

En production, utiliser HTTPS et configurer `SOLIMA_BACKEND_API_URL` vers l’URL interne/accessible du backend Laravel.

### Backend

Fusionner `solima-api/.env.example` avec le `.env` existant. Vérifier notamment `APP_KEY`, la connexion base de données, le stockage, le courrier et `SANCTUM_TOKEN_EXPIRATION=480`. Ne pas remplacer les secrets existants par les valeurs d’exemple.

## 4. Mise à jour de la base et rôles existants

Depuis `solima-api/` :

```bash
php artisan migrate --force
php artisan db:seed --class=RolesAndCountersSeeder
php artisan optimize:clear
```

Les comptes institutionnels existants ne sont pas recréés et aucun mot de passe par défaut n’est ajouté. Attribuer le rôle à chaque compte existant depuis la console du serveur :

```bash
php artisan solima:assign-role admin@exemple.org administrateur
php artisan solima:assign-role dg@exemple.org directeur_general
php artisan solima:assign-role tresoriere@exemple.org tresoriere
php artisan solima:assign-role secretariat@exemple.org secretaire
```

Remplacer les adresses d’exemple par les adresses réelles des comptes déjà créés. La commande n’accepte que les cinq rôles institutionnels/partenaire et remplace les rôles précédents du compte ciblé.

Un partenaire qui s’inscrit reçoit un compte inactif avec le rôle `partenaire`. Le compte ne peut pas se connecter tant que sa demande n’a pas été acceptée par un administrateur ou directeur général. Le formulaire public ne permet pas de choisir un rôle institutionnel.

## 5. Paiements

L’archive source ne contient pas de flux de paiement sortant opérationnel pour HelloAsso, FedaPay ou Kkiapay. Les secrets de webhook seuls ne suffisent pas à initier une transaction. La page de don indique donc que les paiements en ligne ne sont pas encore configurés et l’API refuse de créer une fausse transaction en attente. Il faudra intégrer et tester le parcours marchand réel avant d’activer ces moyens de paiement.

## 6. Vérifications effectuées dans l’environnement de travail

- `npx tsc --noEmit` : réussi.
- `php -l` sur les fichiers PHP du backend : réussi (68 fichiers examinés dans les répertoires contrôlés).
- `php artisan route:list --path=api --except-vendor` : réussi, 31 routes listées.
- Le fichier préexistant `ReportController.php` contenait une erreur de syntaxe PHP, corrigée dans ce correctif.
- `npm run build` : non exécuté jusqu’au bout. Le paquet SWC Linux natif n’est pas présent dans les dépendances de l’archive et son téléchargement a échoué faute d’accès réseau.
- `php artisan test` : bloqué par l’absence des extensions PHP `dom`, `mbstring` et `xmlwriter` dans l’environnement ; l’extension PDO SQLite est également absente. Les tests ne sont donc pas déclarés réussis.

Après installation sur ton serveur ou poste de développement avec les dépendances natives disponibles, exécuter `npm ci`, `npm run build` dans `frontend/`, puis `php artisan test` dans `solima-api/`.

## 7. Sécurité de l’archive originale

Les fichiers `.env` et `.env.local` présents dans l’archive source ne sont pas inclus dans ce correctif. Ne pas les publier. Si l’archive a été partagée au-delà d’un environnement de confiance et qu’elle contenait de vrais secrets, renouveler les clés concernées.
