# SOLIMA — Correctif de navigation

## Fichier à remplacer

Remplacer le fichier existant :

`frontend/components/SiteHeader.tsx`

par celui fourni dans cette archive, en conservant exactement le même chemin.

## Résultat attendu

- Une seule barre de navigation sur le site public.
- Logo et nom SOLIMA à gauche.
- Liens principaux regroupés au centre sur grand écran.
- Bouton « Faire un don » à droite.
- Menu mobile accessible avec un seul bouton.
- Suppression de la bande supérieure et des éléments de navigation redondants dans ce composant.

Aucune page ni donnée n'est supprimée ou modifiée par ce correctif.

## Vérification

Depuis `frontend` :

```bash
npx tsc --noEmit
npm run build
```

Si une deuxième barre apparaît encore après remplacement, elle est rendue par un autre composant ou par une page imbriquée. Dans ce cas, vérifier qu'aucun autre composant d'en-tête n'est ajouté dans `app/page.tsx` ou dans les layouts imbriqués.
