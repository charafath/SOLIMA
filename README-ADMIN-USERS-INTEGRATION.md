# SOLIMA — création des comptes par l’administrateur

## Fichiers du correctif
À ajouter :
- `solima-api/app/Http/Controllers/Api/AdminUserController.php`
- `frontend/components/dashboard/AdminUserManager.tsx`

À remplacer :
- `solima-api/routes/api.php`
- `frontend/components/dashboard/RoleDashboard.tsx`

## Installation
1. Sauvegarder le projet et `solima-api/database/database.sqlite`.
2. Extraire le ZIP à la racine `SOLIMA/solima/`, en conservant les chemins.
3. Backend : `cd solima-api` puis `php artisan optimize:clear`.
4. Frontend : `cd frontend`, puis `npx tsc --noEmit` et `npm run build`.
5. Démarrer Laravel et Next.js, se connecter comme administrateur et ouvrir `/dashboard/admin`.

Aucune migration ni modification de schéma n’est requise.

## Sécurité et limites
- Route protégée par `auth:sanctum`, `active` et le rôle `administrateur` ou `Super-Admin`.
- Rôles autorisés à la création : `directeur_general`, `tresoriere`, `secretaire`, `partenaire`. L’API refuse tout autre rôle, y compris la création d’un nouvel administrateur.
- Mot de passe aléatoire généré côté serveur, hashé par le modèle Laravel et retourné une seule fois à l’administrateur créateur. Transmettre par canal privé.
- Les comptes créés directement par l’administrateur sont activés immédiatement. Les inscriptions publiques partenaires restent soumises à validation.
- Le changement obligatoire du mot de passe au premier accès n’est pas inclus ; à ajouter avant mise en production.
- HTTPS obligatoire en production.

## Tests
Correctif construit depuis l’archive SOLIMA_PATCH fournie. Exécuter la vérification TypeScript, la compilation Next.js et les tests d’intégration Laravel sur l’environnement local après installation des dépendances.
