# Déploiement de SOLIMA — Render (API + PostgreSQL) puis Vercel (site)

Aucun secret n'est dans Git : tout se saisit dans les tableaux de bord Render et Vercel.

## 1. Render (API Laravel + base PostgreSQL)
1. render.com > se connecter avec GitHub > **New > Blueprint** > dépôt **SOLIMA** > Apply.
2. Render demande 3 valeurs :
   - `SOLIMA_ADMIN_EMAIL` : votre adresse (compte administrateur créé au premier démarrage) ;
   - `SOLIMA_ADMIN_PASSWORD` : mot de passe provisoire (12 caractères min.) — changement exigé à la 1re connexion ;
   - `FRONTEND_URL` : laisser vide pour l'instant (rempli à l'étape 3).
3. Attendre « Live » (premier build ≈ 5 à 10 min). `APP_KEY`, l'URL et la base sont configurées automatiquement.
4. Vérifier : `https://solima-api.onrender.com/up` (page verte) et `…/api/public/counters` (JSON).
   Si Render a donné une autre adresse (ex. `solima-api-xxxx.onrender.com`), utilisez-la partout ensuite.

## 2. Vercel (site Next.js)
1. vercel.com > se connecter avec GitHub > **Add New > Project** > importer **SOLIMA**.
2. **Root Directory : `frontend`** (bouton Edit à côté du nom du dossier).
3. Environment Variables :

| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://solima-api.onrender.com/api` |
| `SOLIMA_BACKEND_API_URL` | `https://solima-api.onrender.com/api` |
| `NEXT_PUBLIC_DEMO_CONTENT` | `false` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | adresse affichée sur la page Contact |

4. Deploy, puis noter l'adresse du site (ex. `https://solima.vercel.app`).

## 3. Relier le site à l'API
Render > `solima-api` > **Environment** > `FRONTEND_URL` = adresse Vercel (sans `/` final) > Save.
Render redéploie seul. Sans cette étape, la connexion échoue (le navigateur bloque l'API : CORS).

## 4. Vérifier
- [ ] Le site s'affiche, sans contenu de démonstration.
- [ ] `/login` avec `SOLIMA_ADMIN_EMAIL` → « Créez votre mot de passe » → tableau de bord admin.
- [ ] Création d'un compte, demande partenaire sur `/devenir-partenaire`, validation, publication d'une photo.

## Limites de cette première mise en ligne (à traiter avant la vraie production)
- **Fichiers** (photos, CV, documents) stockés sur le serveur Render : **effacés à chaque redéploiement**.
  Solution : Cloudflare R2 — deux buckets (`solima-public` avec accès public, `solima-private` sans), puis dans Render :
  `MEDIA_DISK=s3`, `VOLUNTEER_DISK=s3_private`, `FILESYSTEM_DISK=s3_private`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
  `AWS_DEFAULT_REGION=auto`, `AWS_BUCKET=solima-public`, `AWS_PRIVATE_BUCKET=solima-private`,
  `AWS_ENDPOINT=https://<ID_COMPTE>.r2.cloudflarestorage.com`, `AWS_URL=<URL publique du bucket>`, `AWS_USE_PATH_STYLE_ENDPOINT=true`.
- **E-mails** (Brevo, gratuit 300/jour) : dans Render, `MAIL_MAILER=smtp`, `MAIL_USERNAME` (identifiant SMTP Brevo),
  `MAIL_PASSWORD` (clé SMTP `xsmtpsib-…`), `MAIL_FROM_ADDRESS` (expéditeur validé dans Brevo) ; port 2525 déjà réglé.
  Autre possibilité : API Brevo avec `MAIL_MAILER=brevo`,
  `BREVO_API_KEY`, `MAIL_FROM_ADDRESS` (domaine vérifié dans Brevo : SPF, DKIM, DMARC).
- **Offres gratuites** : base supprimée après 30 jours ; API en veille après 15 min. Passer `solima-db` en `basic-256mb`
  et `solima-api` en `starter`.
- **Paiements Mobile Money** : `FEDAPAY_WEBHOOK_SECRET`, `KKIAPAY_WEBHOOK_SECRET` à ajouter quand les comptes existent.

## Ce qui reste local
`.env`, `.env.local` et la base SQLite locale ne sont pas modifiés : le projet tourne toujours en local comme avant.
