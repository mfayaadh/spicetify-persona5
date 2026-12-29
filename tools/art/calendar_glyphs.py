#!/usr/bin/env python3
"""Draw the calendar artwork and build its CSS and HTML from the same SVGs."""

import re
from pathlib import Path
from urllib.parse import quote


OUTPUT = Path(__file__).resolve().parent

# Hand-drawn contours on a 100-unit grid. The first contour is the silhouette.
# Any remaining contours cut black counters out of the white face.
DAY = (
    (
        "M25 0 L74 0 L94 17 L100 43 L96 76 L78 100 L25 100 L6 85 L0 58 L4 23 Z",
        "M39 26 L62 25 L67 39 L66 67 L59 75 L39 75 L33 61 L33 40 Z",
    ),
    (
        "M43 0 L75 0 L75 76 L94 76 L94 100 L11 100 L11 78 L36 77 "
        "L36 32 L12 43 L8 20 Z",
    ),
    (
        "M26 0 L74 0 L94 12 L100 32 L89 50 L36 76 L96 74 L97 100 "
        "L2 100 L2 77 L17 63 L59 41 L66 32 L61 25 L43 24 L28 39 L2 29 "
        "L10 12 Z",
    ),
    (
        "M24 0 L74 0 L94 14 L96 34 L80 47 L98 57 L100 77 L88 94 "
        "L69 100 L26 100 L8 91 L0 73 L28 64 L38 76 L59 77 L66 72 L64 64 "
        "L52 60 L34 60 L34 40 L53 39 L62 34 L60 26 L43 24 L30 33 L3 24 L12 9 Z",
    ),
    (
        "M48 0 L80 0 L80 59 L99 58 L99 81 L80 81 L80 100 L49 100 "
        "L49 81 L1 81 L1 56 Z",
        "M50 29 L49 59 L24 59 Z",
    ),
    (
        "M10 0 L96 0 L92 24 L36 24 L33 40 L56 34 L79 38 L95 52 "
        "L100 73 L91 90 L73 100 L25 100 L7 89 L0 72 L28 64 L39 76 "
        "L59 77 L67 69 L63 60 L50 57 L33 60 L6 52 Z",
    ),
    (
        "M42 0 L94 0 L89 24 L54 24 L38 34 L34 44 L54 38 L79 40 "
        "L94 51 L100 70 L93 87 L74 100 L26 100 L7 86 L0 61 L6 31 L19 11 Z",
        "M43 61 L61 60 L69 67 L67 76 L59 81 L43 80 L35 72 Z",
    ),
    (
        "M3 0 L99 0 L99 23 L79 46 L63 73 L57 100 L20 100 L26 75 "
        "L43 45 L62 24 L34 25 L31 39 L3 37 Z",
    ),
    (
        "M27 0 L74 0 L92 11 L96 29 L83 46 L97 58 L100 76 L91 91 "
        "L74 100 L26 100 L9 91 L0 77 L3 58 L18 45 L6 31 L7 15 Z",
        "M40 21 L60 20 L67 27 L62 36 L43 37 L34 30 Z",
        "M39 60 L61 60 L69 68 L65 77 L54 81 L39 79 L32 71 Z",
    ),
    (
        "M26 0 L71 0 L92 13 L100 38 L94 67 L81 88 L58 100 L7 100 "
        "L12 76 L48 76 L62 67 L65 57 L47 62 L22 60 L6 50 L0 31 "
        "L6 14 Z",
        "M39 21 L57 20 L65 27 L63 36 L55 42 L40 41 L32 34 L33 27 Z",
    ),
)

MONTH = (
    (
        "M54 0 C80 0 95 14 95 38 C95 65 76 99 43 100 C15 100 4 86 4 65 "
        "C4 38 18 5 54 0 Z",
        "M57 16 C43 16 34 35 30 57 C26 74 29 85 39 85 C52 85 63 66 67 45 "
        "C71 28 68 16 57 16 Z",
    ),
    (
        "M53 0 L73 0 L66 31 L53 73 Q51 82 60 85 L84 86 L81 100 "
        "L5 100 L8 86 L23 84 Q30 83 33 74 L48 26 Q36 31 18 31 L19 20 "
        "C35 17 46 9 53 0 Z",
    ),
    (
        "M53 0 C80 0 94 10 94 26 C94 45 67 54 45 67 Q35 73 31 81 "
        "L66 79 Q77 78 84 65 L97 68 L87 100 L3 100 L7 87 "
        "C17 67 33 55 56 37 Q68 28 67 21 Q66 12 53 13 Q43 14 37 22 "
        "Q50 26 44 36 Q40 44 28 44 Q13 43 15 31 C16 15 33 0 53 0 Z",
    ),
    (
        "M50 0 C76 0 93 9 92 24 Q91 40 69 46 Q94 50 94 68 "
        "C94 87 70 100 41 100 C16 100 3 89 4 78 Q5 66 19 66 "
        "Q34 66 32 77 Q31 82 25 84 Q42 92 59 80 Q67 74 66 66 "
        "Q64 54 38 55 L40 42 Q65 39 67 22 Q67 12 52 13 Q42 14 37 20 "
        "Q49 23 46 32 Q41 40 29 39 Q14 38 15 28 C16 14 32 0 50 0 Z",
    ),
    (
        "M61 0 L82 0 L64 59 L75 58 Q83 56 87 49 L97 54 L88 74 L59 75 "
        "L56 84 Q56 88 70 88 L68 100 L17 100 L20 88 Q33 88 36 81 L38 75 "
        "L1 75 L3 62 Q31 39 61 0 Z",
        "M51 33 Q36 51 22 60 L43 60 Z",
    ),
    (
        "M28 0 L81 0 Q89 1 93 0 L89 21 L42 22 L34 41 Q46 35 59 36 "
        "C83 37 95 47 93 64 C91 86 70 100 40 100 C18 100 2 91 3 78 "
        "Q4 66 19 65 Q33 65 33 75 Q32 82 24 85 Q32 91 46 86 "
        "Q64 80 66 65 Q67 52 52 50 Q37 49 24 58 L10 51 Z",
    ),
    (
        "M68 0 C85 0 96 7 96 18 Q96 27 84 30 Q70 32 67 23 Q65 16 72 13 "
        "C55 10 39 26 34 43 Q46 35 62 36 C86 38 97 48 95 66 "
        "C92 86 74 100 45 100 C17 100 4 85 4 63 C4 35 28 0 68 0 Z",
        "M53 50 Q38 50 31 64 C27 77 32 87 43 87 Q57 87 64 72 Q72 50 53 50 Z",
    ),
    (
        "M16 0 L97 0 L95 14 C69 38 53 63 49 87 Q46 100 31 100 "
        "Q14 100 18 86 C25 61 46 41 73 20 L41 22 Q24 23 18 36 L6 34 Z",
    ),
    (
        "M59 0 C86 0 96 12 95 25 Q94 40 73 47 Q95 55 95 69 "
        "C94 88 74 100 43 100 C19 100 3 90 4 74 Q4 55 30 46 "
        "Q13 40 14 28 C15 12 34 0 59 0 Z",
        "M57 13 Q44 13 40 24 Q38 34 57 40 Q70 35 72 26 Q74 13 57 13 Z",
        "M46 55 Q29 62 29 73 Q29 89 46 87 Q64 85 65 73 Q66 62 46 55 Z",
    ),
    (
        "M56 0 C84 0 97 13 97 36 C97 64 74 100 35 100 C18 100 6 94 5 84 "
        "Q3 75 16 71 Q29 67 34 76 Q37 83 29 88 C44 91 61 73 66 57 "
        "Q51 67 35 65 C14 63 5 52 6 36 C8 15 29 0 56 0 Z",
        "M56 13 Q40 13 35 32 Q29 50 44 51 Q59 52 67 37 C73 24 68 13 56 13 Z",
    ),
)

WEATHER = {
    "sunny": (
        "M50 26 C64 26 75 36 75 50 C75 64 63 75 49 75 "
        "C35 75 25 63 25 50 C25 36 36 26 50 26 Z "
        "M40 20 L52 3 L61 21 Z M67 24 L87 16 L81 37 Z "
        "M80 41 L98 51 L80 61 Z M77 67 L85 87 L65 80 Z "
        "M60 81 L49 98 L40 81 Z M34 78 L14 86 L20 66 Z "
        "M19 60 L2 48 L20 39 Z M23 33 L16 13 L36 22 Z"
    ),
    "cloudy": (
        "M23 77 C12 76 6 69 6 59 C6 48 17 40 28 41 "
        "C30 29 41 20 53 20 C66 20 77 29 79 40 "
        "C89 39 96 47 96 57 C96 67 89 74 80 75 L63 78 L23 77 Z"
    ),
    "rain": (
        "M23 63 C12 63 6 55 6 47 C6 37 15 30 26 30 "
        "C30 19 40 12 52 12 C63 12 73 18 77 29 "
        "C88 28 96 36 96 46 C96 55 89 62 79 63 Z "
        "M28 70 L39 70 L28 89 L17 90 Z M50 70 L61 70 L50 89 L39 90 Z "
        "M72 70 L83 70 L72 89 L61 90 Z"
    ),
    "night": (
        "M51 8 C38 19 35 36 41 50 C49 69 70 76 88 66 "
        "C81 84 64 94 46 91 C23 88 8 69 10 47 C11 27 27 10 51 8 Z "
        "M74 16 L79 27 L92 28 L82 36 L85 49 L74 42 "
        "L63 49 L66 36 L56 28 L69 27 Z"
    ),
}

PATH_TOKEN = re.compile(r"[MLQCZ]|-?\d+")


def number(value):
    return f"{value:.2f}".rstrip("0").rstrip(".")


def skew_contour(contour, width, top, scale_x, scale_y):
    """Fit a contour to its cell and rake it 6 degrees before adding strokes."""
    coordinates = iter(PATH_TOKEN.findall(contour))
    path = []
    for token in coordinates:
        if token in "MLQCZ":
            path.append(token)
        else:
            x = int(token)
            y = int(next(coordinates))
            path.extend((
                number(width / 2 + (x - 50) * scale_x + (50 - y) * scale_y * 0.105),
                number(top + y * scale_y),
            ))
    return " ".join(path)


def svg(width, height, paths):
    return (
        f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {width} {height}'>\n"
        + "\n".join(paths)
        + "\n</svg>\n"
    )


def sticker(width, height, silhouette, *counters):
    black_edge = height * 0.06
    white_edge = height * 0.08
    face = " ".join((silhouette, *counters))
    return svg(width, height, [
        f"<path d='{silhouette}' fill='#fff' stroke='#fff' "
        f"stroke-width='{number(2 * (black_edge + white_edge))}' stroke-linejoin='round'/>",
        f"<path d='{silhouette}' fill='#000' stroke='#000' "
        f"stroke-width='{number(2 * black_edge)}' stroke-linejoin='round'/>",
        f"<path d='{face}' fill='#fff' fill-rule='evenodd'/>",
    ])


def draw_glyphs():
    glyphs = {}
    for prefix, shapes, width, height, top, scale_x, scale_y in (
        ("day", DAY, 100, 140, 20, 0.50, 1),
        ("mon", MONTH, 80, 110, 16, 0.40, 0.78),
    ):
        for digit, contours in enumerate(shapes):
            fitted = [skew_contour(c, width, top, scale_x, scale_y) for c in contours]
            glyphs[f"{prefix}-{digit}"] = sticker(width, height, *fitted)
    glyphs["slash"] = sticker(70, 140, "M20 100 L42 75 L50 79 L28 106 Z")
    for name, contour in WEATHER.items():
        glyphs[f"wx-{name}"] = svg(100, 100, [f"<path d='{contour}' fill='#000'/>"])
    return glyphs


def date_sample(month, day):
    parts = [
        *(f"mon-{digit}" for digit in month),
        "slash",
        *(f"day-{digit}" for digit in day),
    ]
    pieces = "".join(
        f'<span class="glyph {name.partition("-")[0]}" '
        f'style="--glyph: var(--p5-{name})"></span>'
        for name in parts
    )
    return f'<div class="date" role="img" aria-label="{month}/{day}">{pieces}</div>'


def preview_card(color):
    dates = "\n          ".join((date_sample("12", "22"), date_sample("9", "11")))
    return f'''    <section class="card {color.lower()}">
      <h2>{color}</h2>
      <div class="samples">
        <div class="large">
          {dates}
        </div>
        <div class="small">
          <h3>28 px day digits</h3>
          {dates}
        </div>
      </div>
    </section>'''


def preview_html():
    return f'''<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Calendar glyphs</title>
<link rel="stylesheet" href="glyphs.css">
<style>
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    background: #f2efeb;
    color: #181616;
    font-family: system-ui, sans-serif;
  }}
  main {{ max-width: 1080px; margin: auto; padding: 32px 16px; }}
  h1 {{ margin: 0 0 24px; font-size: clamp(1.75rem, 5vw, 2.5rem); }}
  .cards {{ display: grid; gap: 16px; }}
  @media (min-width: 700px) {{
    .cards {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
  }}
  .card {{ padding: 20px 16px; color: white; }}
  .black {{ background: #000; }}
  .red {{ background: #c9192c; }}
  h2, h3 {{ margin: 0; font-size: .875rem; font-weight: 600; }}
  .samples {{ container-type: inline-size; }}
  .large {{
    --day-height: min(140px, 30cqi);
    display: grid;
    justify-items: center;
    gap: 12px;
    padding: 16px 0 24px;
  }}
  .small {{
    --day-height: 28px;
    border-top: 1px solid rgb(255 255 255 / 40%);
    padding-top: 16px;
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    align-items: center;
  }}
  .small h3 {{ margin-right: auto; }}
  .date {{ display: flex; align-items: end; }}
  .glyph {{
    display: block;
    height: var(--day-height);
    background: var(--glyph) center / contain no-repeat;
  }}
  .day {{ aspect-ratio: 100 / 140; }}
  .mon {{ height: calc(var(--day-height) * 11 / 14); aspect-ratio: 80 / 110; }}
  .slash {{ aspect-ratio: 70 / 140; }}
</style>
<main>
  <h1>Calendar glyphs</h1>
  <div class="cards">
{preview_card("Black")}
{preview_card("Red")}
  </div>
</main>
</html>
'''


def main():
    glyphs = draw_glyphs()
    properties = []
    files = {}
    for name, markup in glyphs.items():
        files[f"{name}.svg"] = markup
        properties.append(f'  --p5-{name}: url("data:image/svg+xml,{quote(markup, safe="")}");')
    files["glyphs.css"] = ":root {\n" + "\n".join(properties) + "\n}\n"
    files["preview.html"] = preview_html()

    for name, contents in files.items():
        path = OUTPUT / name
        path.write_bytes(contents.encode("utf-8"))
        print(f"{name}: {path.stat().st_size} bytes")
    print(f"{Path(__file__).name}: {Path(__file__).stat().st_size} bytes")


if __name__ == "__main__":
    main()
