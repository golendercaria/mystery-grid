#!/usr/bin/env python3
"""
Liste les photos de chaque page de détail pour la page (qui ne peut pas lire un
dossier elle-même en file://).

Les photos de la case data-index="N" se rangent dans pages/N/ (jpg, png, webp, gif, avif, svg).
Les fichiers .html de pages/N/ (mini-apps, option "app" dans grid.js) sont aussi copiés
dans photos.js, pour que la page puisse les insérer.
Écrit photos.js. À relancer après avoir ajouté, retiré ou renommé des photos :

    python3 outils/generer-photos.py
"""
import json
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DOSSIER = RACINE / "pages"
SORTIE = RACINE / "photos.js"
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"}

# signatures des formats d'image : reconnaît aussi un fichier sans extension (ex. "OCL1")
SIGNATURES = (b"\xff\xd8\xff", b"\x89PNG", b"GIF8", b"RIFF")


def est_image(f):
    if f.name.startswith("."):
        return False
    if f.suffix.lower() in EXTENSIONS:
        return True
    if f.suffix or not f.is_file():
        return False
    with open(f, "rb") as h:
        return h.read(4).startswith(SIGNATURES)


def ordre_naturel(f):
    """2.jpg avant 10.jpg : les nombres des noms sont comparés comme des nombres ;
    un nom sans numéro passe avant les numérotés (PEPITCH.jpg, PEPITCH2.jpg…)."""
    morceaux = [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", f.stem)]
    return morceaux, f.suffix.lower()


photos = {}
if DOSSIER.exists():
    for d in sorted((p for p in DOSSIER.iterdir() if p.is_dir() and p.name.isdigit()), key=lambda p: int(p.name)):
        fichiers = sorted((f for f in d.iterdir() if est_image(f)), key=ordre_naturel)
        if fichiers:
            photos[d.name] = [f.relative_to(RACINE).as_posix() for f in fichiers]
        print(f"  pages/{d.name}/ : {len(fichiers)} photo(s)")

# contenu des SVG : la page les insère directement (pour mesurer et rogner leur marge vide,
# ce qu'une <img> ne permet pas en file://)
sources_svg = {}
for liste in photos.values():
    for chemin in liste:
        if chemin.lower().endswith(".svg"):
            texte = (RACINE / chemin).read_text(encoding="utf-8")
            texte = re.sub(r"<\?xml.*?\?>|<!--.*?-->", "", texte, flags=re.S).strip()
            sources_svg[chemin] = texte

# mini-apps (pages/N/*.html) : leur contenu est inséré tel quel dans la page
apps = {}
if DOSSIER.exists():
    for f in sorted(DOSSIER.glob("*/*.html")):
        if f.parent.name.isdigit():
            apps[f.relative_to(RACINE).as_posix()] = f.read_text(encoding="utf-8")
            print(f"  {f.relative_to(RACINE).as_posix()} : mini-app")

# images de fin du chrono (« TIME OUT ») : une est tirée au hasard à chaque fois
TIMEOUT = RACINE / "assets" / "timeout"
timeout = (
    [f.relative_to(RACINE).as_posix() for f in sorted((f for f in TIMEOUT.iterdir() if est_image(f)), key=ordre_naturel)]
    if TIMEOUT.is_dir()
    else []
)
print(f"  assets/timeout/ : {len(timeout)} image(s)")

SORTIE.write_text(
    "// Fichier généré par outils/generer-photos.py — ne pas modifier à la main.\n"
    "// Photos de la page de détail, par numéro de case (data-index).\n"
    "window.PHOTOS = " + json.dumps(photos, ensure_ascii=False, indent=2) + ";\n"
    "// Contenu des SVG listés ci-dessus.\n"
    "window.SOURCES_SVG = " + json.dumps(sources_svg, ensure_ascii=False) + ";\n"
    "// Images de fin du chrono (assets/timeout/).\n"
    "window.TIMEOUT = " + json.dumps(timeout, ensure_ascii=False) + ";\n"
    "// Mini-apps (pages/N/*.html), insérées telles quelles (option \"app\" dans grid.js).\n"
    # "</" échappé : le contenu ne doit pas pouvoir fermer une balise <script> englobante
    "window.APPS = " + json.dumps(apps, ensure_ascii=False).replace("</", "<\\/") + ";\n",
    encoding="utf-8",
)
print(f"→ {SORTIE.name}")
