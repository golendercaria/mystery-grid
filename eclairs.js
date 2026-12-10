// Éclairs bleus qui zèbrent la page de détail par moments (option "eclairs" dans grid.js).
// Chaque éclair est tracé au hasard (zigzag + ramifications), dessiné une fois sur un
// canvas hors écran, puis affiché en scintillant : flash, rechute, second flash, fondu.

const ECLAIRS_INTERVALLE = [2500, 7000]; // ms entre deux orages
const ECLAIRS_DOUBLE = 0.3; // probabilité que deux éclairs tombent ensemble
// scintillement : [ms depuis le début, opacité]
const ECLAIRS_SCINTILLEMENT = [
  [0, 1],
  [70, 0.25],
  [130, 1],
  [230, 0.85],
  [600, 0],
];
const ECLAIRS_FLASH = 0.18; // éclaircissement de toute la page au premier flash

const canvasEclairs = document.getElementById("eclairs");
const ctxEclairs = canvasEclairs.getContext("2d");
let eclairsActifs = false;
let minuteurEclairs = null;
let eclairsEnCours = []; // { image, debut }
let animEclairs = null;

function hasard(min, max) {
  return min + Math.random() * (max - min);
}

// ligne brisée entre a et b : on décale le milieu au hasard, récursivement
function zigzag(a, b, ecart, profondeur) {
  if (profondeur === 0) return [a, b];
  const [ax, ay] = a;
  const [bx, by] = b;
  const longueur = Math.hypot(bx - ax, by - ay);
  // décalage perpendiculaire au segment
  const nx = -(by - ay) / longueur;
  const ny = (bx - ax) / longueur;
  const d = hasard(-1, 1) * ecart;
  const m = [(ax + bx) / 2 + nx * d, (ay + by) / 2 + ny * d];
  return [
    ...zigzag(a, m, ecart / 2, profondeur - 1),
    ...zigzag(m, b, ecart / 2, profondeur - 1).slice(1),
  ];
}

// un éclair : tronc principal + quelques branches qui partent de ses points
function traceEclair(L, H) {
  const depart = [hasard(0.1, 0.9) * L, -20];
  const arrivee = [depart[0] + hasard(-0.25, 0.25) * L, hasard(0.45, 0.9) * H];
  const longueur = Math.hypot(arrivee[0] - depart[0], arrivee[1] - depart[1]);
  const tronc = zigzag(depart, arrivee, longueur * 0.22, 7);
  const branches = [];
  const nb = Math.floor(hasard(2, 6));
  for (let k = 0; k < nb; k++) {
    const i = Math.floor(hasard(0.15, 0.75) * tronc.length);
    const p = tronc[i];
    const suivant = tronc[Math.min(i + 8, tronc.length - 1)];
    const angle =
      Math.atan2(suivant[1] - p[1], suivant[0] - p[0]) + hasard(0.35, 0.9) * (Math.random() < 0.5 ? -1 : 1);
    const lb = longueur * hasard(0.15, 0.4);
    const fin = [p[0] + Math.cos(angle) * lb, p[1] + Math.sin(angle) * lb];
    branches.push(zigzag(p, fin, lb * 0.25, 5));
  }
  return { tronc, branches };
}

// dessine l'éclair une fois, avec son halo, sur un canvas à la taille de la page
function dessinerEclair(L, H, dpr) {
  const image = document.createElement("canvas");
  image.width = L * dpr;
  image.height = H * dpr;
  const c = image.getContext("2d");
  c.scale(dpr, dpr);
  c.lineCap = "round";
  c.lineJoin = "round";
  const { tronc, branches } = traceEclair(L, H);

  const ligne = (pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  // couches : large halo bleu, trait bleu clair, cœur blanc ; les branches plus fines
  const couches = [
    { couleur: "rgba(40, 110, 255, 0.55)", largeur: 9, flou: 28 },
    { couleur: "rgba(150, 205, 255, 0.95)", largeur: 3.5, flou: 10 },
    { couleur: "#fff", largeur: 1.4, flou: 0 },
  ];
  for (const { couleur, largeur, flou } of couches) {
    c.strokeStyle = couleur;
    c.shadowColor = "#3d8bff";
    c.shadowBlur = flou;
    c.lineWidth = largeur;
    ligne(tronc);
    c.lineWidth = largeur * 0.55;
    branches.forEach(ligne);
  }
  return image;
}

function opaciteEclair(t) {
  const etapes = ECLAIRS_SCINTILLEMENT;
  if (t >= etapes[etapes.length - 1][0]) return null; // terminé
  for (let k = 1; k < etapes.length; k++) {
    const [t1, o1] = etapes[k];
    const [t0, o0] = etapes[k - 1];
    if (t < t1) return o0 + ((t - t0) / (t1 - t0)) * (o1 - o0);
  }
  return 0;
}

function animerEclairs(maintenant) {
  const { width: L, height: H } = canvasEclairs;
  ctxEclairs.clearRect(0, 0, L, H);
  eclairsEnCours = eclairsEnCours.filter((e) => opaciteEclair(maintenant - e.debut) !== null);
  for (const e of eclairsEnCours) {
    const t = maintenant - e.debut;
    if (t < 0) continue; // second éclair, décalé
    const o = opaciteEclair(t);
    // flash : toute la page s'éclaircit brièvement au premier coup
    if (t < 90) {
      ctxEclairs.globalAlpha = ECLAIRS_FLASH * (1 - t / 90);
      ctxEclairs.fillStyle = "#fff";
      ctxEclairs.fillRect(0, 0, L, H);
    }
    ctxEclairs.globalAlpha = o;
    ctxEclairs.drawImage(e.image, 0, 0);
  }
  ctxEclairs.globalAlpha = 1;
  animEclairs = eclairsEnCours.length ? requestAnimationFrame(animerEclairs) : null;
}

function declencherEclair(decalage = 0) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const L = canvasEclairs.clientWidth;
  const H = canvasEclairs.clientHeight;
  if (!L || !H) return;
  if (canvasEclairs.width !== L * dpr || canvasEclairs.height !== H * dpr) {
    canvasEclairs.width = L * dpr;
    canvasEclairs.height = H * dpr;
  }
  eclairsEnCours.push({ image: dessinerEclair(L, H, dpr), debut: performance.now() + decalage });
  if (!animEclairs) animEclairs = requestAnimationFrame(animerEclairs);
}

function planifierEclairs() {
  minuteurEclairs = setTimeout(() => {
    if (!eclairsActifs) return;
    if (!document.hidden) {
      declencherEclair();
      if (Math.random() < ECLAIRS_DOUBLE) declencherEclair(hasard(80, 250));
    }
    planifierEclairs();
  }, hasard(...ECLAIRS_INTERVALLE));
}

function lancerEclairs() {
  arreterEclairs();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // pas de flashs
  eclairsActifs = true;
  canvasEclairs.hidden = false;
  minuteurEclairs = setTimeout(() => {
    // un premier éclair peu après l'ouverture de la page
    if (!eclairsActifs) return;
    declencherEclair();
    planifierEclairs();
  }, 900);
}

function arreterEclairs() {
  eclairsActifs = false;
  clearTimeout(minuteurEclairs);
  cancelAnimationFrame(animEclairs);
  animEclairs = null;
  eclairsEnCours = [];
  ctxEclairs.clearRect(0, 0, canvasEclairs.width, canvasEclairs.height);
  canvasEclairs.hidden = true;
}
