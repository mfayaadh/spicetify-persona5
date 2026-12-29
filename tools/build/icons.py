# Persona-style nav icons, drawn from scratch: a white glyph with a thick black
# outline and a red outline knocked down-right behind it (like the game's
# stickers). Writes icons.css (--p5-ni-*); --png also writes preview.png.
import re, urllib.parse, sys
def uri(svg):
    svg=re.sub(r">\s+<","><",svg.strip()).replace('"',"'")
    return 'url("data:image/svg+xml,'+urllib.parse.quote(svg, safe="=:/ ,'()-.")+'")'
def icon(sil, detail="", ink=""):
    # sil: silhouette shapes (no fill/stroke attrs); detail: white shapes on top; ink: black marks on top
    return f"""<svg xmlns='http://www.w3.org/2000/svg' viewBox='-8 -8 116 116'>
<defs><g id='s'>{sil}</g></defs>
<g stroke-linejoin='miter' stroke-miterlimit='4'>
<use href='#s' transform='translate(4 5)' fill='#e3001b' stroke='#e3001b' stroke-width='20'/>
<use href='#s' fill='#0b0a0c' stroke='#0b0a0c' stroke-width='13'/>
<use href='#s' fill='#f6f3ee'/></g>{detail}{ink}</svg>"""
I={}
# the grinning note (lyrics)
I["lyrics"]=icon(
 "<path d='M28 2 L88 10 L96 28 L88 36 L96 50 L74 56 L77 45 L62 50 L57 34 L45 36 L54 70 L40 72 Z'/>"
 "<ellipse cx='31' cy='76' rx='27' ry='18' transform='rotate(-16 31 76)'/>",
 "", "<path d='M6 82 Q30 78 58 64' fill='none' stroke='#0b0a0c' stroke-width='5'/>"
 "<path d='M10 82 L14 92 L18 81 L23 92 L27 79 L32 90 L36 76 L41 87 L45 73 L50 83 L55 67 Z' fill='#0b0a0c'/>")
# shopping cart (marketplace)
I["market"]=icon(
 "<path d='M2 12 L24 11 L27 22 L94 24 L88 60 L34 64 L35 70 L86 69 L86 79 L26 80 L14 22 L2 23 Z'/>"
 "<circle cx='34' cy='90' r='8'/><circle cx='77' cy='90' r='8'/>")
# rising bars (stats)
I["stats"]=icon(
 "<path d='M6 66 L26 62 L28 92 L8 94 Z'/><path d='M36 42 L56 38 L58 90 L38 92 Z'/><path d='M66 14 L88 8 L90 88 L68 90 Z'/>")
# house (home)
I["home"]=icon("<path d='M50 6 L94 46 L82 48 L84 92 L60 92 L60 66 L42 66 L42 93 L18 94 L18 50 L6 52 Z'/>")
# bell (what's new)
I["bell"]=icon("<path d='M50 4 L58 14 Q80 22 80 48 L82 70 L94 80 L6 82 L18 70 L20 48 Q20 22 42 14 Z'/><path d='M38 86 L62 86 Q60 98 50 98 Q40 98 38 86 Z'/>")
# compass/browse: a phantom-thief card
I["browse"]=icon("<path d='M16 10 L84 4 L92 90 L22 96 Z'/>","", "<path d='M54 22 L60 40 L79 40 L64 51 L70 70 L54 58 L38 69 L44 51 L29 40 L48 40 Z' fill='#e3001b'/>")
# two masks (friends / listening activity)
I["friends"]=icon("<path d='M8 30 Q30 16 50 30 Q70 16 92 30 Q92 60 70 64 Q56 66 50 54 Q44 66 30 64 Q8 60 8 30 Z'/>","",
 "<path d='M18 36 L40 40 L36 48 L20 44 Z M60 40 L82 36 L80 44 L64 48 Z' fill='#0b0a0c'/>")
import os
for k,f in (("lyrics","note"),("market","cart")):
    p=os.path.join(os.path.dirname(os.path.abspath(__file__)),"icons",f+".svg")
    if os.path.exists(p): I[k]=open(p).read()
css=[f"  --p5-ni-{k}: {uri(v)};" for k,v in I.items()]
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"icons.css"),"w").write("\n".join(css)+"\n")
if "--png" in sys.argv:
    import site; sys.path.append(site.getusersitepackages()); import cairosvg
    from PIL import Image
    tiles=[]
    for k,v in I.items():
        import io; b=cairosvg.svg2png(bytestring=v.encode(), output_width=160, background_color='#2a2a2a'); tiles.append(Image.open(io.BytesIO(b)))
    sheet=Image.new("RGB",(170*len(tiles),170),"#2a2a2a")
    for i,t in enumerate(tiles): sheet.paste(t,(i*170+5,5))
    sheet.save("preview.png")
print(len(I),"icons")
