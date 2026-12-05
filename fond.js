// Fond de petites boules blanches qui scintillent.
(() => {
  const NOMBRE_PAR_MEGAPIXEL = 140; // densité des boules
  const RAYON_MIN = 0.6;
  const RAYON_MAX = 2.2;

  const canvas = document.getElementById("fond");
  const ctx = canvas.getContext("2d");
  const reduireMouvement = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let boules = [];
  let largeur, hauteur, ratio;

  function creerBoules() {
    ratio = window.devicePixelRatio || 1;
    largeur = window.innerWidth;
    hauteur = window.innerHeight;
    canvas.width = largeur * ratio;
    canvas.height = hauteur * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const nombre = Math.round((largeur * hauteur) / 1e6 * NOMBRE_PAR_MEGAPIXEL);
    boules = Array.from({ length: nombre }, () => ({
      x: Math.random() * largeur,
      y: Math.random() * hauteur,
      r: RAYON_MIN + Math.random() ** 3 * (RAYON_MAX - RAYON_MIN), // surtout des petites
      vitesse: 0.4 + Math.random() * 1.6, // vitesse du scintillement
      phase: Math.random() * Math.PI * 2,
      base: 0.15 + Math.random() * 0.35, // luminosité minimale
    }));
  }

  function dessiner(t) {
    ctx.clearRect(0, 0, largeur, hauteur);
    const s = t / 1000;
    for (const b of boules) {
      const onde = reduireMouvement ? 0.5 : (Math.sin(s * b.vitesse + b.phase) + 1) / 2;
      // onde^4 : la boule reste discrète puis "flashe" brièvement
      const alpha = b.base + (1 - b.base) * onde ** 4;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      // halo léger sur les plus grosses quand elles brillent
      if (b.r > 1.4 && onde > 0.7) {
        ctx.globalAlpha = (onde - 0.7) * 0.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (!reduireMouvement) requestAnimationFrame(dessiner);
  }

  let timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      creerBoules();
      if (reduireMouvement) dessiner(0);
    }, 150);
  });

  creerBoules();
  requestAnimationFrame(dessiner);
})();
