const DOSSIER_FORMES = "assets/new_formes/";
const DUREE_OUVERTURE = 900; // ms : agrandissement de la forme
const DUREE_FONDU_TEXTE = 400; // ms : le texte s'efface avant l'agrandissement
const DUREE_FERMETURE = 700; // ms : la forme revient à sa place

const intro = document.getElementById("intro");
const systeme = document.getElementById("systeme");
const grille = document.getElementById("grille");
const voile = document.getElementById("voile");
const detail = document.getElementById("detail");
const detailForme = document.getElementById("detail-forme");
const detailNumero = document.getElementById("detail-numero");
const detailTitre = document.getElementById("detail-titre");
const detailTexte = document.getElementById("detail-texte");
const boutonRetour = document.getElementById("retour");

const config = window.GRILLE || {};
const couleurs = config.couleurs || {};
const reduireMouvement = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Formes déjà ouvertes (mémorisées dans le navigateur) ----------
// localStorage plutôt qu'un cookie : Chrome n'enregistre pas les cookies en file://.
// Pour tout réinitialiser : ouvrir index.html?reset
const CLE_VISITEES = "mystery-grid-visitees";

function lireVisitees() {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLE_VISITEES)) || []);
  } catch {
    return new Set();
  }
}

function memoriserVisitee(index) {
  const visitees = lireVisitees();
  visitees.add(Number(index));
  try {
    localStorage.setItem(CLE_VISITEES, JSON.stringify([...visitees]));
  } catch {
    // stockage indisponible (navigation privée…) : tant pis, ça reste pour la session
  }
}

function reinitialiser() {
  try { localStorage.removeItem(CLE_VISITEES); } catch {}
  grille.querySelectorAll(".visitee").forEach((c) => c.classList.remove("visitee"));
  majBoutonReset();
}

if (new URLSearchParams(location.search).has("reset")) {
  try { localStorage.removeItem(CLE_VISITEES); } catch {}
  history.replaceState(null, "", location.pathname);
}

// Bouton reset de l'accueil : visible seulement s'il y a quelque chose à effacer
const boutonReset = document.getElementById("reset");
function majBoutonReset() {
  boutonReset.hidden = lireVisitees().size === 0;
}
boutonReset.addEventListener("click", (e) => {
  e.stopPropagation(); // sinon le clic sur l'accueil ouvre la grille
  reinitialiser();
});
majBoutonReset();

// "intro" → "systeme" ⇄ "detail" ("transition" pendant les animations)
function changerEtape(etape) {
  document.body.dataset.etape = etape;
}
const etape = () => document.body.dataset.etape;
changerEtape("intro");

// ---------- Grille ----------

function chargerGrille() {
  if (!window.GRILLE) {
    grille.textContent = "grid.js introuvable ou invalide (voir la console).";
    return;
  }

  const colonnes = config.colonnes ?? 5;
  const cases = config.cases ?? [];
  grille.style.setProperty("--colonnes", colonnes);
  grille.style.setProperty("--lignes", Math.ceil(cases.length / colonnes));

  const visitees = lireVisitees();
  grille.replaceChildren(
    ...cases.map((c, i) => {
      const cellule = document.createElement("div");
      cellule.className = "case";
      cellule.dataset.index = i;

      // Une case vide : null ou {} sans "forme"
      if (c && c.forme) {
        const img = document.createElement("img");
        img.src = DOSSIER_FORMES + encodeURIComponent(c.forme);
        img.alt = "";
        img.draggable = false;
        img.style.setProperty("--i", i);
        if (c.rotation) img.style.setProperty("--rotation", `${c.rotation}deg`);
        if (c.echelle) img.style.setProperty("--echelle", c.echelle);
        cellule.appendChild(img);

        // forme avec texte (calques.js) : la forme seule + le texte par-dessus,
        // pour pouvoir effacer le texte au clic (ou le faire tourner : "texteTourne")
        const calque = (window.CALQUES || {})[c.forme];
        if (calque) {
          img.src = calque.forme;
          const texte = img.cloneNode();
          texte.src = c.texteAnime || calque.texte; // "texteAnime" : SVG animé à la place
          texte.classList.add("calque-texte");
          if (c.texteTourne) {
            texte.classList.add("calque-tournant");
            texte.style.setProperty("--tour", `${c.texteTourne}s`);
          }
          if (c.texteDemiTour) {
            texte.classList.add("calque-demi-tour");
            texte.style.setProperty("--demi-tour", `${c.texteDemiTour}s`);
          }
          cellule.appendChild(texte);
        }
        if (visitees.has(i)) cellule.classList.add("visitee");
        cellule.addEventListener("click", () => ouvrirDetail(cellule, c, i));
      }
      return cellule;
    })
  );
}

function entrerDansLeSysteme() {
  if (etape() !== "intro") return;
  changerEtape("systeme");
  intro.classList.remove("actif");
  intro.setAttribute("aria-hidden", "true");
  systeme.classList.add("actif");
  systeme.removeAttribute("aria-hidden");
  // on attend la fin de l'apparition en cascade avant les premières animations
  demarrerAnimations(grille, 1800);
}

// ---------- Transition (la forme s'agrandit) & page de détail ----------

const formeZoom = document.getElementById("forme-zoom");
const formeZoomImg = formeZoom.querySelector("img");
const bouchon = document.getElementById("bouchon");
const creux = config.creux || {};
const PART_BOUCHON = 0.3; // part de la transition pendant laquelle le trou se remplit
let celluleOuverte = null; // la case d'où part la transition, pour y revenir

// Échelle nécessaire pour que la forme dépasse largement l'écran,
// même si elle est fine ou creusée (étoile, croix…).
function echelleFinale(rect) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const demiDiagonale = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
  return (demiDiagonale * 2 * 2.5) / Math.min(rect.width, rect.height);
}

function remplirDetail(c, i) {
  const couleur = c.couleur || couleurs[c.forme] || "#fff";
  document.documentElement.style.setProperty("--couleur", couleur);
  detailForme.src = DOSSIER_FORMES + encodeURIComponent(c.forme);
  detailForme.style.setProperty("--rotation", `${c.rotation || 0}deg`);
  detailForme.style.setProperty("--echelle", c.echelle || 1);
  detailNumero.textContent = `Mystère n°${String(i + 1).padStart(2, "0")}`;
  detailTitre.textContent = c.titre || "Titre à venir";
  detailTexte.textContent = c.texte || "";

  // photos de la page (pages/N/, listées dans photos.js) : carrousel
  // "fond" : une image de pages/N/ en fond de toute la page (retirée des photos)
  const fond = c.fond ? `pages/${i}/${c.fond}` : "";
  detail.style.setProperty("--fond", fond ? `url("${encodeURI(fond)}")` : "none");
  detail.classList.toggle("avec-fond", !!fond);
  const photos = ((window.PHOTOS || {})[i] || []).filter((p) => p !== fond);
  // "son" : un fichier audio de pages/N/ qui joue en boucle tant qu'on est sur la page
  lancerSon(c.son ? `pages/${i}/${c.son}` : null);
  // éclairs bleus par moments (lancés quand la page est ouverte)
  avecEclairs = !!c.eclairs;
  // durée du chrono de cette page ("chrono" en secondes dans grid.js)
  dureePage = c.chrono ? c.chrono * 1000 : DUREE_PAGE;
  // quiz : une question à la fois (n'a pas besoin de photos)
  const enQuiz = c.photos === "quiz" && Array.isArray(c.quiz);
  quizEl.hidden = !enQuiz;
  construireQuiz(enQuiz ? c.quiz : []);
  // séquence : les visuels arrivent un par un et se rangent à leur place
  const enSequence = c.photos === "sequence" && Array.isArray(c.sequence);
  sequenceZone.hidden = !enSequence;
  conteneurPhotos.classList.toggle("en-sequence", enSequence);
  construireSequence(enSequence ? c.sequence : [], i, c.groupes);
  // mini-app : le contenu de pages/N/<app> (copié dans photos.js) au milieu de la page
  const enApp = !!c.app;
  appEl.hidden = !enApp;
  construireApp(enApp ? `pages/${i}/${c.app}` : null);
  // jeu : la page reste vide, le conteneur #jeu (plein écran) accueille le jeu
  const enJeu = c.photos === "jeu";
  jeuEl.hidden = !enJeu;
  if (enJeu) construireJeu(c, fond, i);
  else videoJeu = null;
  conteneurPhotos.classList.toggle("en-jeu", enJeu);
  const contenu = photos.length > 0 || enQuiz || enJeu || enApp || enSequence;
  detail.classList.toggle("avec-photos", contenu);
  conteneurPhotos.hidden = !contenu;
  if (!contenu) return;

  // rappel du motif cliqué, dans ses couleurs
  const calqueMotif = (window.CALQUES || {})[c.forme];
  const [motifForme, motifTexte] = carrouselMotif.querySelectorAll("img");
  motifForme.src = calqueMotif ? calqueMotif.forme : DOSSIER_FORMES + encodeURIComponent(c.forme);
  motifTexte.hidden = !calqueMotif;
  if (calqueMotif) motifTexte.src = c.texteAnime || calqueMotif.texte;
  carrouselMotif.style.setProperty("--rotation", `${c.rotation || 0}deg`);
  carrouselMotif.style.setProperty("--echelle", c.echelle || 1);

  // composition par familles : préparée ici, lancée quand la page est ouverte
  const familles = c.photos === "familles";
  // visuels côte à côte au milieu de la page (apparition gérée en CSS)
  const cote = c.photos === "alignes";
  // scène : les images tombent sur la page (animations en CSS, à l'ouverture)
  const enScene = c.photos === "scene" && Array.isArray(c.scene);
  sceneEl.hidden = !enScene;
  conteneurPhotos.classList.toggle("en-scene", enScene);
  sceneEl.replaceChildren(
    ...(enScene ? c.scene : []).map((el, k) => {
      const img = document.createElement("img");
      img.alt = "";
      img.src = `pages/${i}/${el.image}`;
      img.className = `entree-${el.entree || "fondu"}`;
      ["left", "right", "top", "bottom"].forEach((cote) => {
        if (el[cote] !== undefined) img.style[cote] = el[cote];
      });
      img.style.width = el.largeur || "30vw";
      if (el.rotation) img.style.setProperty("--rotation", `${el.rotation}deg`);
      img.style.setProperty("--delai", `${k * SCENE_DELAI + 80}ms`);
      return img;
    })
  );
  // étagère : livres posés sur une tablette (placement en JS, animations en CSS)
  const enEtagere = c.photos === "etagere" && c.etagere;
  etagereEl.hidden = !enEtagere;
  etagereEl.replaceChildren();
  if (enEtagere) construireEtagere(c.etagere, i);
  // effeuillage : visuels empilés, espace enlève celui du dessus
  const enEffeuillage = c.photos === "effeuillage";
  effeuillageEl.hidden = !enEffeuillage;
  construireEffeuillage(enEffeuillage ? photos : []);
  // diaporama : une image à la fois, la suivante à la touche espace
  const enDiaporama = c.photos === "diaporama";
  diaporamaEl.hidden = !enDiaporama;
  // "pleinEcran" : les images couvrent toute la page (sans la forme en rappel)
  conteneurPhotos.classList.toggle("plein-ecran", enDiaporama && !!c.pleinEcran);
  construireDiaporama(enDiaporama ? photos : []);
  // pile de cartes (lancée quand la page est ouverte)
  const enPile = c.photos === "pile";
  pileEl.hidden = !enPile;
  construirePile(enPile ? photos : []);
  // mur de tuiles (lancé quand la page est ouverte)
  const tuiles = c.photos === "tuiles";
  murTuiles.hidden = !tuiles;
  murTuiles.replaceChildren();
  mur.photos = tuiles ? photos : [];
  mur.visibles = c.tuilesVisibles || TUILES_VISIBLES; // "tuilesVisibles" dans grid.js
  conteneurPhotos.classList.toggle("familles", familles);
  composition.hidden = !familles;
  alignes.hidden = !cote;
  carrouselScene.hidden =
    familles || cote || tuiles || enPile || enScene || enEtagere || enQuiz || enDiaporama || enJeu || enEffeuillage || enApp || enSequence;
  // une seule photo : elle flotte doucement (CSS), sans compteur ni défilement
  carrouselScene.classList.toggle("unique", photos.length === 1);
  // une seule photo : pas de compteur ni de défilement, juste la photo
  carrouselCompteur.hidden =
    familles || cote || tuiles || enPile || enScene || enEtagere || enQuiz || enJeu || enApp || enSequence || photos.length < 2;
  // le diaporama garde le compteur « n / total », mais sans barre de défilement auto
  if (enDiaporama || enEffeuillage) carrouselBas.classList.remove("compte");
  // diaporama d'une seule image : juste l'image en grand, sans compteur
  if (enDiaporama && photos.length < 2) carrouselCompteur.hidden = true;
  composition.replaceChildren();
  alignes.replaceChildren(
    ...(cote ? photos : []).map((src, k) => {
      const el = creerVisuelAligne(src, k);
      el.style.setProperty("--delai", `${k * 180 + 200}ms`);
      return el;
    })
  );
  if (cote) {
    rognerSvg(alignes);
    animerBulles();
  }
  if (familles || cote || tuiles || enPile || enScene || enEtagere || enDiaporama || enJeu || enEffeuillage || enApp || enSequence) {
    composition.familles = familles ? grouperParFamille(photos) : [];
    composition.index = -1;
    carrousel.photos = [];
    carrouselScene.querySelectorAll(".carrousel-photo").forEach((el) => el.remove());
    return;
  }
  composition.familles = [];

  carrousel.photos = photos;
  carrousel.index = 0;
  intervalleCarrousel = c.intervalle ? c.intervalle * 1000 : CARROUSEL_INTERVALLE;
  construireCarrousel(photos);
  montrerPhoto(0);
}

// --- Composition par familles (option "photos": "familles" dans grid.js) ---
const composition = document.getElementById("composition");
composition.familles = [];
const alignes = document.getElementById("alignes");

// --- Scène ("photos": "scene") ---
const sceneEl = document.getElementById("scene");
const SCENE_DELAI = 160; // ms entre l'arrivée de deux images

// --- Étagère ("photos": "etagere") ---
const etagereEl = document.getElementById("etagere");

function construireEtagere(config, i) {
  const scene = document.createElement("div");
  scene.className = "etagere-scene";
  const charger = (nom, classe) => {
    const img = document.createElement("img");
    img.alt = "";
    img.className = classe;
    img.src = `pages/${i}/${nom}`;
    scene.appendChild(img);
    return img;
  };
  const tablette = charger(config.tablette, "tablette");
  const livres = config.livres.map((l) => {
    const img = charger(l.image, "livre");
    if (l.x !== undefined) img.dataset.x = l.x; // (img.x existe déjà et n'est pas modifiable)
    return img;
  });
  etagereEl.appendChild(scene);
  const images = [tablette, ...livres];
  Promise.all(
    images.map((img) =>
      img.complete
        ? null
        : new Promise((ok) => {
            img.addEventListener("load", ok, { once: true });
            img.addEventListener("error", ok, { once: true });
          })
    )
  ).then(() => {
    etagereEl.donnees = {
      tablette,
      livres,
      enfoncement: config.enfoncement || 0,
      ecart: config.ecart ?? 1,
    };
    placerEtagere();
  });
}

// tout est calculé en pixels de l'image de la tablette, puis mis à l'échelle de l'écran
function placerEtagere() {
  const d = etagereEl.donnees;
  if (!d || etagereEl.hidden || !d.tablette.isConnected) return;
  const W = d.tablette.naturalWidth;
  const hTab = d.tablette.naturalHeight;
  const hLivres = Math.max(...d.livres.map((l) => l.naturalHeight));
  const H = hLivres + hTab - d.enfoncement;
  const { width: L, height: Hz } = etagereEl.getBoundingClientRect();
  const k = Math.min((L * 0.9) / W, (Hz * 0.92) / H);
  const scene = d.tablette.parentElement;
  Object.assign(scene.style, { width: `${W * k}px`, height: `${H * k}px` });
  Object.assign(d.tablette.style, { left: "0", top: `${(H - hTab) * k}px`, width: `${W * k}px` });
  const sol = H - hTab + d.enfoncement; // bas des livres
  // livres serrés les uns contre les autres, l'ensemble centré sur la tablette
  const largeurRang =
    d.livres.reduce((s, l) => s + l.naturalWidth, 0) + d.ecart * (d.livres.length - 1);
  let x = (W - largeurRang) / 2;
  d.livres.forEach((l) => {
    const gauche = l.dataset.x !== undefined ? Number(l.dataset.x) : x;
    x = gauche + l.naturalWidth + d.ecart;
    Object.assign(l.style, {
      left: `${gauche * k}px`,
      top: `${(sol - l.naturalHeight) * k}px`,
      width: `${l.naturalWidth * k}px`,
    });
  });
  d.echelle = k;
  scene.classList.add("prete");
}
addEventListener("resize", placerEtagere);

// un livre choisi au hasard glisse hors du rang ; après une attente, il rentre pendant
// qu'un autre sort à sa place, en même temps ; nouvelle attente ; etc.
const ETAGERE_DEMARRAGE = 500; // ms avant le premier livre, une fois la page ouverte
const ETAGERE_MOUVEMENT = 650; // ms pour sortir (ou rentrer)
const ETAGERE_ATTENTE = 3000; // ms d'attente entre deux mouvements
const ETAGERE_AVANCEE = 1; // jusqu'où le livre avance sur la tablette (part de "enfoncement")
const ETAGERE_GROSSISSEMENT = 1.07; // le livre sorti paraît plus proche
let minuteurEtagere = null;
let livreSorti = null;

// position « sorti » : la base avance sur le dessus de la tablette (sans la quitter)
// et le livre grandit depuis sa base, comme s'il approchait
function etatSorti() {
  const d = etagereEl.donnees;
  return { translate: `0 ${d.enfoncement * d.echelle * ETAGERE_AVANCEE}px`, scale: ETAGERE_GROSSISSEMENT };
}
const ETAT_RANGE = { translate: "0 0", scale: 1 };

function bougerLivre(livre, sortir) {
  const options = { duration: ETAGERE_MOUVEMENT, easing: "cubic-bezier(.45, 0, .25, 1)", fill: "forwards" };
  livre.getAnimations().forEach((a) => a.cancel());
  livre.style.zIndex = sortir ? 3 : 2; // le livre qui sort passe devant celui qui rentre
  const etapes = sortir ? [ETAT_RANGE, etatSorti()] : [etatSorti(), ETAT_RANGE];
  const anim = livre.animate(etapes, options);
  if (!sortir) anim.finished.then(() => (livre.style.zIndex = "")).catch(() => {});
}

function cycleEtagere() {
  const d = etagereEl.donnees;
  if (etape() !== "detail" || etagereEl.hidden || !d?.tablette.isConnected) return;
  if (!document.hidden) {
    const choix = d.livres.filter((l) => l !== livreSorti);
    const nouveau = choix[Math.floor(Math.random() * choix.length)];
    if (livreSorti) bougerLivre(livreSorti, false); // rentre…
    bougerLivre(nouveau, true); // …pendant que l'autre sort
    livreSorti = nouveau;
  }
  minuteurEtagere = setTimeout(cycleEtagere, ETAGERE_MOUVEMENT + ETAGERE_ATTENTE);
}

function relancerEtagere() {
  clearTimeout(minuteurEtagere);
  livreSorti = null;
  if (reduireMouvement) return;
  minuteurEtagere = setTimeout(cycleEtagere, ETAGERE_DEMARRAGE);
}

// --- Pile de cartes ("photos": "pile") ---
const pileEl = document.getElementById("pile");
const PILE_INTERVALLE = 3000; // ms entre deux passages de carte
const PILE_SORTIE = 550; // ms : la carte du dessus glisse hors de la pile
const PILE_RETOUR = 650; // ms : elle repasse dessous, les autres avancent
const pile = { cartes: [], minuteur: null, occupee: false };

function construirePile(photos) {
  clearInterval(pile.minuteur);
  clearTimeout(minuteurEtagere);
  pile.occupee = false;
  pile.cartes = photos.map((src, k) => {
    const carte = document.createElement("div");
    carte.className = "carte-pile";
    carte.angle = (Math.random() * 2 - 1) * 4; // chaque carte un peu de travers
    carte.style.setProperty("--delai", `${(photos.length - 1 - k) * 120 + 150}ms`);
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    img.addEventListener(
      "load",
      () => (carte.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`),
      { once: true }
    );
    carte.appendChild(img);
    return carte;
  });
  pileEl.replaceChildren(...pile.cartes);
  placerPile();
}

// carte de rang r (0 = dessus) : les suivantes dépassent un peu en haut à droite
function placerCarte(carte, r, sortie = false) {
  const n = pile.cartes.length;
  carte.style.zIndex = sortie ? n + 1 : n - r;
  carte.style.transform = sortie
    ? // assez loin à gauche pour dégager toute la pile avant de repasser dessous
      "translate(-50%, -50%) translateX(-112%) translateY(-3%) rotate(-10deg)"
    : `translate(-50%, -50%) translate(${r * 16}px, ${-r * 14}px) rotate(${carte.angle}deg) scale(${1 - r * 0.035})`;
}

function placerPile() {
  pile.cartes.forEach((carte, r) => placerCarte(carte, r));
}

// la carte du dessus glisse sur le côté, puis passe sous la pile
function cartesSuivante() {
  if (pile.occupee || pile.cartes.length < 2) return;
  pile.occupee = true;
  const dessus = pile.cartes[0];
  dessus.style.transitionDuration = `${PILE_SORTIE}ms`;
  placerCarte(dessus, 0, true);
  setTimeout(() => {
    pile.cartes.push(pile.cartes.shift());
    pile.cartes.forEach((c) => (c.style.transitionDuration = `${PILE_RETOUR}ms`));
    dessus.style.zIndex = 0; // passe derrière toutes les autres avant de revenir
    placerPile();
    dessus.style.zIndex = 0;
    setTimeout(() => {
      placerCarte(dessus, pile.cartes.length - 1);
      pile.occupee = false;
    }, PILE_RETOUR);
  }, PILE_SORTIE);
}

function relancerPile() {
  clearInterval(pile.minuteur);
  if (pile.cartes.length < 2) return;
  pile.minuteur = setInterval(() => {
    if (etape() !== "detail" || document.hidden || pileEl.hidden) return;
    cartesSuivante();
  }, PILE_INTERVALLE);
}

pileEl.addEventListener("click", () => {
  cartesSuivante();
  relancerPile();
});

// --- Mur de tuiles ("photos": "tuiles") ---
const murTuiles = document.getElementById("tuiles");
const TUILES_VISIBLES = 15; // nombre de tuiles visibles environ
const TUILES_INTERVALLE = 1500; // ms entre deux retournements
const mur = { photos: [], file: [], minuteur: null, visibles: TUILES_VISIBLES };

// grille de tuiles carrées qui remplit la zone, chacune avec deux faces (recto / verso)
function construireMur() {
  clearInterval(mur.minuteur);
  clearInterval(pile.minuteur);
  murTuiles.replaceChildren();
  const n = mur.photos.length;
  if (!n) return;
  const { width: L, height: H } = murTuiles.getBoundingClientRect();
  const cote = Math.sqrt((L * H) / Math.min(mur.visibles, n));
  const colonnes = Math.max(1, Math.round(L / cote));
  const rangees = Math.max(1, Math.min(Math.round(H / cote), Math.ceil(n / colonnes)));
  murTuiles.style.gridTemplateColumns = `repeat(${colonnes}, minmax(0, 1fr))`;
  murTuiles.style.gridTemplateRows = `repeat(${rangees}, minmax(0, 1fr))`;

  // ordre de passage des photos : mélangé, puis on boucle
  const melange = [...mur.photos].sort(() => Math.random() - 0.5);
  const total = Math.min(colonnes * rangees, n);
  mur.file = melange.slice(total);
  const ordreApparition = [...Array(total).keys()].sort(() => Math.random() - 0.5);
  for (let k = 0; k < total; k++) {
    const tuile = document.createElement("div");
    tuile.className = "tuile";
    tuile.style.setProperty("--delai", `${ordreApparition[k] * 70 + 150}ms`);
    const carte = document.createElement("div");
    carte.className = "tuile-carte";
    ["recto", "verso"].forEach((face) => {
      const img = document.createElement("img");
      img.alt = "";
      img.className = face;
      if (face === "recto") img.src = melange[k];
      carte.appendChild(img);
    });
    tuile.appendChild(carte);
    murTuiles.appendChild(tuile);
  }
  mur.minuteur = setInterval(retournerTuiles, TUILES_INTERVALLE);
}

// une ou deux tuiles au hasard se retournent et révèlent une photo pas encore affichée
function retournerTuiles() {
  if (etape() !== "detail" || document.hidden || murTuiles.hidden) return;
  const libres = [...murTuiles.querySelectorAll(".tuile:not(.en-cours)")];
  if (!libres.length || !mur.file.length) return;
  const combien = Math.random() < 0.4 ? 2 : 1;
  for (let i = 0; i < combien && libres.length && mur.file.length; i++) {
    const tuile = libres.splice(Math.floor(Math.random() * libres.length), 1)[0];
    const carte = tuile.querySelector(".tuile-carte");
    const retournee = carte.classList.contains("retournee");
    const cachee = carte.querySelector(retournee ? ".recto" : ".verso");
    const visible = carte.querySelector(retournee ? ".verso" : ".recto");
    const nouvelle = mur.file.shift();
    const tourner = () => {
      mur.file.push(visible.getAttribute("src")); // la photo remplacée repasse en fin de file
      carte.classList.toggle("retournee");
      setTimeout(() => tuile.classList.remove("en-cours"), 900);
    };
    tuile.classList.add("en-cours");
    cachee.src = nouvelle;
    if (cachee.complete) tourner();
    else cachee.addEventListener("load", tourner, { once: true });
  }
}

// visuel côte à côte : un SVG est inséré tel quel (pour pouvoir rogner sa marge vide),
// une image classique dans une <img>
function creerVisuelAligne(src, k) {
  const el = document.createElement("div");
  el.className = "aligne";
  const source = (window.SOURCES_SVG || {})[src];
  if (source) {
    // les classes d'Illustrator (.st0…) sont les mêmes dans chaque fichier : on les
    // préfixe pour que les couleurs d'un SVG ne s'appliquent pas aux autres
    el.innerHTML = source.replace(/\b(st\d+)\b/g, `v${k}-$1`);
    el.querySelector("svg")?.removeAttribute("id");
  } else {
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    el.appendChild(img);
  }
  return el;
}

// --- Morphing du fond des bulles (visuels côte à côte) ---
const BULLE_POINTS = 64; // points du contour
const BULLE_AMPLITUDE = 0.045; // déformation max (part du rayon)
const BULLE_VITESSE = 0.8; // vitesse de l'ondulation

// fond d'un SVG = son plus grand tracé ; son contour est échantillonné puis
// redessiné à chaque image en ondulant doucement autour de son centre
function animerBulles() {
  if (reduireMouvement) return;
  const bulles = [...alignes.querySelectorAll(".aligne svg")]
    .map((svg, k) => {
      let fond = null;
      let aire = 0;
      svg.querySelectorAll("path").forEach((p) => {
        const b = p.getBBox();
        if (b.width * b.height > aire) [fond, aire] = [p, b.width * b.height];
      });
      if (!fond) return null;
      const longueur = fond.getTotalLength();
      const points = Array.from({ length: BULLE_POINTS }, (_, i) => {
        const p = fond.getPointAtLength((longueur * i) / BULLE_POINTS);
        return [p.x, p.y];
      });
      const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
      const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
      const angles = points.map(([x, y]) => Math.atan2(y - cy, x - cx));
      return { fond, points, angles, cx, cy, phase: k * 1.9 };
    })
    .filter(Boolean);
  if (!bulles.length) return;

  const depart = performance.now();
  const image = (maintenant) => {
    // arrêt quand la page est refermée ou remplacée
    if (!bulles[0].fond.isConnected || ["intro", "systeme"].includes(etape())) return;
    const t = ((maintenant - depart) / 1000) * BULLE_VITESSE;
    bulles.forEach(({ fond, points, angles, cx, cy, phase }) => {
      const deformes = points.map(([x, y], i) => {
        const a = angles[i];
        const f =
          1 +
          BULLE_AMPLITUDE *
            (0.55 * Math.sin(2 * a + t + phase) +
              0.3 * Math.sin(3 * a - 1.3 * t + 2 * phase) +
              0.15 * Math.sin(5 * a + 0.7 * t + phase));
        return [cx + (x - cx) * f, cy + (y - cy) * f];
      });
      fond.setAttribute("d", contourLisse(deformes));
    });
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}

// contour fermé et lisse passant par tous les points (courbe de Catmull-Rom)
function contourLisse(p) {
  const n = p.length;
  const f = (v) => v.toFixed(1);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    d +=
      `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ` +
      `${f(p2[0])},${f(p2[1])}`;
  }
  return d + "Z";
}

// ramène le cadre de chaque SVG au dessin lui-même : le chevauchement est alors exact
function rognerSvg(conteneur) {
  conteneur.querySelectorAll(".aligne svg").forEach((svg) => {
    const b = svg.getBBox();
    if (b.width && b.height) {
      svg.setAttribute("viewBox", `${b.x} ${b.y} ${b.width} ${b.height}`);
      svg.parentElement.style.aspectRatio = `${b.width} / ${b.height}`;
    }
  });
}
const COMPOSITION_DELAI = 350; // ms entre l'apparition de deux photos d'une famille

// famille = nom du fichier sans son numéro final ("Hoer3.jpg" → "Hoer")
function grouperParFamille(photos) {
  const familles = new Map();
  photos.forEach((src) => {
    const nom = decodeURIComponent(src.split("/").pop()).replace(/\.[^.]*$/, "");
    const famille = nom.replace(/[\s_-]*\d+$/, "") || nom;
    if (!familles.has(famille)) familles.set(famille, []);
    familles.get(famille).push(src);
  });
  return [...familles].map(([nom, photos]) => ({ nom, photos }));
}

const COMPOSITION_HAUTEUR_MAX = 0.8; // hauteur max d'un visuel (part de la zone)
const COMPOSITION_INTERVALLE = 10000; // ms avant de passer automatiquement à la série suivante
const COMPOSITION_ESPACE = 16; // px minimum entre deux visuels voisins
const COMPOSITION_RESSERREMENT = 0.35; // jusqu'où les rangées se croisent (part de la hauteur des visuels)

// quinconce sur toute la largeur : les centres sont répartis régulièrement entre le bord
// gauche (premier visuel) et le bord droit (dernier) ; 0, 2, 4… au-dessus de l'axe
// horizontal central, 1, 3… en dessous
function calculerPlan(ratios, hMax, lMax, L) {
  const n = ratios.length;
  const tailles = ratios.map((r) => {
    let h = hMax;
    let l = h * r;
    if (l > lMax) [l, h] = [lMax, lMax / r];
    return { l, h };
  });
  const premier = tailles[0].l / 2;
  const dernier = L - tailles[n - 1].l / 2;
  const boites = tailles.map(({ l, h }, j) => {
    const centre = n === 1 ? L / 2 : premier + ((dernier - premier) * j) / (n - 1);
    return { l, h, gauche: centre - l / 2, droite: centre + l / 2, haut: j % 2 === 0 };
  });

  // les deux rangées se rapprochent du centre et peuvent se croiser sur l'axe :
  // le haut descend, le bas monte, tant que deux visuels ne se chevauchent pas
  const hMoyen = tailles.reduce((s, t) => s + t.h, 0) / n;
  let croisement = hMoyen * COMPOSITION_RESSERREMENT;
  for (const a of boites.filter((b) => b.haut)) {
    for (const b of boites.filter((b) => !b.haut)) {
      if (a.gauche < b.droite + COMPOSITION_ESPACE && b.gauche < a.droite + COMPOSITION_ESPACE) {
        croisement = -COMPOSITION_ESPACE / 2;
      }
    }
  }
  return { boites, croisement, hMaxi: Math.max(...tailles.map((t) => t.h)) };
}

function placerFamille(groupe) {
  const items = [...groupe.querySelectorAll(".famille-photo")];
  const n = items.length;
  const { width: L, height: H } = groupe.getBoundingClientRect();
  if (!n || !L || !H) return;
  const ratios = items.map((it) => {
    const img = it.querySelector("img");
    return img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1.4;
  });
  // largeur max : deux visuels d'une même rangée ne doivent pas se toucher
  const parRangee = Math.ceil(n / 2);
  const lMax = n === 1 ? L : (L - (parRangee - 1) * COMPOSITION_ESPACE) / parRangee;

  // on essaie les visuels du plus grand au plus petit : on garde la première taille
  // où tout tient dans la zone sans chevauchement
  let plan;
  for (let part = COMPOSITION_HAUTEUR_MAX; part >= 0.3; part -= 0.02) {
    plan = calculerPlan(ratios, n === 1 ? H : H * part, lMax, L);
    const hauteurTotale = n === 1 ? plan.hMaxi : 2 * plan.hMaxi - 2 * plan.croisement;
    if (hauteurTotale <= H) break;
  }
  const { boites, croisement } = plan;

  const axe = H / 2;
  items.forEach((it, j) => {
    const { l, h, gauche, haut } = boites[j];
    it.style.width = `${l}px`;
    it.style.height = `${h}px`;
    it.style.left = `${gauche}px`;
    if (n === 1) it.style.top = `${axe - h / 2}px`;
    else if (haut) it.style.top = `${axe + croisement - h}px`; // bord inférieur sous l'axe
    else it.style.top = `${axe - croisement}px`; // bord supérieur au-dessus de l'axe
  });
}

addEventListener("resize", () => {
  composition.querySelectorAll(".famille:not(.sortie)").forEach(placerFamille);
});

// défilement automatique des séries (en pause si l'onglet est caché)
let minuteurFamilles = null;
function relancerFamilles() {
  clearInterval(minuteurFamilles);
  if (composition.familles.length < 2) return;
  minuteurFamilles = setInterval(() => {
    if (etape() !== "detail" || document.hidden) return;
    montrerFamille(composition.index + 1);
  }, COMPOSITION_INTERVALLE);
}

function montrerFamille(k, parUtilisateur = false) {
  const total = composition.familles.length;
  if (!total) return;
  k = (k + total) % total; // après la dernière famille, on revient à la première
  if (k === composition.index) return;
  composition.index = k;
  const famille = composition.familles[k];

  // la famille affichée s'en va…
  composition.querySelectorAll(".famille:not(.sortie)").forEach((el) => {
    el.classList.add("sortie");
    setTimeout(() => el.remove(), 900);
  });

  // …et la nouvelle apparaît photo par photo, en quinconce (une en haut, une en bas…)
  const groupe = document.createElement("div");
  groupe.className = "famille";

  famille.photos.forEach((src, j) => {
    const item = document.createElement("div");
    item.className = "famille-photo";
    item.style.setProperty("--k", j);
    item.style.setProperty("--delai", `${j * COMPOSITION_DELAI + 250}ms`);
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    item.appendChild(img);
    groupe.appendChild(item);
  });
  composition.appendChild(groupe);
  if (parUtilisateur) relancerFamilles(); // un choix relance le compte à rebours de 10 s
  // placement une fois les proportions des visuels connues
  Promise.all(
    [...groupe.querySelectorAll("img")].map((img) =>
      img.complete
        ? null
        : new Promise((ok) => {
            img.addEventListener("load", ok, { once: true });
            img.addEventListener("error", ok, { once: true });
          })
    )
  ).then(() => {
    placerFamille(groupe);
    groupe.classList.add("prete");
  });

}

// --- Carrousel des photos ---
const conteneurPhotos = document.getElementById("detail-photos");
// --- Séquence ("photos": "sequence" + "sequence": [...]) : les visuels arrivent l'un
// après l'autre puis restent à leur place. Pour chacun : "image", "entree" ("grand" :
// apparaît en grand au centre puis glisse à sa place ; "bas" : monte du bas de l'écran ;
// "milieu" ou "fondu" : apparaît sur place en fondu, en grandissant un peu),
// et sa place finale dans la scène (16:9, la plus grande possible) : "x" et "largeur" en %
// de la largeur de la scène, "y" en % de sa hauteur (bord haut du visuel) ; "rotation" en degrés ;
// "decalage" : glissement horizontal (en % de la largeur) une fois toute la séquence en place,
// "rotationFinale" : angle (degrés) vers lequel il pivote pendant ce glissement.
const sequenceEl = document.getElementById("sequence");
const sequenceZone = document.getElementById("sequence-zone");
// vitesse globale : toutes les durées ci-dessous sont divisées par ce nombre
const SEQUENCE_VITESSE = 1;
const SEQUENCE_APPARITION = 333 / SEQUENCE_VITESSE; // ms : le visuel apparaît en grand
const SEQUENCE_POSE = 4900 / SEQUENCE_VITESSE; // ms : il reste en grand
const SEQUENCE_POSE_BAS = 1500 / SEQUENCE_VITESSE; // ms : attente après un visuel monté du bas
const SEQUENCE_DEPLACEMENT = 533 / SEQUENCE_VITESSE; // ms : il glisse à sa place
const SEQUENCE_MONTEE = 600 / SEQUENCE_VITESSE; // ms : un visuel qui monte du bas
const SEQUENCE_MILIEU = 733 / SEQUENCE_VITESSE; // ms : un visuel qui apparaît en fondu
const SEQUENCE_ATTENTE = 150 / SEQUENCE_VITESSE; // ms avant de démarrer l'animation suivante
const SEQUENCE_REBOND = 30; // px : un visuel monté du bas dépasse sa place de tant, puis redescend
const SEQUENCE_GRAND = 0.6; // largeur « en grand » : 60 % de la scène
const SEQUENCE_FIN_DECALAGE = 1500 / SEQUENCE_VITESSE; // ms après la fin de la séquence avant les "decalage"
const SEQUENCE_DECALAGE = 1050 / SEQUENCE_VITESSE; // ms : durée d'un "decalage"
const sequence = { elements: [], groupes: [], minuteurs: [] };

function construireSequence(liste, i, groupes = {}) {
  arreterSequence();
  sequence.elements = liste.map((el) => {
    const img = document.createElement("img");
    img.alt = "";
    img.src = `pages/${i}/${el.image}`;
    img.entree = el.entree || "grand";
    img.levite = !!el.levite;
    img.decalage = el.decalage || 0;
    img.attente = (el.attente || 0) * 1000; // "attente" : secondes avant son apparition
    img.rotationFinale = el.rotationFinale ?? null;
    Object.assign(img.style, { left: `${el.x}%`, top: `${el.y}%`, width: `${el.largeur}%` });
    if (el.rotation) img.style.rotate = `${el.rotation}deg`; // inclinaison finale
    if (el.plan !== undefined) img.style.zIndex = el.plan; // ordre de superposition
    img.groupe = el.groupe || null;
    return img;
  });
  // "groupe" : les visuels d'un même groupe sont dans un conteneur commun (toute la scène),
  // qui peut glisser et pivoter d'un bloc ("groupes" dans grid.js)
  const conteneurs = {};
  sequence.groupes = [];
  const enfants = [];
  sequence.elements.forEach((img) => {
    if (!img.groupe) return enfants.push(img);
    let g = conteneurs[img.groupe];
    if (!g) {
      g = conteneurs[img.groupe] = document.createElement("div");
      g.className = "sequence-groupe";
      const reglages = groupes[img.groupe] || {};
      g.decalage = reglages.decalage || 0;
      g.rotationFinale = reglages.rotationFinale ?? null;
      if (reglages.plan !== undefined) g.style.zIndex = reglages.plan;
      sequence.groupes.push(g);
      enfants.push(g);
    }
    g.appendChild(img);
  });
  sequenceEl.replaceChildren(...enfants);
}

function arreterSequence() {
  sequence.minuteurs.forEach(clearTimeout);
  sequence.minuteurs = [];
  sequence.groupes.forEach((g) => g.getAnimations().forEach((a) => a.cancel()));
  sequence.elements.forEach((img) => {
    img.getAnimations().forEach((a) => a.cancel());
    img.classList.remove("arrive", "levite");
  });
}

function animerVisuel(img) {
  img.classList.add("arrive");
  const scene = sequenceEl.getBoundingClientRect();
  const r = img.getBoundingClientRect();
  if (img.entree === "bas") {
    // part juste sous le bas de l'écran
    const dy = innerHeight - r.top;
    // monte un peu plus haut que sa place, puis redescend : petit rebond
    img.animate(
      [
        { transform: `translateY(${dy}px)`, easing: "cubic-bezier(.2,.7,.35,1)" },
        { transform: `translateY(${-SEQUENCE_REBOND}px)`, offset: 0.65, easing: "ease-in-out" },
        { transform: "none" },
      ],
      { duration: SEQUENCE_MONTEE * 1.4 }
    );
    return SEQUENCE_MONTEE * 1.4;
  }
  if (img.entree === "milieu" || img.entree === "fondu") {
    // apparaît sur place, en fondu, en grandissant un peu (sans glisser sur le côté)
    img.animate(
      [
        { transform: "scale(0.92)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: SEQUENCE_MILIEU, easing: "cubic-bezier(.4,0,.2,1)" }
    );
    return SEQUENCE_MILIEU;
  }
  // « grand » : centré dans la scène, à SEQUENCE_GRAND de sa largeur
  const s = (scene.width * SEQUENCE_GRAND) / r.width;
  const dx = scene.left + scene.width / 2 - (r.left + r.width / 2);
  const dy = scene.top + scene.height / 2 - (r.top + r.height / 2);
  const grand = `translate(${dx}px, ${dy}px) scale(${s})`;
  const total = SEQUENCE_APPARITION + SEQUENCE_POSE + SEQUENCE_DEPLACEMENT;
  img.animate(
    [
      { transform: `${grand} scale(0.9)`, opacity: 0, zIndex: 10 },
      { transform: grand, opacity: 1, offset: SEQUENCE_APPARITION / total, easing: "ease-in-out", zIndex: 10 },
      { transform: grand, opacity: 1, offset: (SEQUENCE_APPARITION + SEQUENCE_POSE) / total, easing: "cubic-bezier(.6,0,.25,1)", zIndex: 10 },
      { transform: "none", opacity: 1, zIndex: 10 },
    ],
    { duration: total, easing: "ease-out" }
  );
  return total;
}

function lancerSequence() {
  arreterSequence();
  if (reduireMouvement) {
    sequence.elements.forEach((img) => img.classList.add("arrive"));
    return;
  }
  let t = 300;
  sequence.elements.forEach((img) => {
    t += img.attente;
    sequence.minuteurs.push(
      setTimeout(() => {
        const duree = animerVisuel(img);
        // "levite" : une fois à sa place, il flotte doucement
        if (img.levite) sequence.minuteurs.push(setTimeout(() => img.classList.add("levite"), duree));
      }, t)
    );
    // un visuel « grand » : le suivant démarre dès qu'il part vers sa place ;
    // « bas » : une fois arrivé, on le laisse regarder un moment (SEQUENCE_POSE_BAS) ;
    // les autres : le suivant démarre quand il est arrivé
    const durees = { bas: SEQUENCE_MONTEE * 1.4 + SEQUENCE_POSE_BAS, milieu: SEQUENCE_MILIEU, fondu: SEQUENCE_MILIEU };
    t += (durees[img.entree] ?? SEQUENCE_APPARITION + SEQUENCE_POSE) + SEQUENCE_ATTENTE;
  });
  // "decalage" : quand tout est en place (+ SEQUENCE_FIN_DECALAGE), certains visuels
  // glissent encore un peu (x en % de la largeur de la scène)
  sequence.minuteurs.push(
    setTimeout(() => {
      sequence.elements.forEach((img) => {
        if (!img.decalage && img.rotationFinale === null) return;
        const depart = parseFloat(img.style.left);
        const debut = { left: `${depart}%` };
        const fin = { left: `${depart + img.decalage}%` };
        // "rotationFinale" : il pivote en même temps jusqu'à cet angle
        if (img.rotationFinale !== null) {
          debut.rotate = img.style.rotate || "0deg";
          fin.rotate = `${img.rotationFinale}deg`;
        }
        img.animate([debut, fin], {
          duration: SEQUENCE_DECALAGE,
          easing: "cubic-bezier(.4,0,.2,1)",
          fill: "forwards",
        });
      });
      // groupes : en même temps, tout le bloc glisse et pivote autour de son centre
      sequence.groupes.forEach((g) => {
        if (!g.decalage && g.rotationFinale === null) return;
        const scene = sequenceEl.getBoundingClientRect();
        const boites = [...g.children].map((img) => img.getBoundingClientRect());
        const cx = (Math.min(...boites.map((b) => b.left)) + Math.max(...boites.map((b) => b.right))) / 2;
        const cy = (Math.min(...boites.map((b) => b.top)) + Math.max(...boites.map((b) => b.bottom))) / 2;
        g.style.transformOrigin = `${cx - scene.left}px ${cy - scene.top}px`;
        g.animate(
          [
            { transform: "none" },
            { transform: `translateX(${g.decalage}%) rotate(${g.rotationFinale ?? 0}deg)` },
          ],
          { duration: SEQUENCE_DECALAGE, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
        );
      });
    }, t - SEQUENCE_ATTENTE + SEQUENCE_FIN_DECALAGE)
  );
}

// --- Mini-app ("app": "app.html") : un bloc HTML autonome (ex. une animation dans un
// iframe + son script), inséré dans #app ; il est recréé à chaque ouverture de la page
// (l'app repart du début) et retiré quand on la quitte
const appEl = document.getElementById("app");

function construireApp(chemin) {
  appEl.replaceChildren();
  const html = chemin && (window.APPS || {})[chemin];
  if (!html) return;
  appEl.innerHTML = html;
  // les <script> insérés par innerHTML ne s'exécutent pas : on les recrée
  appEl.querySelectorAll("script").forEach((ancien) => {
    const script = document.createElement("script");
    script.textContent = ancien.textContent;
    ancien.replaceWith(script);
  });
}

// --- Effeuillage ("photos": "effeuillage") : les visuels empilés, chacun un peu de
// travers ; espace / → : celui du dessus s'envole et révèle le suivant ; ← : il revient ;
// après le dernier, toute la pile se reforme
const effeuillageEl = document.getElementById("effeuillage");
const effeuillage = { feuilles: [], index: 0 };

function construireEffeuillage(photos) {
  effeuillage.index = 0;
  effeuillage.feuilles = photos.map((src, k) => {
    const feuille = document.createElement("div");
    feuille.className = "feuille";
    // la première bien droite, les autres légèrement de travers
    feuille.angle = k === 0 ? 0 : (Math.random() * 2 - 1) * 3.5;
    feuille.sens = Math.random() < 0.5 ? -1 : 1; // part à gauche ou à droite
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    img.addEventListener(
      "load",
      () => feuille.style.setProperty("--ratio", `${img.naturalWidth} / ${img.naturalHeight}`),
      { once: true }
    );
    feuille.appendChild(img);
    return feuille;
  });
  effeuillageEl.replaceChildren(...effeuillage.feuilles);
  placerFeuilles();
}

function placerFeuilles() {
  const { feuilles, index } = effeuillage;
  const n = feuilles.length;
  if (!n) return;
  feuilles.forEach((f, k) => {
    const enlevee = k < index;
    f.style.zIndex = n - k;
    f.classList.toggle("enlevee", enlevee);
    // seules les 3 du dessus se voient (sinon les ombres et les bords s'accumulent)
    f.classList.toggle("enfouie", k - index >= 3);
    f.style.transform = enlevee
      ? `translate(-50%, -50%) translateX(${f.sens * 115}vw) translateY(-8vh) rotate(${f.sens * 28}deg)`
      : `translate(-50%, -50%) rotate(${f.angle}deg)`;
  });
  carrouselCompteur.textContent = `${index + 1} / ${n}`;
}

function enleverFeuille() {
  const n = effeuillage.feuilles.length;
  if (!n) return;
  // après le dernier visuel : tout revient sur la pile
  effeuillage.index = effeuillage.index < n - 1 ? effeuillage.index + 1 : 0;
  placerFeuilles();
}

function remettreFeuille() {
  if (effeuillage.index === 0) return;
  effeuillage.index--;
  placerFeuilles();
}

effeuillageEl.addEventListener("click", enleverFeuille);

// --- Diaporama ("photos": "diaporama") : une image à la fois, en fondu ;
// espace / → : la suivante (après la dernière, retour à la première), ← : la précédente
const diaporamaEl = document.getElementById("diaporama");
// --- Jeu ("photos": "jeu") : #jeu couvre la page ; avec "fond" + "ecran", #jeu-ecran est
// calé sur une zone de l'image de fond (ex. l'écran vert de la borne d'arcade) et suit
// l'image quand la fenêtre change de taille. Le jeu s'intègre dans #jeu-ecran.
const jeuEl = document.getElementById("jeu");
const jeuCadre = jeuEl.querySelector(".jeu-cadre");
const jeuEcran = document.getElementById("jeu-ecran");

// "video" : une vidéo de pages/N/ qui joue en boucle dans #jeu-ecran (sans le son), depuis
// le début à chaque ouverture de la page ; elle se met en pause quand l'onglet est caché
let videoJeu = null;

function construireJeu(c, fond, i) {
  videoJeu = null;
  jeuEcran.replaceChildren();
  if (c.video) {
    videoJeu = document.createElement("video");
    videoJeu.src = `pages/${i}/${c.video}`;
    videoJeu.muted = true;
    videoJeu.loop = true; // reprend au début jusqu'au « TIME OUT »
    videoJeu.playsInline = true;
    videoJeu.preload = "auto";
    jeuEcran.appendChild(videoJeu);
  }
  const e = c.ecran || { x: 0, y: 0, largeur: 100, hauteur: 100 };
  // 1 px de plus de chaque côté : couvre bien les bords de la zone (liseré vert)
  jeuEcran.style.left = `calc(${e.x}% - 1px)`;
  jeuEcran.style.top = `calc(${e.y}% - 1px)`;
  jeuEcran.style.width = `calc(${e.largeur}% + 2px)`;
  jeuEcran.style.height = `calc(${e.hauteur}% + 2px)`;
  // le cadre prend les proportions de l'image de fond, pour la couvrir exactement
  jeuCadre.style.removeProperty("--ratio");
  if (!fond) return;
  const image = new Image();
  image.onload = () => jeuCadre.style.setProperty("--ratio", image.naturalWidth / image.naturalHeight);
  image.src = fond;
}
const diaporama = { images: [], index: 0 };

function construireDiaporama(photos) {
  diaporama.images = photos.map((src) => {
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    return img;
  });
  diaporamaEl.replaceChildren(...diaporama.images);
  if (photos.length) montrerDiapo(0);
}

function montrerDiapo(k) {
  const n = diaporama.images.length;
  if (!n) return;
  diaporama.index = (k + n) % n;
  diaporama.images.forEach((img, j) => img.classList.toggle("visible", j === diaporama.index));
  carrouselCompteur.textContent = `${diaporama.index + 1} / ${n}`;
}

diaporamaEl.addEventListener("click", () => montrerDiapo(diaporama.index + 1));

const carrouselMotif = document.getElementById("carrousel-motif");
const carrouselScene = document.getElementById("carrousel-scene");
const carrouselCompteur = document.getElementById("carrousel-compteur");
const carrousel = { photos: [], index: -1 };

const CARROUSEL_INTERVALLE = 3000; // ms : passage automatique à la photo suivante
let intervalleCarrousel = CARROUSEL_INTERVALLE; // "intervalle" (secondes) dans grid.js
const CARROUSEL_PAS_MAX = 40; // degrés max entre deux photos sur le cercle

// une photo par élément, disposées sur un cercle vu de face (calcul dans placerPhotos)
function construireCarrousel(photos) {
  carrouselScene.querySelectorAll(".carrousel-photo").forEach((el) => el.remove());
  photos.forEach((src, k) => {
    const el = document.createElement("div");
    el.className = "carrousel-photo";
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    el.appendChild(img);
    // clic : sur une photo de côté → elle vient devant ; sur celle de devant → la suivante
    el.addEventListener("click", () =>
      montrerPhoto(k === carrousel.index ? k + 1 : k, true)
    );
    carrouselScene.appendChild(el);
  });
}

// place chaque photo sur le cercle selon son écart avec la photo de devant
function placerPhotos() {
  const els = carrouselScene.querySelectorAll(".carrousel-photo");
  const n = els.length;
  if (!n) return;
  const { width: L, height: H } = carrouselScene.getBoundingClientRect();
  const largeur = Math.min(L * 0.55, H * 1.5); // taille de la photo de devant
  const pas = Math.min(360 / n, CARROUSEL_PAS_MAX) * (Math.PI / 180);
  // rayon : deux photos voisines se chevauchent un peu
  const rayon = (largeur * 0.85) / (2 * Math.sin(pas / 2));
  carrouselScene.style.setProperty("--largeur", `${largeur}px`);

  els.forEach((el, k) => {
    let d = (k - carrousel.index) % n; // écart le plus court, à gauche ou à droite
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    const angle = d * pas;
    const x = rayon * Math.sin(angle);
    const z = rayon * (Math.cos(angle) - 1);
    const derriere = Math.abs(angle) > Math.PI * 0.6; // côté caché du cercle
    el.style.transform = `translateX(${x}px) translateZ(${z}px) rotateY(${angle}rad)`;
    el.style.opacity = derriere ? 0 : [1, 1, 0.6][Math.abs(d)] ?? 0.3; // voisines opaques, plus loin en fondu
    el.style.zIndex = 100 - Math.abs(d);
    el.style.pointerEvents = derriere ? "none" : "";
    el.classList.toggle("devant", d === 0);
  });
}

function montrerPhoto(k, parUtilisateur = false) {
  const n = carrousel.photos.length;
  if (!n) return;
  k = (k + n) % n; // boucle : après la dernière, la première
  carrousel.index = k;
  placerPhotos();

  carrouselCompteur.textContent = `${k + 1} / ${n}`;
  // un choix de l'utilisateur relance le compte à rebours
  if (parUtilisateur) relancerDefilement();
}

// défilement automatique : toutes les 3 s (en pause si l'onglet est caché)
let minuteurCarrousel = null;
function relancerDefilement() {
  clearInterval(minuteurCarrousel);
  if (carrousel.photos.length < 2) return;
  carrouselBas.style.setProperty("--intervalle", `${intervalleCarrousel}ms`);
  carrouselBas.classList.remove("compte");
  void carrouselBas.offsetWidth; // relance la barre de progression
  carrouselBas.classList.add("compte");
  minuteurCarrousel = setInterval(() => {
    if (etape() !== "detail" || document.hidden) return;
    montrerPhoto(carrousel.index + 1);
    relancerDefilement();
  }, intervalleCarrousel);
}
function arreterDefilement() {
  clearInterval(minuteurCarrousel);
}

const carrouselBas = document.getElementById("carrousel-bas");
addEventListener("resize", placerPhotos);

// Place la copie de la forme exactement sur la case et renvoie l'échelle finale.
function placerCopie(cellule) {
  const rect = cellule.getBoundingClientRect();
  const original = cellule.querySelector("img");
  formeZoomImg.src = original.src; // la forme seule : le texte a déjà disparu
  formeZoomImg.style.cssText = original.style.cssText; // même rotation / échelle
  Object.assign(formeZoom.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  formeZoom.hidden = false;

  // forme creuse : la pastille prend la taille du trou (+1 % pour éviter un liseré)
  const c = config.cases[cellule.dataset.index];
  const trou = c.creux ?? creux[c.forme];
  bouchon.hidden = !trou;
  bouchon.style.cssText = original.style.cssText;
  if (trou) bouchon.style.setProperty("--creux", `${(trou + 0.01) * 100}%`);

  return echelleFinale(rect);
}

function ouvrirDetail(cellule, c, i) {
  if (etape() !== "systeme") return;
  changerEtape("transition");
  celluleOuverte = cellule;

  // la forme s'arrête net : plus d'animation en cours
  cellule.getAnimations().forEach((a) => a.cancel());
  remplirDetail(c, i);

  // 1. le texte s'efface progressivement, 2. puis la forme s'agrandit
  const texte = cellule.querySelector(".calque-texte");
  if (texte && !reduireMouvement) {
    texte
      .animate([{ opacity: getComputedStyle(texte).opacity }, { opacity: 0 }], {
        duration: DUREE_FONDU_TEXTE,
        easing: "ease-out",
        fill: "forwards",
      })
      .finished.then(() => agrandir(cellule));
  } else {
    agrandir(cellule);
  }
}

function agrandir(cellule) {
  const echelle = placerCopie(cellule);
  cellule.style.visibility = "hidden"; // la copie prend sa place
  const duree = reduireMouvement ? 0 : DUREE_OUVERTURE;

  formeZoom.animate(
    [{ transform: "scale(1)" }, { transform: `scale(${echelle})` }],
    { duration: duree, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" }
  );

  // le trou se remplit vite au début : l'anneau devient un disque plein
  bouchon.getAnimations().forEach((a) => a.cancel());
  bouchon.animate(
    [{ scale: 0 }, { scale: 1, offset: PART_BOUCHON }, { scale: 1 }],
    { duration: duree, easing: "ease-out", fill: "forwards" }
  );

  // l'aplat de couleur se fond par-dessus à la fin, quand la forme couvre l'écran
  voile.style.visibility = "visible";
  const fondu = voile.animate(
    [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }],
    { duration: duree, fill: "forwards" }
  );

  fondu.onfinish = () => {
    systeme.setAttribute("aria-hidden", "true");
    detail.removeAttribute("aria-hidden");
    detail.classList.add("actif");
    changerEtape("detail");
    boutonRetour.focus({ preventScroll: true });
    lancerMinuteurPage();
    if (avecEclairs) lancerEclairs();
    // mini-app : elle reçoit espace / flèches ; le bouton Retour ne doit pas garder le focus
    // (espace le « cliquerait »)
    if (!appEl.hidden) document.activeElement?.blur();
    if (videoJeu && !jeuEl.hidden) {
      videoJeu.currentTime = 0;
      videoJeu.play().catch(() => {});
    }
    if (carrousel.photos.length && !conteneurPhotos.hidden) {
      placerPhotos(); // la page est maintenant à sa taille réelle
      relancerDefilement();
    }
    if (mur.photos.length && !murTuiles.hidden) construireMur();
    if (pile.cartes.length && !pileEl.hidden) relancerPile();
    placerEtagere(); // la page est maintenant à sa taille réelle
    if (!etagereEl.hidden) relancerEtagere();
    if (!sequenceZone.hidden) lancerSequence();
    if (composition.familles?.length && !composition.hidden) {
      montrerFamille(0);
      relancerFamilles();
    }
  };
}

// --- Quiz ("photos": "quiz") : QCM, une question à la fois, score à la fin ---
const quizEl = document.getElementById("quiz");
const LETTRES = ["A", "B", "C", "D"];
const quiz = { questions: [], index: 0, score: 0, repondu: false };

function construireQuiz(questions) {
  quiz.questions = questions;
  quiz.index = 0;
  quiz.score = 0;
  quizEl.replaceChildren();
  if (questions.length) montrerQuestion();
}

function montrerQuestion() {
  const q = quiz.questions[quiz.index];
  const total = quiz.questions.length;
  quiz.repondu = false;
  const carte = document.createElement("div");
  carte.className = "quiz-carte";
  carte.innerHTML = `
    <p class="quiz-numero">Question ${quiz.index + 1}/${total}</p>
    <h2 class="quiz-question"></h2>
    <p class="quiz-precision" hidden></p>
    <ol class="quiz-reponses"></ol>
    <button class="quiz-suivant" type="button" hidden>
      ${quiz.index + 1 < total ? "Question suivante" : "Voir le score"} <span aria-hidden="true">→</span>
    </button>`;
  carte.querySelector(".quiz-question").textContent = q.question;
  if (q.precision) {
    const precision = carte.querySelector(".quiz-precision");
    precision.textContent = q.precision;
    precision.hidden = false;
  }
  const liste = carte.querySelector(".quiz-reponses");
  q.reponses.forEach((reponse, k) => {
    // une réponse : texte simple, ou { texte, detail }
    const { texte, detail, icone } = typeof reponse === "string" ? { texte: reponse } : reponse;
    const li = document.createElement("li");
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = q.code ? "quiz-reponse quiz-code" : "quiz-reponse";
    bouton.dataset.lettre = LETTRES[k];
    bouton.style.setProperty("--delai", `${k * 90 + 150}ms`);
    bouton.innerHTML = `<span class="quiz-lettre">${LETTRES[k]}</span><span class="quiz-contenu"><span class="quiz-texte"></span></span>`;
    bouton.querySelector(".quiz-texte").textContent = texte;
    if (icone) {
      const ic = document.createElement("span");
      ic.className = "quiz-icone";
      ic.setAttribute("aria-hidden", "true");
      ic.textContent = icone;
      bouton.querySelector(".quiz-lettre").after(ic);
    }
    if (detail) {
      bouton.classList.add("avec-detail");
      const d = document.createElement("span");
      d.className = "quiz-detail";
      d.textContent = detail;
      bouton.querySelector(".quiz-contenu").append(d);
    }
    bouton.addEventListener("click", () => repondre(k));
    li.append(bouton);
    liste.append(li);
  });
  carte.querySelector(".quiz-suivant").addEventListener("click", questionSuivante);
  quizEl.replaceChildren(carte);
}

function repondre(k) {
  if (quiz.repondu) return;
  quiz.repondu = true;
  const q = quiz.questions[quiz.index];
  const bonne = LETTRES.indexOf(String(q.bonne).toUpperCase());
  const boutons = quizEl.querySelectorAll(".quiz-reponse");
  boutons.forEach((b, n) => {
    b.disabled = true;
    if (n === bonne) b.classList.add("bonne");
    else if (n === k) b.classList.add("fausse");
    else b.classList.add("eteinte");
  });
  if (k === bonne) quiz.score++;
  const suivant = quizEl.querySelector(".quiz-suivant");
  suivant.hidden = false;
  suivant.focus({ preventScroll: true });
}

function questionSuivante() {
  if (!quiz.repondu) return;
  quiz.index++;
  if (quiz.index < quiz.questions.length) montrerQuestion();
  else montrerScore();
}

function montrerScore() {
  const total = quiz.questions.length;
  const ratio = quiz.score / total;
  const message =
    ratio === 1 ? "Sans faute, bravo !" : ratio >= 0.5 ? "Pas mal du tout !" : ratio > 0 ? "On peut mieux faire…" : "Aïe. On en reparle à la machine à café.";
  const carte = document.createElement("div");
  carte.className = "quiz-carte quiz-fin";
  carte.innerHTML = `
    <p class="quiz-numero">Score</p>
    <p class="quiz-score">${quiz.score}<span>/${total}</span></p>
    <p class="quiz-message"></p>
    <button class="quiz-suivant" type="button">Recommencer <span aria-hidden="true">↻</span></button>`;
  carte.querySelector(".quiz-message").textContent = message;
  carte.querySelector(".quiz-suivant").addEventListener("click", () => {
    construireQuiz(quiz.questions);
    quizEl.querySelector(".quiz-reponse")?.focus({ preventScroll: true });
  });
  quizEl.replaceChildren(carte);
}

// --- Chrono de page : compte à rebours en haut à droite ; il clignote sous 20 s, puis
// « TIME OUT » et une image de assets/timeout/ apparaît
const DUREE_PAGE = 90000; // ms sur une page avant « TIME OUT » (sauf "chrono" dans grid.js)
let dureePage = DUREE_PAGE;
const CHRONO_ALERTE = 20000; // ms restantes à partir desquelles le chrono clignote
const popupTemps = document.getElementById("popup-temps");
const imagePopup = popupTemps.querySelector("img");
const chrono = document.getElementById("chrono");
let finChrono = 0; // instant (performance.now) où le chrono atteint zéro
let resteEnPause = null; // temps restant figé pendant que l'onglet est caché
let minuteurChrono = null;

function afficherChrono(reste) {
  const s = Math.ceil(reste / 1000);
  chrono.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function tickChrono() {
  const reste = finChrono - performance.now();
  if (reste > 0) {
    chrono.classList.toggle("alerte", reste <= CHRONO_ALERTE);
    return afficherChrono(reste);
  }
  clearInterval(minuteurChrono);
  minuteurChrono = null;
  chrono.textContent = "TIME OUT";
  chrono.classList.remove("alerte");
  chrono.classList.add("fini");
  choisirImageTimeout();
  popupTemps.hidden = false;
}

// image de fin tirée au hasard dans assets/timeout/, jamais la même que la fois précédente
let derniereImageTimeout = null;
function choisirImageTimeout() {
  const liste = window.TIMEOUT || [];
  if (!liste.length) return;
  const choix = liste.length > 1 ? liste.filter((s) => s !== derniereImageTimeout) : liste;
  derniereImageTimeout = choix[Math.floor(Math.random() * choix.length)];
  imagePopup.src = derniereImageTimeout;
}

function lancerMinuteurPage() {
  arreterMinuteurPage();
  finChrono = performance.now() + dureePage;
  afficherChrono(dureePage);
  chrono.classList.add("visible");
  minuteurChrono = setInterval(tickChrono, 200);
}

function arreterMinuteurPage() {
  clearInterval(minuteurChrono);
  minuteurChrono = null;
  resteEnPause = null;
  chrono.classList.remove("visible", "alerte", "fini");
  popupTemps.hidden = true;
}

// onglet caché : le chrono s'arrête aussi
document.addEventListener("visibilitychange", () => {
  if (!minuteurChrono) return;
  if (document.hidden) resteEnPause = finChrono - performance.now();
  else if (resteEnPause !== null) {
    finChrono = performance.now() + resteEnPause;
    resteEnPause = null;
  }
});

let avecEclairs = false;

// --- Son de page ("son": "fichier.mp3") : démarre à l'ouverture (le clic sur la case
// autorise la lecture), en boucle ; s'éteint en fondu quand on quitte la page
const SON_FONDU = 600; // ms : fondu de sortie
const SON_DELAI = 1500; // ms entre l'ouverture de la page et le début de la musique
const SON_BAISSE_APRES = 5000; // ms de musique à 100 % avant de baisser le volume
const SON_VOLUME_BAS = 0.3; // volume ensuite (30 %)
const SON_BAISSE_DUREE = 1000; // ms : durée de la baisse
let sonPage = null;
let minuteurSon = null;

function lancerSon(chemin) {
  couperSon(0);
  if (!chemin) return;
  const son = (sonPage = new Audio(chemin));
  son.loop = true;
  // la lecture n'est permise que pendant le clic : on la « débloque » tout de suite
  // (lecture muette aussitôt arrêtée), puis on la lance pour de bon après SON_DELAI
  let lance = false;
  son.muted = true;
  son
    .play()
    .then(() => {
      if (lance) return; // le vrai départ a déjà eu lieu (fichier long à charger)
      son.pause();
      son.currentTime = 0;
    })
    .catch(() => {});
  minuteurSon = setTimeout(() => {
    lance = true;
    son.muted = false;
    son.currentTime = 0;
    if (sonPage === son && !document.hidden) son.play().catch(() => {});
    // au bout de SON_BAISSE_APRES, le volume descend doucement à SON_VOLUME_BAS
    minuteurSon = setTimeout(() => {
      if (sonPage === son) changerVolume(son, SON_VOLUME_BAS, SON_BAISSE_DUREE);
    }, SON_BAISSE_APRES);
  }, SON_DELAI);
}

// fait passer le volume à « cible » en « duree » ms (minuteur : marche onglet caché)
function changerVolume(son, cible, duree, fin) {
  clearInterval(son.fondu);
  const debut = performance.now();
  const depart = son.volume;
  son.fondu = setInterval(() => {
    const t = Math.min(1, (performance.now() - debut) / duree);
    son.volume = depart + (cible - depart) * t;
    if (t === 1) {
      clearInterval(son.fondu);
      fin?.();
    }
  }, 30);
}

function couperSon(duree = SON_FONDU) {
  clearTimeout(minuteurSon);
  const son = sonPage;
  sonPage = null;
  if (!son) return;
  if (!duree) return son.pause();
  changerVolume(son, 0, duree, () => son.pause());
}

// onglet caché : le son se met en pause, et reprend au retour
document.addEventListener("visibilitychange", () => {
  if (!sonPage || etape() !== "detail") return;
  if (document.hidden) sonPage.pause();
  else sonPage.play().catch(() => {});
});

function fermerDetail() {
  if (etape() !== "detail") return;
  changerEtape("transition");
  arreterMinuteurPage();
  arreterEclairs();
  couperSon();
  sequence.minuteurs.forEach(clearTimeout);
  videoJeu?.pause();
  // la mini-app s'arrête : elle sera recréée à la prochaine ouverture
  if (!appEl.hidden) setTimeout(() => appEl.replaceChildren(), 500);
  const cellule = celluleOuverte;
  arreterDefilement();
  clearInterval(minuteurFamilles);
  clearInterval(mur.minuteur);

  // 1. le contenu du détail s'efface (l'aplat, de la même couleur, reste dessous)
  detail.classList.remove("actif");
  detail.setAttribute("aria-hidden", "true");

  // 2. la forme rétrécit jusqu'à reprendre sa place dans la grille
  setTimeout(() => {
    const echelle = placerCopie(cellule); // recalcul si la fenêtre a changé
    const duree = reduireMouvement ? 0 : DUREE_FERMETURE;

    formeZoom.getAnimations().forEach((a) => a.cancel());
    const retrecir = formeZoom.animate(
      [{ transform: `scale(${echelle})` }, { transform: "scale(1)" }],
      { duration: duree, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }
    );
    // le trou se rouvre à la fin, quand la forme a presque repris sa place
    bouchon.getAnimations().forEach((a) => a.cancel());
    bouchon.animate(
      [{ scale: 1 }, { scale: 1, offset: 1 - PART_BOUCHON }, { scale: 0 }],
      { duration: duree, easing: "ease-in", fill: "forwards" }
    );
    voile.getAnimations().forEach((a) => a.cancel());
    voile.animate(
      [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }],
      { duration: duree, fill: "forwards" }
    );

    retrecir.onfinish = () => {
      cellule.style.visibility = "";
      // le texte réapparaît en fondu
      const texte = cellule.querySelector(".calque-texte");
      if (texte) {
        texte.getAnimations().forEach((a) => {
          if (a.effect.getKeyframes().some((k) => "opacity" in k)) a.cancel();
        });
        if (!reduireMouvement) {
          texte.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-in" });
        }
      }
      cellule.classList.add("visitee"); // la forme devient jaune
      // petit rebond pour marquer le changement de couleur
      if (!reduireMouvement) {
        cellule.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }],
          { duration: 400, easing: "ease-out" }
        );
      }
      memoriserVisitee(cellule.dataset.index);
      formeZoom.hidden = true;
      formeZoom.getAnimations().forEach((a) => a.cancel());
      bouchon.getAnimations().forEach((a) => a.cancel());
      voile.getAnimations().forEach((a) => a.cancel());
      voile.style.visibility = "hidden";
      systeme.removeAttribute("aria-hidden");
      changerEtape("systeme");
    };
  }, reduireMouvement ? 0 : 350);
}

// ---------- Clin d'œil du smiley (le "0" de 2026) ----------

const smiley = document.querySelector(".titre-smiley");
const oeil = document.querySelector(".smiley-oeil");
const CLIN_PREMIER = 1500; // ms après l'ouverture de la page : premier clin d'œil
const CLIN_DELAI_MIN = 2500; // ms entre deux clins d'œil
const CLIN_DELAI_MAX = 7000;

function clinDOeil() {
  // l'œil se ferme vite, reste fermé un instant, se rouvre
  oeil.animate(
    [
      { transform: "scale(1, 1)" },
      // fermé : l'œil, très étroit, s'élargit en petit trait horizontal
      { transform: "scale(2.6, 0.07)", offset: 0.25 },
      { transform: "scale(2.6, 0.07)", offset: 0.6 },
      { transform: "scale(1, 1)" },
    ],
    { duration: 380, easing: "ease-in-out" }
  );
  // la tête penche légèrement pendant le clin d'œil
  smiley.animate(
    [
      { transform: "rotate(0deg)" },
      { transform: "rotate(-8deg)", offset: 0.3 },
      { transform: "rotate(-8deg)", offset: 0.6 },
      { transform: "rotate(0deg)" },
    ],
    { duration: 520, easing: "ease-in-out" }
  );
}

function planifierClin(delai) {
  setTimeout(() => {
    if (etape() === "intro" && !document.hidden) clinDOeil();
    planifierClin(CLIN_DELAI_MIN + Math.random() * (CLIN_DELAI_MAX - CLIN_DELAI_MIN));
  }, delai);
}

if (smiley && oeil && !reduireMouvement) planifierClin(CLIN_PREMIER);

// ---------- Clavier & souris ----------

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && etape() === "intro") {
    e.preventDefault();
    entrerDansLeSysteme();
  }
  if (e.key === "Escape") {
    fermerDetail();
  }
  if (etape() === "detail" && quiz.questions.length && !quizEl.hidden) {
    const touche = e.key.toUpperCase();
    const k = LETTRES.includes(touche) ? LETTRES.indexOf(touche) : "1234".indexOf(e.key);
    if (!quiz.repondu && k >= 0 && k < (quiz.questions[quiz.index]?.reponses.length || 0)) repondre(k);
  }
  if (etape() === "detail" && effeuillage.feuilles.length && !effeuillageEl.hidden) {
    if (e.code === "Space" || e.key === "ArrowRight") {
      e.preventDefault();
      document.activeElement?.blur(); // espace ne doit pas « cliquer » le bouton Retour
      enleverFeuille();
    }
    if (e.key === "ArrowLeft") remettreFeuille();
  }
  if (etape() === "detail" && diaporama.images.length && !diaporamaEl.hidden) {
    if (e.code === "Space" || e.key === "ArrowRight") {
      e.preventDefault();
      document.activeElement?.blur(); // espace ne doit pas « cliquer » le bouton Retour
      montrerDiapo(diaporama.index + 1);
    }
    if (e.key === "ArrowLeft") montrerDiapo(diaporama.index - 1);
  }
  if (etape() === "detail" && pile.cartes.length && !pileEl.hidden) {
    if (e.code === "Space" || e.key === "ArrowRight") {
      e.preventDefault();
      document.activeElement?.blur();
      cartesSuivante();
      relancerPile();
    }
  }
  if (etape() === "detail" && composition.familles.length && !composition.hidden) {
    if (e.code === "Space" || e.key === "ArrowRight") {
      e.preventDefault();
      document.activeElement?.blur(); // espace ne doit pas « cliquer » le bouton Retour
      montrerFamille(composition.index + 1, true);
    }
    if (e.key === "ArrowLeft") montrerFamille(composition.index - 1, true);
  }
  if (etape() === "detail" && carrousel.photos.length && !conteneurPhotos.hidden) {
    if (e.key === "ArrowRight") montrerPhoto(carrousel.index + 1, true);
    if (e.key === "ArrowLeft") montrerPhoto(carrousel.index - 1, true);
  }
});
intro.addEventListener("click", entrerDansLeSysteme);
boutonRetour.addEventListener("click", fermerDetail);

chargerGrille();
composition.addEventListener("click", () => montrerFamille(composition.index + 1, true));

// la vidéo du jeu se met en pause avec l'onglet, comme le chrono
document.addEventListener("visibilitychange", () => {
  if (!videoJeu || etape() !== "detail") return;
  if (document.hidden) videoJeu.pause();
  else videoJeu.play().catch(() => {});
});
