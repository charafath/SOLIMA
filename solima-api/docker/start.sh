#!/bin/sh
# Démarrage sur Render : migrations, caches, file d'attente + planificateur, puis Apache sur $PORT.
set -e

PORT="${PORT:-10000}"

# Render génère APP_KEY (32 octets en base64, stable entre déploiements) sans le préfixe attendu par Laravel.
# Cette clé ne doit jamais changer : elle chiffre les données médicales.
case "$APP_KEY" in
  base64:*) ;;
  "") echo "APP_KEY manquante" >&2; exit 1 ;;
  *) export APP_KEY="base64:$APP_KEY" ;;
esac
sed -i "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/:80>/:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Photos sur le disque local (tant que R2 n'est pas configuré) : lien public/storage.
php artisan storage:link --force >/dev/null 2>&1 || true
# Passage vers Neon (base gratuite sans date de fin) : si NEON_DATABASE_URL est renseignée dans Render,
# Neon devient la base du site ; l'ancienne base Render est seulement lue, une fois, pour copier les données.
if [ -n "$NEON_DATABASE_URL" ]; then
  export OLD_DB_URL="$DB_URL"
  export DB_URL="$NEON_DATABASE_URL"
  echo "Base de données : Neon"
fi

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force
# Copie unique des données de l'ancienne base (sans effet si Neon est déjà remplie ou sans ancienne base).
# Un échec arrête le démarrage : Render garde alors la version précédente en ligne, sur l'ancienne base.
if [ -n "$NEON_DATABASE_URL" ]; then
  php artisan solima:copy-database
fi
# Rôles + compteurs + premier administrateur (ne remplace jamais un compte ou un chiffre existant).
php artisan db:seed --class=RolesAndCountersSeeder --force
chown -R www-data:www-data storage bootstrap/cache

# shortcut: worker et planificateur dans le même conteneur que le site ; passer à un « Background Worker » Render si le volume d'e-mails grandit.
su -s /bin/sh www-data -c "php artisan queue:work --sleep=3 --tries=3 --max-time=3600" &
su -s /bin/sh www-data -c "php artisan schedule:work" &

exec apache2-foreground
