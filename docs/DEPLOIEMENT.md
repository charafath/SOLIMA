# Déploiement de SOLIMA — Vercel (site) + Render (API + PostgreSQL)

Ordre : **GitHub → stockage R2 → Render → Vercel → relier les deux → vérifier**.
Aucun secret n'est dans Git : tout se saisit dans les tableaux de bord Render et Vercel.

## 1. GitHub
Dépôt **privé**, puis `git push` du projet (dossiers `frontend/` et `solima-api/` à la racine).

## 2. Stockage des fichiers (obligatoire)
Le disque de Render est effacé à chaque déploiement : photos, documents et CV doivent aller sur un stockage S3.
Recommandé : **Cloudflare R2** (gratuit jusqu'à 10 Go).
1. R2 > créer **deux** buckets :
   - `solima-public` : accès public activé (R2 > bucket > Settings > Public access). Noter l'URL publique → `AWS_URL`.
   - `solima-private` : **aucun** accès public (CV et diplômes = données personnelles).
2. R2 > Manage API tokens > jeton « Object Read & Write » sur ces deux buckets → `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`.
3. `AWS_ENDPOINT` = `https://<ID_COMPTE>.r2.cloudflarestorage.com`.

## 3. Render (API Laravel + base PostgreSQL)
1. Render > **New > Blueprint** > choisir le dépôt GitHub. Render lit `render.yaml` et crée `solima-api` + `solima-db`.
2. Renseigner les valeurs demandées :

| Variable | Valeur |
|---|---|
| `APP_KEY` | résultat de `php artisan key:generate --show` (sur votre PC, dans `solima-api`) — copier tout, `base64:` compris |
| `APP_URL` | `https://solima-api.onrender.com` (adresse affichée par Render) |
| `FRONTEND_URL` | `https://<projet>.vercel.app` — à compléter après l'étape 4 ; plusieurs adresses séparées par des virgules |
| `AWS_*` | valeurs de l'étape 2 (`AWS_BUCKET=solima-public`, `AWS_PRIVATE_BUCKET=solima-private`) |
| `MAIL_FROM_ADDRESS` | adresse d'expédition (voir étape 4 de la feuille de route pour Brevo) |
| `BREVO_API_KEY` | laisser vide tant que Brevo n'est pas prêt (`MAIL_MAILER` reste `log`) |
| `SOLIMA_ADMIN_EMAIL` | votre adresse : compte administrateur créé au premier démarrage |
| `SOLIMA_ADMIN_PASSWORD` | mot de passe provisoire (≥ 12 caractères) ; changement **obligatoire** à la 1re connexion |
| `SOLIMA_ADMIN_NOTIFY_EMAIL`, `FEDAPAY_*`, `KKIAPAY_*` | facultatifs |

3. Premier déploiement : migrations, rôles et compte admin sont créés automatiquement (`docker/start.sh`).
4. Vérifier : `https://solima-api.onrender.com/up` affiche une page verte et `…/api/public/counters` renvoie du JSON.

Plans gratuits : l'API se met en veille après 15 min (réveil ≈ 1 min) et la base gratuite est **supprimée après 30 jours**.
Avant la vraie mise en ligne : passer `solima-db` en `basic-256mb` et `solima-api` en `starter`.

## 4. Vercel (site Next.js)
1. Vercel > **Add New > Project** > importer le dépôt.
2. **Root Directory : `frontend`** (Framework : Next.js, détecté seul).
3. Variables d'environnement (Production) :

| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://solima-api.onrender.com/api` |
| `SOLIMA_BACKEND_API_URL` | `https://solima-api.onrender.com/api` |
| `NEXT_PUBLIC_DEMO_CONTENT` | `false` (aucun contenu fictif en production) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | adresse affichée sur la page Contact |

4. Deploy. Noter l'adresse obtenue (`https://<projet>.vercel.app`).

## 5. Relier les deux
Render > `solima-api` > Environment : `FRONTEND_URL=https://<projet>.vercel.app` > Save (redéploiement automatique).
Sans cela, le navigateur bloque les appels à l'API (CORS) et la connexion échoue.

## 6. Vérifications après déploiement
- [ ] Accueil, Actions, Missions, Transparence, Contact s'affichent sans contenu fictif.
- [ ] `/login` : connexion avec `SOLIMA_ADMIN_EMAIL` → page « Créez votre mot de passe » → tableau de bord admin.
- [ ] Utilisateurs : créer un compte trésorière → 1re connexion → nouveau mot de passe exigé.
- [ ] `/devenir-partenaire` : envoyer une demande → message « en attente » ; la valider depuis le tableau de bord → le partenaire peut se connecter.
- [ ] Publier une photo (Photos & vidéos) → visible sur `/actions` ; redéployer Render → la photo est toujours là (R2 OK).
- [ ] Bénévole avec CV → CV téléchargeable depuis le tableau de bord, **pas** accessible par une URL publique.
- [ ] Inscription aux actualités → e-mail visible dans les journaux Render (`MAIL_MAILER=log`).

## Ce qui reste local
`.env`, `.env.local` et la base SQLite locale ne sont pas modifiés et restent hors de Git : le projet tourne toujours en local comme avant.
