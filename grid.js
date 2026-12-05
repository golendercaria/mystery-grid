// Configuration de la grille — même syntaxe que du JSON.
//
// "couleurs" : couleur de chaque fichier de forme (utilisée pour la transition au clic).
// "cases"    : lues de gauche à droite, puis de haut en bas. null = case vide.
//   Options d'une case : "rotation", "echelle", "couleur" (remplace celle de la forme),
//   "titre" et "texte" (contenu de la page de détail).
// "creux"    : formes trouées au centre (anneaux). Valeur = diamètre du trou / hauteur
//   de la forme. Au clic, le trou est rempli rapidement pour former un disque plein.
window.GRILLE = {
  "colonnes": 5,
  "couleurs": {
    "Artboard 5.svg": "#f18398",
    "Artboard 6.svg": "#66aedd",
    "Artboard 7.svg": "#fff",
    "Artboard 8.svg": "#f18398",
    "Artboard 9.svg": "#f18398",
    "Artboard 10.svg": "#66aedd",
    "Artboard 11.svg": "#fff",
    "Artboard 12.svg": "#66aedd",
    "Artboard 13.svg": "#fff",
    "Artboard 14.svg": "#f18398",
    "Artboard 15.svg": "#f18398",
    "Artboard 16.svg": "#66aedd",
    "Artboard 17.svg": "#66aedd",
    "Artboard 18.svg": "#fff",
    "Artboard 19.svg": "#fff",
    "Artboard 20.svg": "#66aedd",
    "Artboard 21.svg": "#fff",
    "Artboard 22.svg": "#f18398"
  },
  "creux": {
    "Artboard 7.svg": 0.455,
    "Artboard 8.svg": 0.455
  },
  "cases": [
    { "forme": "Artboard 5.svg", "titre": "Janvier", "texte": "Ce qui s'est passé…" },
    { "forme": "Artboard 6.svg" },
    { "forme": "Artboard 7.svg" },
    { "forme": "Artboard 8.svg" },
    { "forme": "Artboard 9.svg" },

    { "forme": "Artboard 10.svg" },
    { "forme": "Artboard 11.svg" },
    { "forme": "Artboard 12.svg" },
    { "forme": "Artboard 13.svg" },
    { "forme": "Artboard 14.svg" },

    { "forme": "Artboard 15.svg" },
    { "forme": "Artboard 16.svg" },
    { "forme": "Artboard 17.svg" },
    { "forme": "Artboard 18.svg" },
    { "forme": "Artboard 19.svg" },

    { "forme": "Artboard 20.svg" },
    { "forme": "Artboard 21.svg" },
    { "forme": "Artboard 22.svg" },
    { "forme": "Artboard 5.svg", "rotation": 90 },
    { "forme": "Artboard 9.svg", "rotation": 15, "echelle": 0.8 }
  ]
};
