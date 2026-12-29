# Persona 5 Royal — Spicetify Theme

> [!WARNING]
> **Still in development.** Expect bugs and things that change between updates. Found one? [Open an issue](https://github.com/mfayaadh/spicetify-persona5/issues) with a screenshot.

[Bahasa Indonesia](README.id.md)

![Persona 5 Royal theme preview](preview.png)

An unofficial **Persona 5 Royal** theme for Spotify, built with [Spicetify](https://spicetify.app). Red, black and white, cut out and pasted together like a calling card.

> **Test build.** This version is shared privately for testing. Please send feedback (screenshots help) to the person who gave it to you.

## Features

- **Battle-menu library.** Every playlist is a black tag with a white rim, tilted a little. The one under the pointer gets a red shard, a gold first letter and a white pointer.
- **Weakness hit on play.** Press play or skip, and the song title and artist tear in like a P5 weakness hit while the screen behind dims. Pause, and you get a **HOLD UP!**
- **Calling-card main view.** Section titles are ransom notes in speech balloons. Cards are photos pasted on at an angle with black name tags. Track lists sit on solid black slabs, so they stay easy to read.
- **Confidant panels.** The right sidebar's sections are profile boxes with a thick red frame. The album art is an Arcana card under the player.
- **P5 calendar.** Shows the date, time of day and weather. Click it to change the scene.
- **Eight scenes:** Royal, Tokyo Skyline, Shibuya Crossing, Phantom Billboards, Phantom, Mementos, Velvet Room and Calling Card.
- **Settings:** profile menu → **Persona 5 Royal**. Options: Album colors, Animations, Song cut-in and Page transition. Animations off keeps the look but stops the motion.

## Install

**Marketplace (easiest):** in Spotify open **Marketplace** → **Themes**, search **Persona 5 Royal**, then **Install**. You need [Spicetify](https://spicetify.app) with the [Marketplace](https://github.com/spicetify/marketplace) first.

## Install (from the test zip)

You need Spotify from spotify.com (the Microsoft Store version can't be themed) and [Spicetify](https://spicetify.app).

1. **Install Spicetify** if you don't have it yet.
   - Windows, in PowerShell:
     ```powershell
     iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
     ```
   - macOS / Linux:
     ```sh
     curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
     ```
2. **Unzip** `spicetify-persona5-test.zip` anywhere.
3. **Run the installer** from the unzipped folder.
   - Windows: open PowerShell in that folder and run:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\install.ps1
     ```
   - macOS / Linux:
     ```sh
     ./install.sh
     ```
4. Spotify restarts with the theme.

## Go back to your old theme

```sh
spicetify config current_theme <your old theme>
spicetify apply
```

If you used the Marketplace, your old theme is `marketplace`. To remove theming completely, run `spicetify restore`.

## Credits

- Persona 5 Royal © ATLUS / SEGA. This is an unofficial fan project, not affiliated with or endorsed by ATLUS or SEGA.
- Shibuya Crossing background: fan art signed "nono.".
- Fonts: Anton, Abril Fatface, Bowlby One and Barlow Condensed (SIL Open Font License) and Special Elite (Apache License 2.0), loaded from Google Fonts.
- Stars, torn edges, patterns, the calendar and the cut-in are drawn by the scripts in `tools/`.

## For developers

`Persona5/user.css` is generated, so don't edit it by hand. Edit `tools/build/user.tpl.css`, then run:

```sh
python3 tools/build/build.py
```

See `tools/art/README.md` for the artwork generators.
