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
- `forme` : nom du fichier dans `assets/new_formes/`.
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

## Formes déjà ouvertes

Une forme ouverte devient jaune (#fced2b) sur la grille, et son texte passe en noir. C'est mémorisé dans le
navigateur (`localStorage` : les cookies ne fonctionnent pas en `file://` dans Chrome),
donc ça survit à un rafraîchissement.

- Pour tout réinitialiser : ouvrir `index.html?reset` (ou vider les données du site).
- La mémoire est liée à la **position** de la case : si vous réordonnez `grid.js`,
  faites un reset.

## Texte des formes — `assets/calques/` et `calques.js`

Le texte des formes est séparé de la forme (calques `NN-forme.svg` / `NN-texte.svg`) pour
pouvoir l'animer à part : au clic, le texte s'efface d'abord, puis la forme s'agrandit ;
`"texteTourne": 30` dans `grid.js` fait tourner le texte d'une forme.

**Après avoir ajouté ou modifié une forme avec du texte, relancer :**

```sh
python3 outils/generer-calques.py
```

Le script repère les SVG qui ont un groupe `forms` et un groupe `TXT_VECTOR`.

## Photos des pages de détail — `pages/N/` et `photos.js`

Les photos de la case `data-index="N"` se rangent dans `pages/N/` (jpg, png, webp, gif, avif, svg).
Elles s'affichent dans un carrousel en cercle, qui passe à la suivante toutes les 3 s.
Ordre : celui des noms de fichiers (numérique : 2.jpg avant 10.jpg).

**Après avoir ajouté, retiré ou renommé des photos, relancer :**

```sh
python3 outils/generer-photos.py
```

### Composition par familles

Avec `"photos": "familles"` sur une case de `grid.js` (ex. la case 10), les photos sont
groupées par famille d'après le début de leur nom (`Betty1.jpg`, `Betty2.jpg`… = « Betty »)
et affichées une famille à la fois, en quinconce sur deux rangées, l'une après l'autre.
**Espace** ou **→** passe à la famille suivante (← la précédente, un clic aussi).

### Visuels côte à côte

Avec `"photos": "alignes"` sur une case de `grid.js` (ex. la case 15), les visuels de
`pages/N/` s'affichent côte à côte au milieu de la page, et apparaissent l'un après l'autre.
