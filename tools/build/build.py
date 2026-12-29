# Builds Persona5/user.css. Never edit user.css by hand: edit user.tpl.css.
#   python3 tools/build/build.py
# Inputs (all in this folder):
#   user.tpl.css   the stylesheet, with %GEN% where the generated variables go
#   vars.css       shapes from tools/art/shapes.py (rips, stars, cut-in masks)
#   pattern/*.svg  the four scene tiles (tools/art/pattern.py)
#   glyphs.css     calendar weather glyphs (tools/art/calendar_glyphs.py); only --p5-wx-* is used
#   icons.css      top-bar icons, from icons.py (icons/*.svg are traced with trace.py)
import os, re, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "Persona5", "user.css")
def rd(name): return open(os.path.join(HERE, name)).read()
def uri(svg):
    svg = re.sub(r">\s+<", "><", svg.strip()).replace('"', "'")
    return 'url("data:image/svg+xml,' + urllib.parse.quote(svg, safe="=:/ ,'()-.") + '")'
TILES = ("phantom", "mementos", "velvet", "card")
v = rd("vars.css").rstrip("\n").splitlines()
v = [l for l in v if not any(l.strip().startswith(f"--p5-pat-{k}:") for k in TILES)]
for k in TILES:
    v.append(f"  --p5-pat-{k}: {uri(rd('pattern/' + k + '.svg'))};")
v += ["  " + l.strip() for l in rd("glyphs.css").splitlines() if l.strip().startswith("--p5-wx-")]
v += ["  " + l.strip() for l in rd("icons.css").splitlines() if l.strip()]
out = rd("user.tpl.css").replace("%GEN%", "\n".join(v))
open(OUT, "w").write(out)
print(len(out), "bytes; braces", out.count("{"), out.count("}"))
