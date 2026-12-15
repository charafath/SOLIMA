# SOLIMA — Plateforme Web & Outil Terrain (Complète)

Application complète conforme au Cahier des Charges v2.0 (Décembre 2026) :
- **Portail public** : Accueil dynamique, compteurs d'impact, fil des actualités au Bénin, pôles d'action (`/actions`), missions (`/missions`), dons hybrides Europe/Bénin (`/don`), recrutement bénévoles multi-étapes (`/benevoles`), transparence (`/transparence`) et pages légales RGPD.
- **Espace terrain & back-office (PWA hors-ligne)** : Connexion Sanctum (`/login`), suivi patients anonymisé avec stockage local IndexedDB/Dexie (`/terrain`), gestion des stocks pharmaceutiques par lot et alertes, coordination des missions, validation des candidatures, exports PDF et CSV.
- **Backend Laravel 11 + PostgreSQL** : Authentification Sanctum, rôles Spatie Permission, chiffrement médical (`Crypt`), webhooks HMAC FedaPay/Kkiapay, e-mails en file d'attente, commande `stock:alerts` et tests automatisés (`tests/Feature/SolimaApiTest.php`).
