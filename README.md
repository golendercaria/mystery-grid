# Mystery Grid — What happened in 2026

## Lancer

Ouvrir `index.html` directement dans le navigateur (double-clic). Aucun serveur nécessaire.
Appuyer sur **espace** (ou cliquer) pour passer à la grille.

## Éditer la grille — `grid.js`

La configuration est dans `grid.js` (un fichier JS plutôt que JSON, car le navigateur
ne peut pas charger un `.json` en `file://`). Le contenu après `window.GRILLE =` suit
la syntaxe JSON :

```js
window.GRILLE = {
  "colonnes": 5,
  "cases": [
    { "forme": "Artboard 5.svg" },
    { "forme": "Artboard 9.svg", "rotation": 45, "echelle": 0.8 },
    null
  ]
};
```

- Les cases sont lues dans l'ordre, de gauche à droite puis de haut en bas (5 par ligne).
- `forme` : nom du fichier dans `assets/formes/`.
- `rotation` (optionnel) : en degrés.
- `echelle` (optionnel) : 1 = taille normale.
- `null` : case vide.

Recharger la page après modification.

## Couleurs & page de détail

Au clic sur une forme, elle s'agrandit jusqu'à couvrir toute la page puis la page de détail s'affiche
(retour avec le bouton ou la touche Échap).

- `couleurs` (dans `grid.js`) : la couleur de chaque fichier SVG. Le navigateur ne peut pas
  lire l'intérieur des SVG en `file://`, donc **pensez à ajouter la couleur quand vous ajoutez
  une nouvelle forme** (sinon : blanc).
- Options d'une case : `couleur` (remplace celle de la forme), `titre`, `texte`.
