// Configuration de la grille — même syntaxe que du JSON.
//
// Les formes sont dans assets/new_formes/.
//
// "couleurs" : couleur principale de chaque fichier de forme (utilisée pour la transition au clic).
// "cases"    : lues de gauche à droite, puis de haut en bas. null = case vide.
//   Options d'une case : "rotation", "echelle", "couleur" (remplace celle de la forme),
//   "titre" et "texte" (contenu de la page de détail),
//   "texteTourne" : le texte de la forme tourne lentement sur lui-même
//   (secondes par tour complet).
//   "photos": "familles" : les photos de pages/N/ sont groupées par famille (début du
//   nom de fichier : Betty1.jpg, Betty2.jpg… = famille "Betty") et affichées une famille
//   à la fois, en quinconce ; espace ou → passe à la famille suivante.
//   "photos": "alignes" : les visuels de pages/N/ côte à côte au milieu de la page.
//   "photos": "tuiles" : mur de tuiles sur toute la page ; les tuiles se retournent
//   au hasard pour révéler les autres photos.
//   "photos": "pile" : les visuels empilés comme un jeu de cartes ; celui du dessus
//   repasse régulièrement sous la pile.
//   Sans cette option : carrousel.
//
// Le texte des formes est séparé de la forme dans assets/calques/ (voir calques.js,
// généré par : python3 outils/generer-calques.py).
// "creux"    : formes trouées au centre (anneaux). Valeur = diamètre du trou / hauteur
//   de la forme. Au clic, le trou est rempli rapidement pour former un disque plein.
window.GRILLE = {
  "colonnes": 5,
  "couleurs": {
    "01.svg": "#f18398",
    "02.svg": "#fff",
    "03.svg": "#f18398",
    "04.svg": "#fff",
    "05.svg": "#66aedd",
    "06.svg": "#fff",
    "07.svg": "#f18398",
    "08.svg": "#66aedd",
    "09.svg": "#66aedd",
    "10.svg": "#fff",
    "11.svg": "#f18398",
    "12.svg": "#66aedd",
    "13.svg": "#fff",
    "14.svg": "#f18398",
    "15.svg": "#66aedd",
    "16.svg": "#66aedd",
    "17.svg": "#fff",
    "18.svg": "#f18398",
    "19.svg": "#fff",
    "20.svg": "#f18398"
  },
  "creux": {
    "02.svg": 0.455,
    "14.svg": 0.455
  },
  "cases": [
    { "forme": "01.svg", "titre": "Janvier", "texte": "Ce qui s'est passé…" },
    { "forme": "02.svg" },
    { "forme": "03.svg" },
    { "forme": "04.svg" },
    { "forme": "05.svg" },

    { "forme": "06.svg" },
    { "forme": "07.svg", "photos": "tuiles" },
    { "forme": "08.svg" },
    { "forme": "09.svg" },
    { "forme": "10.svg" },

    { "forme": "11.svg", "photos": "familles" },
    { "forme": "12.svg" },
    { "forme": "13.svg" },
    { "forme": "14.svg", "texteTourne": 30, "photos": "pile" },
    { "forme": "15.svg" },

    { "forme": "16.svg", "photos": "alignes" },
    { "forme": "17.svg" },
    { "forme": "18.svg" },
    { "forme": "19.svg" },
    { "forme": "20.svg" }
  ]
};
