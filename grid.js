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
//   "texteDemiTour" : le texte fait un demi-tour (180°) toutes les N secondes.
//   "texteAnime" : SVG animé utilisé à la place du calque texte (ex. assets/animations/aixb.svg).
//   "photos": "familles" : les photos de pages/N/ sont groupées par famille (début du
//   nom de fichier : Betty1.jpg, Betty2.jpg… = famille "Betty") et affichées une famille
//   à la fois, en quinconce ; espace ou → passe à la famille suivante.
//   "photos": "alignes" : les visuels de pages/N/ côte à côte au milieu de la page.
//   "photos": "tuiles" : mur de tuiles sur toute la page ; les tuiles se retournent
//   au hasard pour révéler les autres photos.
//   "fond": "bg.png" : cette image de pages/N/ couvre tout le fond de la page.
//   "photos": "jeu" : page vide (ni titre ni photos) ; le jeu s'intègre dans <div id="jeu-ecran">.
//   "ecran" : { x, y, largeur, hauteur } en % de l'image de fond : la zone du jeu
//   (ex. l'écran de la borne) ; elle suit le fond quelle que soit la taille de la fenêtre.
//   "video" : une vidéo de pages/N/ jouée en boucle dans cette zone (sans le son), depuis
//   le début à chaque ouverture de la page.
//   "eclairs": true : des éclairs bleus zèbrent la page par moments (eclairs.js).
//   "photos": "effeuillage" : les visuels de pages/N/ empilés (un peu de travers) ; espace
//   (ou →) enlève celui du dessus, ← le remet ; après le dernier, la pile se reforme.
//   "photos": "diaporama" : les visuels de pages/N/ un par un, en fondu ; espace (ou →)
//   passe au suivant, ← revient au précédent ; après le dernier, retour au premier.
//   "photos": "pile" : les visuels empilés comme un jeu de cartes ; celui du dessus
//   repasse régulièrement sous la pile.
//   "photos": "scene" + "scene": [...] : les images de pages/N/ tombent sur la page l'une
//   après l'autre, dans l'ordre de la liste (la dernière passe par-dessus les autres).
//   Pour chaque image : "image" (nom du fichier), "entree" (fondu, gauche, droite,
//   descente, zoom), position "left" / "right" / "top" / "bottom", "largeur" et
//   "rotation" (inclinaison finale en degrés)
//   (en vw / vh / % de l'écran ; une position négative fait déborder l'image de l'écran).
//   "photos": "etagere" + "etagere": {...} : des livres posés sur une tablette.
//   "tablette" (image), "livres" : [{ "image" }] rangés de gauche à droite, centrés sur
//   la tablette ; "ecart" = pixels entre deux livres (négatif : ils se chevauchent) ;
//   "enfoncement" = de combien de pixels le bas des livres descend sur la tablette.
//   (Un livre peut avoir "x" : position imposée de son bord gauche, en pixels de la tablette.)
// - "photos": "quiz" : un QCM, une question à la fois (pas besoin de photos). Avec
//   "quiz" : [{ "question", "reponses" : ["…", "…", "…"], "bonne" : "A" | "B" | "C" | "D" }].
//   Facultatif : "precision" (petite phrase sous la question) ; une réponse peut aussi être
//   { "texte", "detail" } (titre en gras + précision en dessous).
//   "code": true affiche les réponses en police de code.
//   Une réponse { … } peut aussi avoir "icone" (un emoji affiché en grand devant le texte).
// - "chrono" : durée du chrono de la page, en secondes (sinon 30 s).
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
    "02.svg": "#66aedd",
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
    {
      "forme": "01.svg",
      "photos": "quiz",
      "chrono": 180,
      "quiz": [
        {
          "question": "10.000.000 €, c’est quoi ?",
          "reponses": [
            "Le chiffre d’affaires du département digital",
            "L’argent dépensé par le département digital chez Fischer",
            "Le chiffre d’affaires généré par le plus gros e-shop qu’on a développé"
          ],
          "bonne": "C"
        },
        {
          "question": "Et selon moi, quel est notre meilleur e‑shop, celui qu’on préfère, celui qu’on adore ?",
          "precision": "Une réponse fausse entraînera un rendez-vous dans le bureau de Marc lundi.",
          "reponses": [
            "Drinx.lu",
            "Le site des Éditions Guy Binsfeld",
            "L’e‑shop de Bernard-Massard"
          ],
          "bonne": "B"
        },
        {
          "question": "Combien de sites gérons-nous aujourd’hui ?",
          "reponses": [
            "1 seul, binsfeld.lu",
            "Personne ne sait, le fichier Excel a planté en 2019",
            "154"
          ],
          "bonne": "C"
        },
        {
          "question": "Combien de fois le mot « urgent » est-il apparu dans les demandes reçues en 2026 ?",
          "reponses": [
            "0, les gens n’osent pas",
            "Toutes. Toutes les demandes sont urgentes bien sûr.",
            "8.942 (c’est le vrai chiffre)"
          ],
          "bonne": "B"
        },
        {
          "question": "Trouvez l’intrus : quel langage n’a PAS cet animal comme mascotte ?",
          "precision": "Les explications sont, bien entendu, toutes scientifiquement prouvées.",
          "reponses": [
            { "icone": "🐘", "texte": "PHP : un éléphant" },
            { "icone": "🦀", "texte": "Rust : un crabe" },
            { "icone": "🐧", "texte": "Python : un pingouin" },
            { "icone": "🐳", "texte": "Docker : une baleine" }
          ],
          "bonne": "C"
        },
        {
          "question": "Et enfin, quel est notre CMS préféré ?",
          "reponses": ["WordPress", "Drupal", "Typo3"],
          "bonne": "A"
        }
      ]
    },
    { "forme": "02.svg", "texteDemiTour": 4, "photos": "diaporama", "eclairs": true },
    { "forme": "03.svg" },
    { "forme": "04.svg" },
    { "forme": "05.svg" },

    { "forme": "06.svg", "texteAnime": "assets/animations/pepites.svg" },
    { "forme": "07.svg", "photos": "tuiles" },
    { "forme": "08.svg" },
    { "forme": "09.svg", "photos": "effeuillage", "chrono": 180 },
    { "forme": "10.svg" },

    { "forme": "11.svg", "photos": "familles" },
    {
      "forme": "12.svg",
      "photos": "etagere",
      "etagere": {
        "tablette": "00_Tablette.png",
        "enfoncement": 17,
        "ecart": -3,
        "livres": [
          { "image": "01_La_sante_de_demain.png" },
          { "image": "02_Lorentzweiler.png" },
          { "image": "03_Cebi.png" },
          { "image": "04_Colmar_Berg.png" },
          { "image": "05_Plus_leger_que_l_air.png" },
          { "image": "06_CHL.png" },
          { "image": "07_La_paix_inachevee.png" }
        ]
      }
    },
    { "forme": "13.svg" },
    { "forme": "14.svg", "texteTourne": 30, "photos": "pile" },
    { "forme": "15.svg" },

    { "forme": "16.svg", "photos": "alignes" },
    { "forme": "17.svg", "fond": "bg.png", "photos": "jeu", "video": "game.mp4",
      "ecran": { "x": 29.25, "y": 18.92, "largeur": 41.51, "hauteur": 63.44 } },
    { "forme": "18.svg", "texteAnime": "assets/animations/aixb.svg" },
    {
      "forme": "19.svg",
      "photos": "scene",
      "scene": [
        { "image": "1.png", "entree": "fondu", "right": "5vw", "bottom": "4vh", "largeur": "20vw" },
        { "image": "5.jpg", "entree": "gauche", "left": "-22vw", "top": "14vh", "largeur": "44vw", "rotation": -15 },
        { "image": "3.png", "entree": "droite", "right": "0", "top": "5vh", "largeur": "36vw" },
        { "image": "4.png", "entree": "descente", "left": "50vw", "top": "36vh", "largeur": "22vw" },
        { "image": "2.png", "entree": "zoom", "left": "20vw", "top": "40vh", "largeur": "26vw" }
      ]
    },
    { "forme": "20.svg" }
  ]
};
