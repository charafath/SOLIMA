# SOLIMA — Refonte de la page d’accueil

## Fichiers à remplacer
- `frontend/app/page.tsx`
- `frontend/components/SiteHeader.tsx`

## Installation
Extraire le ZIP à la racine du projet `SOLIMA/solima/` en conservant les chemins. Accepter le remplacement des deux fichiers. Aucun autre fichier ni aucune donnée backend ne sont modifiés.

## Vérifications
La refonte réutilise les composants existants `ImpactCounters` et `NewsFeed`, les routes déjà présentes et le logo `public/logo.png`. Elle n’ajoute aucune dépendance.
Après intégration, depuis `frontend` :
```powershell
npx tsc --noEmit
npm run build
```

Si une deuxième barre de navigation reste visible après remplacement, rechercher un autre rendu de `SiteHeader` dans les layouts imbriqués ou dans la page d’accueil : le layout racine doit afficher le composant une seule fois.
