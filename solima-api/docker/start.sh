#!/bin/sh
# Démarrage sur Render : migrations, caches, file d'attente + planificateur, puis Apache sur $PORT.
set -e

PORT="${PORT:-10000}"
sed -i "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/:80>/:${PORT}>/" /etc/apache2/sites-available/000-default.conf

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force
# Rôles + compteurs + premier administrateur (ne remplace jamais un compte ou un chiffre existant).
php artisan db:seed --class=RolesAndCountersSeeder --force
chown -R www-data:www-data storage bootstrap/cache

# shortcut: worker et planificateur dans le même conteneur que le site ; passer à un « Background Worker » Render si le volume d'e-mails grandit.
su -s /bin/sh www-data -c "php artisan queue:work --sleep=3 --tries=3 --max-time=3600" &
su -s /bin/sh www-data -c "php artisan schedule:work" &

exec apache2-foreground
