#!/usr/bin/env python3
"""
Liste les photos de chaque page de détail pour la page (qui ne peut pas lire un
dossier elle-même en file://).

Les photos de la case data-index="N" se rangent dans pages/N/ (jpg, png, webp, gif, avif).
Les grandes photos sont copiées en version allégée (2000 px max, via sips de macOS)
dans pages/_web/N/ : les originaux ne sont jamais modifiés. Les GIF sont gardés tels
quels (pour ne pas perdre leur animation).

Écrit photos.js. À relancer après avoir ajouté, retiré ou renommé des photos :

    python3 outils/generer-photos.py
"""
import json
import re
import subprocess
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DOSSIER = RACINE / "pages"
SORTIE = RACINE / "photos.js"
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
ALLEGEES = DOSSIER / "_web"
TAILLE_MAX = 2000  # px, plus grand côté
QUALITE = 82  # JPEG


def taille(f):
    sortie = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(f)],
                            capture_output=True, text=True).stdout
    nombres = re.findall(r"pixel(?:Width|Height): (\d+)", sortie)
    return max(map(int, nombres)) if nombres else 0


def version_web(f):
    """Chemin de la photo à afficher : l'originale si elle est déjà légère, sinon une copie réduite."""
    if f.suffix.lower() == ".gif" or taille(f) <= TAILLE_MAX:
        return f
    copie = ALLEGEES / f.parent.name / (f.stem + ".jpg")
    if not copie.exists() or copie.stat().st_mtime < f.stat().st_mtime:
        copie.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["sips", "-Z", str(TAILLE_MAX), "-s", "format", "jpeg",
                        "-s", "formatOptions", str(QUALITE), str(f), "--out", str(copie)],
                       check=True, capture_output=True)
        print(f"    allégée : {f.name} → {copie.relative_to(RACINE)}")
    return copie


def ordre_naturel(f):
    """2.jpg avant 10.jpg : les nombres des noms sont comparés comme des nombres."""
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", f.name)]


photos = {}
if DOSSIER.exists():
    for d in sorted((p for p in DOSSIER.iterdir() if p.is_dir() and p.name.isdigit()), key=lambda p: int(p.name)):
        fichiers = sorted((f for f in d.iterdir() if f.suffix.lower() in EXTENSIONS), key=ordre_naturel)
        if fichiers:
            photos[d.name] = [version_web(f).relative_to(RACINE).as_posix() for f in fichiers]
        print(f"  pages/{d.name}/ : {len(fichiers)} photo(s)")

SORTIE.write_text(
    "// Fichier généré par outils/generer-photos.py — ne pas modifier à la main.\n"
    "// Photos de la page de détail, par numéro de case (data-index).\n"
    "window.PHOTOS = " + json.dumps(photos, ensure_ascii=False, indent=2) + ";\n",
    encoding="utf-8",
)
print(f"→ {SORTIE.name}")
