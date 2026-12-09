// Fond : une neige fine et dense qui tombe très lentement.
//
// Beaucoup de tout petits flocons nets (petites étoiles irrégulières, quelques points),
// plus quelques flocons pâles et flous comme hors mise au point. La chute est lente,
// avec un léger balancement de gauche à droite.
(() => {
  const NOMBRE_PAR_MEGAPIXEL = 420; // densité des flocons
  const VITESSE_CHUTE = [10, 30]; // px/s : du plus lointain au plus proche
  const TAILLE = [1.6, 6]; // diamètre en px : du plus lointain au plus proche
  const OPACITE = [0.45, 1];
  const BALANCEMENT = 6; // px : amplitude du balancement horizontal
  const PART_FLOUS = 0.06; // part de flocons pâles et flous (hors mise au point)
  const PART_GROS = 0.07; // part de gros flocons, au premier plan
  const TAILLE_GROS = [7, 13]; // diamètre en px des gros flocons

  const canvas = document.getElementById("fond");
  const ctx = canvas.getContext("2d");
  const reduireMouvement = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let flocons = [];
  let largeur, hauteur, ratio;

  const hasard = (min, max) => min + Math.random() * (max - min);
  const entre = ([a, b], p) => a + (b - a) * p;

  // --- Formes pré-dessinées, réutilisées pour tous les flocons ---
  const T = 32; // taille des formes (px), réduites au dessin
  function forme(dessin) {
    const c = document.createElement("canvas");
    c.width = c.height = T;
    const s = c.getContext("2d");
    s.fillStyle = s.strokeStyle = "#fff";
    s.lineCap = "round";
    dessin(s, T / 2);
    return c;
  }

  // petites étoiles irrégulières (4 à 6 branches de longueurs variées) : flocons nets
  const etoiles = Array.from({ length: 12 }, (_, n) =>
    forme((s, c) => {
      const branches = 4 + Math.floor(Math.random() * 3);
      const depart = Math.random() * Math.PI;
      const ramifiee = n % 2 === 1; // une forme sur deux a de petites ramifications
      s.lineWidth = T * (ramifiee ? 0.08 : 0.11);
      for (let k = 0; k < branches; k++) {
        const a = depart + (k / branches) * Math.PI * 2 + hasard(-0.25, 0.25);
        const l = c * hasard(0.55, 0.95);
        s.beginPath();
        s.moveTo(c, c);
        s.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l);
        if (ramifiee) {
          // deux petits rameaux en V aux deux tiers de la branche
          const bx = c + Math.cos(a) * l * 0.6, by = c + Math.sin(a) * l * 0.6;
          for (const sens of [-1, 1]) {
            s.moveTo(bx, by);
            s.lineTo(bx + Math.cos(a + sens * 0.8) * l * 0.3, by + Math.sin(a + sens * 0.8) * l * 0.3);
          }
        }
        s.stroke();
      }
      s.beginPath();
      s.arc(c, c, T * 0.16, 0, Math.PI * 2);
      s.fill();
    })
  );
  // point net, pour les flocons les plus lointains
  const point = forme((s, c) => {
    s.beginPath();
    s.arc(c, c, c * 0.7, 0, Math.PI * 2);
    s.fill();
  });
  // tache floue, pour les flocons hors mise au point
  const flou = forme((s, c) => {
    const g = s.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.5, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    s.fillStyle = g;
    s.fillRect(0, 0, T, T);
  });

  function creerFlocon(y = hasard(0, hauteur)) {
    // profondeur 0 (loin) → 1 (près) ; plus de flocons lointains que proches
    const p = Math.random() ** 1.6;
    const tirage = Math.random();
    const estFlou = tirage < PART_FLOUS;
    const estGros = !estFlou && tirage < PART_FLOUS + PART_GROS;
    const etoile = etoiles[Math.floor(Math.random() * etoiles.length)];
    return {
      x: hasard(0, largeur),
      y,
      taille: estFlou
        ? hasard(6, 12)
        : estGros
          ? hasard(...TAILLE_GROS)
          : entre(TAILLE, p) * hasard(0.7, 1.4),
      // les gros flocons, plus proches, tombent un peu plus vite
      vy: (estGros ? VITESSE_CHUTE[1] * hasard(1, 1.3) : entre(VITESSE_CHUTE, p)) * hasard(0.8, 1.2),
      alpha: estFlou ? hasard(0.15, 0.35) : estGros ? hasard(0.85, 1) : entre(OPACITE, p) * hasard(0.85, 1),
      image: estFlou ? flou : estGros || p >= 0.25 ? etoile : point,
      rotation: hasard(0, Math.PI * 2),
      tourne: hasard(-0.4, 0.4), // rad/s
      // balancement horizontal lent
      frequence: hasard(0.05, 0.15), // cycles par seconde
      phase: hasard(0, Math.PI * 2),
      amplitude: BALANCEMENT * hasard(0.4, 1) * (0.5 + p),
    };
  }

  function creerFlocons() {
    ratio = window.devicePixelRatio || 1;
    largeur = window.innerWidth;
    hauteur = window.innerHeight;
    canvas.width = largeur * ratio;
    canvas.height = hauteur * ratio;
    const nombre = Math.round(((largeur * hauteur) / 1e6) * NOMBRE_PAR_MEGAPIXEL);
    flocons = Array.from({ length: nombre }, () => creerFlocon());
  }

  let precedent = null;

  function dessiner(ms) {
    const dt = precedent === null ? 0 : Math.min(0.1, (ms - precedent) / 1000);
    precedent = ms;
    const s = ms / 1000;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of flocons) {
      if (!reduireMouvement) {
        f.y += f.vy * dt;
        f.rotation += f.tourne * dt;
        // sorti en bas : il repart d'en haut, ailleurs
        if (f.y - f.taille > hauteur) Object.assign(f, creerFlocon(-f.taille));
      }
      const x = f.x + f.amplitude * Math.sin(s * f.frequence * Math.PI * 2 + f.phase);
      const d = f.taille / 2;
      ctx.globalAlpha = f.alpha;
      ctx.setTransform(ratio, 0, 0, ratio, x * ratio, f.y * ratio);
      ctx.rotate(f.rotation);
      ctx.drawImage(f.image, -d, -d, f.taille, f.taille);
    }
    ctx.globalAlpha = 1;

    if (!reduireMouvement) requestAnimationFrame(dessiner);
  }

  let timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      creerFlocons();
      if (reduireMouvement) dessiner(0);
    }, 150);
  });

  creerFlocons();
  requestAnimationFrame(dessiner);
})();
