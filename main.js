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
          texte.src = calque.texte;
          texte.classList.add("calque-texte");
          if (c.texteTourne) {
            texte.classList.add("calque-tournant");
            texte.style.setProperty("--tour", `${c.texteTourne}s`);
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
}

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
  };
}

function fermerDetail() {
  if (etape() !== "detail") return;
  changerEtape("transition");
  const cellule = celluleOuverte;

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
  if (e.key === "Escape") fermerDetail();
});
intro.addEventListener("click", entrerDansLeSysteme);
boutonRetour.addEventListener("click", fermerDetail);

chargerGrille();
