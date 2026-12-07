// Fond : de la neige qui tombe très doucement, à la verticale.
//
// Profondeur : les flocons lointains sont petits, pâles et lents, les proches plus gros,
// plus nets et un peu plus rapides. Chaque flocon "flotte" : sa vitesse de chute
// ralentit et accélère doucement, sans dériver sur les côtés.
//
// De temps en temps, un gros flocon flou passe au premier plan, devant la page
// (calque #avant-plan).
(() => {
  const NOMBRE_PAR_MEGAPIXEL = 110; // densité des flocons
  const VITESSE_CHUTE = [3, 32]; // px/s : du plus lointain au plus proche
  const TAILLE = [0.8, 3.2]; // rayon en px : du plus lointain au plus proche
  const OPACITE = [0.25, 0.85];
  const FLOTTEMENT = 0.45; // variation de la vitesse de chute (0 = chute régulière)

  // flocons de premier plan
  const AVANT_PLAN_DELAI = [2500, 7000]; // ms entre deux apparitions
  const AVANT_PLAN_MAX = 3; // au plus en même temps
  const AVANT_PLAN_TAILLE = [12, 30]; // rayon en px
  const AVANT_PLAN_VITESSE = [70, 130]; // px/s : les plus gros (plus proches) tombent le plus vite

  const canvas = document.getElementById("fond");
  const ctx = canvas.getContext("2d");
  const canvasAvant = document.getElementById("avant-plan");
  const ctxAvant = canvasAvant && canvasAvant.getContext("2d");
  let avantPlan = [];
  let prochainAvantPlan = 1500; // premier flocon de premier plan après 1,5 s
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

  // flocons de premier plan : vrais cristaux à 6 branches, dessinés une fois
  // en plusieurs variantes (branches secondaires différentes), puis réutilisés.
  const CRISTAL_TAILLE = 160; // px du sprite
  const CRISTAUX = Array.from({ length: 6 }, () => dessinerCristal());

  function dessinerCristal() {
    const cv = document.createElement("canvas");
    cv.width = cv.height = CRISTAL_TAILLE;
    const g = cv.getContext("2d");
    const c = CRISTAL_TAILLE / 2;
    const L = CRISTAL_TAILLE * 0.42; // longueur d'une branche
    g.translate(c, c);
    g.strokeStyle = "#fff";
    g.lineCap = "round";
    g.lineJoin = "round";
    g.shadowColor = "rgba(255,255,255,0.9)";
    g.shadowBlur = CRISTAL_TAILLE * 0.04;

    // ramifications identiques sur les 6 branches (symétrie du cristal)
    const nbRamifications = 2 + Math.floor(Math.random() * 3);
    const ramifications = Array.from({ length: nbRamifications }, (_, i) => ({
      position: 0.25 + (0.6 * (i + Math.random() * 0.6)) / nbRamifications, // le long de la branche
      longueur: L * hasard(0.15, 0.38) * (1 - i * 0.15),
      angle: (Math.PI / 180) * hasard(45, 65),
    }));
    const pointe = Math.random() < 0.5; // petite pointe en "flèche" au bout

    for (let b = 0; b < 6; b++) {
      g.save();
      g.rotate((b * Math.PI) / 3);
      g.lineWidth = CRISTAL_TAILLE * 0.028;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -L);
      g.stroke();
      g.lineWidth = CRISTAL_TAILLE * 0.02;
      for (const r of ramifications) {
        const y = -L * r.position;
        for (const sens of [-1, 1]) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(sens * Math.sin(r.angle) * r.longueur, y - Math.cos(r.angle) * r.longueur);
          g.stroke();
        }
      }
      if (pointe) {
        const y = -L * 0.92;
        g.beginPath();
        g.moveTo(-L * 0.07, y + L * 0.06);
        g.lineTo(0, y - L * 0.04);
        g.lineTo(L * 0.07, y + L * 0.06);
        g.stroke();
      }
      g.restore();
    }
    // petit hexagone au cœur
    g.lineWidth = CRISTAL_TAILLE * 0.018;
    g.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6;
      const x = Math.cos(a) * L * 0.14;
      const y = Math.sin(a) * L * 0.14;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    return cv;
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
    if (canvasAvant) {
      canvasAvant.width = largeur * ratio;
      canvasAvant.height = hauteur * ratio;
      ctxAvant.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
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

    if (ctxAvant && !reduireMouvement) dessinerAvantPlan(ms, dt);
    if (!reduireMouvement) requestAnimationFrame(dessiner);
  }

  function dessinerAvantPlan(ms, dt) {
    if (ms >= prochainAvantPlan && avantPlan.length < AVANT_PLAN_MAX) {
      const p = Math.random();
      const r = entre(AVANT_PLAN_TAILLE, p);
      avantPlan.push({
        x: hasard(0, largeur),
        y: -r * 2,
        r,
        vy: entre(AVANT_PLAN_VITESSE, p),
        alpha: hasard(0.45, 0.8),
        frequence: hasard(0.15, 0.3),
        phase: hasard(0, Math.PI * 2),
        sprite: CRISTAUX[Math.floor(Math.random() * CRISTAUX.length)],
        angle: hasard(0, Math.PI / 3),
        rotation: hasard(-0.5, 0.5), // rad/s : tourne lentement en tombant
        // léger flou pour certains, comme hors de la mise au point
        flou: Math.random() < 0.4 ? hasard(1, 3) : 0,
      });
      prochainAvantPlan = ms + hasard(...AVANT_PLAN_DELAI);
    }
    ctxAvant.clearRect(0, 0, largeur, hauteur);
    const s = ms / 1000;
    avantPlan = avantPlan.filter((f) => {
      f.y += f.vy * (1 + 0.3 * Math.sin(s * f.frequence * Math.PI * 2 + f.phase)) * dt;
      f.angle += f.rotation * dt;
      const d = f.r * 1.6; // demi-taille du cristal
      ctxAvant.save();
      ctxAvant.globalAlpha = f.alpha;
      ctxAvant.filter = f.flou ? `blur(${f.flou}px)` : "none";
      ctxAvant.translate(f.x, f.y);
      ctxAvant.rotate(f.angle);
      ctxAvant.drawImage(f.sprite, -d, -d, d * 2, d * 2);
      ctxAvant.restore();
      return f.y - d < hauteur;
    });
    ctxAvant.globalAlpha = 1;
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
