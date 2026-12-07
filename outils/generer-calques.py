#!/usr/bin/env python3
"""
Sépare le texte des formes en deux calques, pour pouvoir l'animer à part
(fondu avant l'agrandissement au clic, rotation…).

Pour chaque SVG de assets/new_formes/ qui contient un groupe "forms" et un groupe
"TXT_VECTOR", crée dans assets/calques/ :
    NN-forme.svg  : la forme seule
    NN-texte.svg  : le texte seul
et écrit calques.js, la liste des formes concernées, chargée par la page.

À relancer après avoir ajouté ou modifié une forme :

    python3 outils/generer-calques.py
"""
import json
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / "assets" / "new_formes"
DESTINATION = RACINE / "assets" / "calques"
SORTIE_JS = RACINE / "calques.js"


def groupe(svg, identifiant):
    """Renvoie le groupe <g id="identifiant"> complet (groupes imbriqués compris)."""
    debut = re.search(r'<g\b[^>]*\bid="%s"[^>]*>' % re.escape(identifiant), svg)
    if not debut:
        return None
    profondeur = 0
    for m in re.finditer(r"<(/?)g\b[^>]*?(/?)>", svg[debut.start():]):
        fermeture, auto = m.groups()
        if auto:
            continue
        profondeur += -1 if fermeture else 1
        if profondeur == 0:
            return svg[debut.start(): debut.start() + m.end()]
    return None


DESTINATION.mkdir(parents=True, exist_ok=True)
calques = {}
for f in sorted(SOURCE.glob("*.svg")):
    svg = f.read_text(encoding="utf-8")
    forme = groupe(svg, "forms")
    texte = groupe(svg, "TXT_VECTOR")
    if not (forme and texte):
        continue
    entete = svg[: svg.index("<g", svg.index("<svg") + 4)]  # <svg …> + <defs> (styles)
    note = f"<!-- Généré par outils/generer-calques.py à partir de {f.name} -->\n"
    entete = entete.replace("<svg ", note + "<svg ", 1)
    nom = f.stem
    (DESTINATION / f"{nom}-forme.svg").write_text(entete + forme + "\n</svg>\n", encoding="utf-8")
    (DESTINATION / f"{nom}-texte.svg").write_text(entete + texte + "\n</svg>\n", encoding="utf-8")
    calques[f.name] = {
        "forme": f"assets/calques/{nom}-forme.svg",
        "texte": f"assets/calques/{nom}-texte.svg",
    }
    print(f"  ✓ {f.name}")

SORTIE_JS.write_text(
    "// Fichier généré par outils/generer-calques.py — ne pas modifier à la main.\n"
    "// Formes dont le texte est séparé de la forme (calques dans assets/calques/).\n"
    "window.CALQUES = " + json.dumps(calques, ensure_ascii=False, indent=2) + ";\n",
    encoding="utf-8",
)
print(f"{len(calques)} formes avec texte → assets/calques/ + {SORTIE_JS.name}")
