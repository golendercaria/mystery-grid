// Fond : de la neige qui tombe très doucement, à la verticale.
//
// Profondeur : les flocons lointains sont petits, pâles et lents, les proches plus gros,
// plus nets et un peu plus rapides. Chaque flocon "flotte" : sa vitesse de chute
// ralentit et accélère doucement, sans dériver sur les côtés.
(() => {
  const NOMBRE_PAR_MEGAPIXEL = 110; // densité des flocons
  const VITESSE_CHUTE = [3, 32]; // px/s : du plus lointain au plus proche
  const TAILLE = [0.8, 3.2]; // rayon en px : du plus lointain au plus proche
  const OPACITE = [0.25, 0.85];
  const FLOTTEMENT = 0.45; // variation de la vitesse de chute (0 = chute régulière)

  const canvas = document.getElementById("fond");
  const ctx = canvas.getContext("2d");
  const reduireMouvement = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let flocons = [];
  let largeur, hauteur, ratio;

  const hasard = (min, max) => min + Math.random() * (max - min);
  const entre = ([a, b], p) => a + (b - a) * p;

  // flocon "doux" pré-dessiné (dégradé radial), réutilisé pour tous les flocons
  const sprite = document.createElement("canvas");
  const TAILLE_SPRITE = 64;
  sprite.width = sprite.height = TAILLE_SPRITE;
  {
    const s = sprite.getContext("2d");
    const c = TAILLE_SPRITE / 2;
    const g = s.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    s.fillStyle = g;
    s.fillRect(0, 0, TAILLE_SPRITE, TAILLE_SPRITE);
  }

  function creerFlocon(y = hasard(0, hauteur)) {
    // profondeur 0 (loin) → 1 (près) ; plus de flocons lointains que proches
    const p = Math.random() ** 1.8;
    return {
      x: hasard(0, largeur),
      y,
      r: entre(TAILLE, p) * hasard(0.8, 1.2),
      // p² : la vitesse grimpe surtout pour les flocons proches, le fond reste très lent
      vy: entre(VITESSE_CHUTE, p * p) * hasard(0.9, 1.1),
      alpha: entre(OPACITE, p) * hasard(0.8, 1),
      profondeur: p,
      // flottement : la vitesse de chute varie doucement
      frequence: hasard(0.1, 0.3), // cycles par seconde
      phase: hasard(0, Math.PI * 2),
    };
  }

  function creerFlocons() {
    ratio = window.devicePixelRatio || 1;
    largeur = window.innerWidth;
    hauteur = window.innerHeight;
    canvas.width = largeur * ratio;
    canvas.height = hauteur * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const nombre = Math.round(((largeur * hauteur) / 1e6) * NOMBRE_PAR_MEGAPIXEL);
    flocons = Array.from({ length: nombre }, () => creerFlocon());
  }

  let precedent = null;

  function dessiner(ms) {
    const dt = precedent === null ? 0 : Math.min(0.1, (ms - precedent) / 1000);
    precedent = ms;
    const s = ms / 1000;

    ctx.clearRect(0, 0, largeur, hauteur);
    for (const f of flocons) {
      if (!reduireMouvement) {
        // chute verticale qui ralentit / accélère doucement
        const flotte = 1 + FLOTTEMENT * Math.sin(s * f.frequence * Math.PI * 2 + f.phase);
        f.y += f.vy * flotte * dt;
        // sorti en bas : il repart d'en haut, ailleurs
        if (f.y - f.r * 2.4 > hauteur) Object.assign(f, creerFlocon(-f.r * 2.4));
      }
      const d = f.r * 2.4; // le dégradé déborde du rayon "net"
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(sprite, f.x - d, f.y - d, d * 2, d * 2);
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
