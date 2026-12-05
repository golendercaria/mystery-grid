// Animations aléatoires des formes.
// Chaque forme a son propre minuteur : elle attend un délai aléatoire,
// joue une animation tirée au hasard, puis recommence avec un nouveau délai.

const ANIM_DELAI_MIN = 2000; // ms entre deux animations d'une même forme
const ANIM_DELAI_MAX = 12000;
const ANIM_PREMIER_DELAI_MAX = 5000; // les premières se déclenchent dans les 5 s

// L'animation est appliquée sur la case (.case) et non sur l'image,
// pour ne pas écraser la rotation / l'échelle définies dans grid.js.
const ANIMATIONS = [
  {
    nom: "tourne",
    keyframes: () => {
      const sens = Math.random() < 0.5 ? -1 : 1;
      return [{ transform: "rotate(0)" }, { transform: `rotate(${360 * sens}deg)` }];
    },
    options: { duration: 1400, easing: "cubic-bezier(.65,0,.35,1)" },
  },
  {
    nom: "rebond",
    keyframes: () => [
      { transform: "translateY(0) scale(1, 1)" },
      { transform: "translateY(0) scale(1.08, 0.9)", offset: 0.15 },
      { transform: "translateY(-22%) scale(0.95, 1.06)", offset: 0.45 },
      { transform: "translateY(0) scale(1.06, 0.94)", offset: 0.7 },
      { transform: "translateY(-5%) scale(1, 1)", offset: 0.85 },
      { transform: "translateY(0) scale(1, 1)" },
    ],
    options: { duration: 1100, easing: "ease-in-out" },
  },
  {
    nom: "pulse",
    keyframes: () => [
      { transform: "scale(1)" },
      { transform: "scale(1.18)", offset: 0.35 },
      { transform: "scale(0.94)", offset: 0.65 },
      { transform: "scale(1)" },
    ],
    options: { duration: 900, easing: "ease-in-out" },
  },
  {
    nom: "secoue",
    keyframes: () => [
      { transform: "rotate(0)" },
      { transform: "rotate(-12deg)" },
      { transform: "rotate(10deg)" },
      { transform: "rotate(-7deg)" },
      { transform: "rotate(4deg)" },
      { transform: "rotate(0)" },
    ],
    options: { duration: 900, easing: "ease-in-out" },
  },
  {
    nom: "retourne",
    keyframes: () => [
      { transform: "perspective(800px) rotateY(0)" },
      { transform: "perspective(800px) rotateY(360deg)" },
    ],
    options: { duration: 1200, easing: "cubic-bezier(.65,0,.35,1)" },
  },
  {
    nom: "clignote",
    keyframes: () => [
      { opacity: 1 },
      { opacity: 0.15, offset: 0.2 },
      { opacity: 1, offset: 0.4 },
      { opacity: 0.15, offset: 0.6 },
      { opacity: 1 },
    ],
    options: { duration: 800, easing: "steps(1, end)" },
  },
];

function aleatoire(min, max) {
  return min + Math.random() * (max - min);
}

function animerForme(cellule) {
  const anim = ANIMATIONS[Math.floor(Math.random() * ANIMATIONS.length)];
  cellule.animate(anim.keyframes(), anim.options);
}

function planifier(cellule, delai) {
  setTimeout(() => {
    // pas d'animation si l'onglet est caché, si la souris survole la forme
    // ou si on n'est pas sur la grille (page de détail ouverte…)
    const auRepos =
      document.hidden ||
      cellule.matches(":hover") ||
      document.body.dataset.etape !== "systeme";
    if (!auRepos) animerForme(cellule);
    planifier(cellule, aleatoire(ANIM_DELAI_MIN, ANIM_DELAI_MAX));
  }, delai);
}

function demarrerAnimations(grille, delaiInitial = 0) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  grille.querySelectorAll(".case").forEach((cellule) => {
    if (!cellule.querySelector("img")) return; // case vide
    planifier(cellule, delaiInitial + aleatoire(0, ANIM_PREMIER_DELAI_MAX));

    // au survol, une animation en cours revient rapidement à sa position de départ
    cellule.addEventListener("mouseenter", () => {
      cellule.getAnimations().forEach((a) => {
        if (a.playState === "running" && a.playbackRate > 0) a.updatePlaybackRate(-3);
      });
    });
  });
}
