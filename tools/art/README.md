# Theme artwork generators

Everything the theme draws is made by these scripts (Python 3, standard library only).
Each script writes its output into the folder it is run from. Copy the result into
`tools/build/` (`vars.css`, `pattern/*.svg`, `glyphs.css`) and run
`python3 tools/build/build.py`, which writes `Persona5/user.css`.

| Script | Makes | CSS variables |
| --- | --- | --- |
| `pattern.py` | the four angular P5 pattern tiles (Phantom, Mementos, Velvet, Card) as SVG files | `--p5-pat-phantom`, `--p5-pat-mementos`, `--p5-pat-velvet`, `--p5-pat-card` (percent-encode each SVG as a data URI) |
| `shapes.py` | sticker stars, jagged and torn edges, the concentric-star pattern and the cut-in rip masks | written to `vars.css` (`--p5-star-*`, `--p5-jag-*`, `--p5-torn*`, `--p5-pat-stars`, `--p5-rip-*`). Its own `--p5-pat-*` lines are an older draft; `pattern.py` replaces them |
| `calendar_glyphs.py` | the calendar's weather icons (it also draws digit glyphs, which the theme no longer uses: the date is drawn as SVG text by `theme.js`) | written to `glyphs.css`; only the `--p5-wx-*` lines go into `user.css` |

The random shapes use fixed seeds, so running a script again gives the same result.
