// Persona 5 Royal — Spicetify theme script ("Take Your Heart")
// - Scenes: Phantom, Mementos, Velvet Room, Calling Card (drawn in CSS/SVG),
//   Tokyo Skyline and Shibuya Crossing (in-game stills in assets/)
//   Click the calendar to cycle them, or pick one in Profile menu > Persona 5 Royal
// - Panel shapes: the library is a pause menu, the main view a comic panel,
//   the right sidebar Joker's phone (decor sits behind each panel in its grid area)
// - Injects the P5 calendar (date, weekday, time of day, weather)
// - Player bar: artist tag, Confidant card for the track, splash on song change
// - Page changes: a slash transition and the new page swings in
// - Album colors: the accent follows the current track's cover

(function persona5(paletteApplied = false) {
  if (window.__persona5Loaded) return; // never initialise twice

  // Keep this in sync with color.ini [royal]. Apply before waiting for Spotify's UI.
  const ROYAL = {
    text: "FBF7F0",
    subtext: "C9C2B8",
    main: "0B0A0C",
    "main-elevated": "19161A",
    highlight: "2A2226",
    "highlight-elevated": "3A2E33",
    sidebar: "0B0A0C",
    player: "0B0A0C",
    card: "19161A",
    shadow: "000000",
    "selected-row": "FF1F35",
    button: "E3001B",
    "button-active": "FF1F35",
    "button-disabled": "5C000B",
    "tab-active": "2A2226",
    notification: "E3001B",
    "notification-error": "FFE100",
    misc: "5C000B",
  };
  const root = document.documentElement;
  if (root && !paletteApplied) {
    for (const [role, hex] of Object.entries(ROYAL)) setSpiceColor(role, hexToRgb(hex));
    setOnAccent(hexToRgb(ROYAL.button));
    paletteApplied = true;
  }

  const ready =
    window.Spicetify &&
    Spicetify.Platform &&
    Spicetify.Platform.History &&
    Spicetify.Player?.addEventListener &&
    document.querySelector(".Root__main-view");
  if (!ready) {
    setTimeout(() => persona5(paletteApplied), 300);
    return;
  }
  window.__persona5Loaded = true;

  document.body.classList.add("p5-royal");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hexToRgb(hex) {
    return hex.match(/../g).map((channel) => parseInt(channel, 16));
  }

  function setSpiceColor(role, rgb) {
    const hex = rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("");
    root.style.setProperty(`--spice-${role}`, `#${hex}`, "important");
    root.style.setProperty(`--spice-rgb-${role}`, rgb.join(", "), "important");
  }

  function luminance(rgb) {
    const [r, g, b] = rgb.map((value) => {
      const s = value / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Text on accent fills: white on dark accents, ink on light ones.
  function setOnAccent(rgb) {
    const light = luminance(rgb) > 0.3;
    root.style.setProperty("--p5-on-accent", light ? "#0b0a0c" : "#fbf7f0");
    root.style.setProperty("--p5-on-accent-shadow", light ? "#fbf7f0" : "#0b0a0c");
  }

  // ---------- Album colors ----------
  const ALBUM_COLORS_KEY = "persona5:album-colors";
  const ACCENT_ROLES = ["button", "button-active", "selected-row", "notification"];
  const albumAccents = new Map();
  let albumColorsOn = false;
  let accentRequest = 0;
  let requestedAccentUri = null;
  try { albumColorsOn = localStorage.getItem(ALBUM_COLORS_KEY) === "on"; } catch (_) {}

  // The accent is used for fills, outlines and some text on the near-black
  // panels: keep it at least 3:1 against them.
  const minAccentLuminance = 3 * (luminance(hexToRgb(ROYAL.main)) + 0.05) - 0.05;

  function readableAccent(hex) {
    if (typeof hex !== "string" || !/^#?[\da-f]{6}$/i.test(hex)) return null;
    const rgb = hexToRgb(hex.replace(/^#/, ""));
    const min = Math.min(...rgb);
    const max = Math.max(...rgb);
    const chroma = (max - min) / 255;
    if (chroma < 0.04) return null;
    let lightness = (min + max) / (2 * 255);
    const saturation = chroma / (1 - Math.abs(2 * lightness - 1));
    if (saturation < 0.18) return null;

    // Raise HSL lightness, keeping hue and saturation fixed. Check the rounded RGB output.
    let accent = rgb;
    while (luminance(accent) < minAccentLuminance) {
      lightness = Math.min(1, lightness + 0.01);
      const lighterChroma = saturation * (1 - Math.abs(2 * lightness - 1));
      accent = rgb.map((channel) => Math.round(255 *
        (lightness + lighterChroma * ((channel - min) / (max - min) - 0.5))));
    }
    return accent;
  }

  function dominantCoverColor(pixels) {
    const bins = 36;
    const histogram = new Float64Array(bins);
    const samples = [];
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const alpha = pixels[i + 3];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = max - min;
      if (!alpha || max < 48 || max + min > 440 || chroma < 32) continue;

      let hue;
      if (max === r) hue = (g - b) / chroma;
      else if (max === g) hue = 2 + (b - r) / chroma;
      else hue = 4 + (r - g) / chroma;
      const bin = (Math.round(hue * bins / 6) + bins) % bins;
      const weight = (chroma / 255) ** 2 * alpha / 255;
      histogram[bin] += weight;
      samples.push({ i, bin, chroma, weight });
    }

    // Smooth across 20° on either side, wrapping at 360°.
    let winner = 0;
    let bestScore = 0;
    for (let bin = 0; bin < bins; bin++) {
      let score = 0;
      for (let offset = -2; offset <= 2; offset++) {
        score += histogram[(bin + offset + bins) % bins] * (1 - Math.abs(offset) / 3);
      }
      if (score > bestScore) {
        bestScore = score;
        winner = bin;
      }
    }
    // Small or muted colours still count; below this it's only JPEG noise on a greyscale cover.
    if (bestScore <= pixels.length / 4 * 0.0015) return null;

    const winningSamples = samples.filter(({ bin }) => {
      const distance = Math.abs(bin - winner);
      return Math.min(distance, bins - distance) <= 2;
    });
    // Average the vivid shades in the winning hue range.
    const minChroma = winningSamples.reduce((max, sample) => Math.max(max, sample.chroma), 0) * 0.7;
    const rgb = [0, 0, 0];
    let total = 0;
    for (const { i, chroma, weight } of winningSamples) {
      if (chroma < minChroma) continue;
      for (let channel = 0; channel < 3; channel++) rgb[channel] += pixels[i + channel] * weight;
      total += weight;
    }
    return rgb.map((sum) => Math.round(sum / total).toString(16).padStart(2, "0")).join("");
  }

  // Black, white and grey covers: light grey for dark art, up to near-white for white art.
  function neutralAccent(pixels) {
    let total = 0;
    for (let i = 0; i < pixels.length; i += 4) total += pixels[i] + pixels[i + 1] + pixels[i + 2];
    const grey = Math.round(156 + 84 * total / (pixels.length / 4 * 765));
    return [grey, grey, grey];
  }

  async function readCoverPixels(url) {
    if (!url) return null;
    try {
      const image = new Image();
      image.crossOrigin = "anonymous";
      const loaded = await new Promise((resolve) => {
        const finish = (ok) => {
          clearTimeout(timeout);
          image.onload = image.onerror = null;
          resolve(ok);
        };
        const timeout = setTimeout(() => finish(false), 3000);
        image.onload = () => finish(true);
        image.onerror = () => finish(false);
        image.src = url;
      });
      if (!loaded) return null;

      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const context = canvas.getContext("2d");
      if (!context) return null;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    } catch (_) { return null; }
  }

  async function extractAlbumAccent(track) {
    const pixels = await readCoverPixels(track.img);
    if (pixels) {
      return { accent: readableAccent(dominantCoverColor(pixels)) || neutralAccent(pixels), fromCover: true };
    }
    return { accent: await extractPresetAccent(track.uri), fromCover: false };
  }

  async function extractPresetAccent(uri) {
    try {
      if (typeof Spicetify.colorExtractor === "function") {
        const colors = await Spicetify.colorExtractor(uri);
        for (const name of ["VIBRANT", "LIGHT_VIBRANT", "PROMINENT"]) {
          const accent = readableAccent(colors?.[name]);
          if (accent) return accent;
        }
      }
    } catch (_) {}

    // Some Spotify builds only expose the album color through the track entity.
    try {
      const graphql = Spicetify.GraphQL;
      const definition = graphql?.Definitions?.fetchExtractedColorForTrackEntity;
      if (!definition || typeof graphql.Request !== "function") return null;
      const response = await graphql.Request(definition, { uri });
      const coverArt = response?.data?.trackUnion?.albumOfTrack?.coverArt;
      return readableAccent(coverArt?.extractedColors?.colorDark?.hex);
    } catch (_) { return null; }
  }

  async function updateAlbumAccent(track, animate = true) {
    const request = ++accentRequest;
    const uri = track?.uri || null;
    requestedAccentUri = uri;
    let accent = null;
    if (albumColorsOn && uri) {
      const cacheKey = track.albumUri || uri;
      const result = albumAccents.get(cacheKey) || await extractAlbumAccent(track);
      if (request !== accentRequest || uri !== trackInfo()?.uri) return;
      if (result.fromCover) albumAccents.set(cacheKey, result);
      accent = result.accent;
    }
    root.classList.toggle("p5-animate-accent", albumColorsOn && animate);
    const base = accent || hexToRgb(ROYAL.button);
    const active = accent ? accent.map((channel) => Math.round(channel + (255 - channel) * 0.16)) : hexToRgb(ROYAL["button-active"]);
    for (const role of ACCENT_ROLES) {
      setSpiceColor(role, role === "button" || role === "notification" ? base : active);
    }
    setOnAccent(base);
  }

  // ---------- What's new ----------
  const THEME_VERSION = "1.0.0";
  const SEEN_VERSION_KEY = "persona5:seen-version";
  const CHANGELOG = [
    {
      version: "1.0.0",
      date: "2026-12-29",
      changes: [
        "Persona 5 Royal for Spotify: a phantom-thief collage of torn paper, ransom letters and stickers.",
        "Your library is the battle menu: every playlist a tilted black tag with a red shard when picked.",
        "Press play, or let a new song start, and it tears in like a weakness hit. Pause, and you get a HOLD UP!",
        "Eight scenes: Royal, Tokyo Skyline, Shibuya Crossing, Phantom Billboards, Phantom, Mementos, Velvet Room and Calling Card. Click the calendar to switch.",
        "Profile menu > Persona 5 Royal: Album colors, Animations, Song cut-in and Page transition.",
      ],
    },
  ];

  function isNewerVersion(version, seen) {
    const previous = seen.split(".").map(Number);
    const parts = version.split(".").map(Number);
    const firstDifference = parts.findIndex((part, i) => part !== previous[i]);
    return firstDifference >= 0 && parts[firstDifference] > previous[firstDifference];
  }

  // Ransom-note letters for our own labels (never for Spotify's React text).
  // Each letter is its own box (CSS varies font, colour and angle) and carries
  // its index, so CSS can drop the letters in one after another.
  function ransom(text, max = 60) {
    const chars = [...text];
    const shown = chars.length > max ? chars.slice(0, max - 1).concat("…") : chars;
    const wrap = document.createElement("span");
    wrap.className = "p5-ransom";
    wrap.setAttribute("aria-label", text);
    shown.forEach((ch, i) => {
      const letter = document.createElement("i");
      letter.setAttribute("aria-hidden", "true");
      letter.style.setProperty("--i", i);
      if (ch === " ") {
        letter.className = "p5-sp";
        letter.textContent = " ";
      } else {
        // the game mixes cases: lower-case roughly every third letter
        letter.textContent = (i * 7 + chars.length) % 3 === 1 ? ch.toLowerCase() : ch.toUpperCase();
      }
      wrap.appendChild(letter);
    });
    return wrap;
  }

  function showChangelog(releases = CHANGELOG.slice(0, 3), markSeen = false) {
    if (!releases.length || document.getElementById("p5-whats-new")) return;
    const dialog = document.createElement("dialog");
    dialog.id = "p5-whats-new";
    dialog.setAttribute("aria-labelledby", "p5-whats-new-title");
    dialog.innerHTML =
      '<header><p class="p5-wn-kicker"></p><h2 id="p5-whats-new-title"></h2></header>' +
      '<div class="p5-releases"></div><button type="button" autofocus>Got it</button>';
    dialog.querySelector(".p5-wn-kicker").appendChild(ransom("What's new"));
    dialog.querySelector("h2").textContent = `Persona 5 Royal — v${THEME_VERSION}`;
    const content = dialog.querySelector(".p5-releases");
    for (const { version, date, changes } of releases) {
      const heading = document.createElement("h3");
      heading.textContent = `v${version} · ${date}`;
      const list = document.createElement("ul");
      for (const change of changes) {
        const bullet = document.createElement("li");
        bullet.textContent = change;
        list.appendChild(bullet);
      }
      content.append(heading, list);
    }
    function dismiss() {
      dialog.close();
      dialog.remove();
      if (markSeen) {
        try { localStorage.setItem(SEEN_VERSION_KEY, THEME_VERSION); } catch (_) {}
      }
    }
    dialog.querySelector("button").addEventListener("click", dismiss);
    dialog.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" && e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    });
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      dismiss();
    });
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  let seenVersion = null;
  try { seenVersion = localStorage.getItem(SEEN_VERSION_KEY); } catch (_) {}
  if (seenVersion !== THEME_VERSION) {
    const releases = /^\d+\.\d+\.\d+$/.test(seenVersion)
      ? CHANGELOG.filter(({ version }) => isNewerVersion(version, seenVersion)).slice(0, 3)
      : CHANGELOG.slice(0, 1);
    showChangelog(releases, true);
  }

  // ---------- Scenes (drawn in user.css, no image files) ----------
  const SCENES = [
    { key: "royal", label: "Royal" },
    { key: "tokyo", label: "Tokyo Skyline" },
    { key: "shibuya", label: "Shibuya Crossing" },
    { key: "billboard", label: "Phantom Billboards" },
    { key: "phantom", label: "Phantom" },
    { key: "mementos", label: "Mementos" },
    { key: "velvet", label: "Velvet Room" },
    { key: "card", label: "Calling Card" },
  ];

  // Tokyo and Shibuya are images in assets/. A CLI install copies them next to
  // user.css; a Marketplace install only injects user.css, so fall back to the
  // copies on GitHub Pages.
  const REMOTE_ASSETS = "https://mfayaadh.github.io/spicetify-persona5/Persona5/assets/";
  const probe = new Image();
  probe.onerror = () => {
    for (const k of ["tokyo", "shibuya", "billboard"]) {
      root.style.setProperty(`--p5-img-${k}`, `url("${REMOTE_ASSETS}p5-bg-${k}.jpg")`);
    }
  };
  probe.src = "p5-bg-tokyo.jpg";
  const SCENE_KEY = "persona5:scene";
  const BG_KEY = "persona5:background";
  const TR_KEY = "persona5:transition";
  const WIPE_KEY = "persona5:wipe";
  const MOTION_KEY = "persona5:motion";
  let scene = "royal";
  let bgOn = true;
  let trOn = true;
  let wipeOn = true;
  let motionOn = true;
  try {
    const saved = localStorage.getItem(SCENE_KEY);
    if (SCENES.some((s) => s.key === saved)) scene = saved;
    bgOn = localStorage.getItem(BG_KEY) !== "off";
    trOn = localStorage.getItem(TR_KEY) !== "off";
    wipeOn = localStorage.getItem(WIPE_KEY) !== "off";
    motionOn = localStorage.getItem(MOTION_KEY) !== "off";
  } catch (_) {}
  document.body.classList.toggle("p5-still", !motionOn);
  const menuItems = {};

  function notify(msg) {
    if (Spicetify.showNotification) Spicetify.showNotification(msg);
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (_) {}
  }

  function refreshMenu() {
    for (const s of SCENES) if (menuItems[s.key]) menuItems[s.key].setState(bgOn && s.key === scene);
    if (menuItems.__off) menuItems.__off.setState(!bgOn);
  }

  function setScene(key, showNote, enabled = true) {
    const body = document.body.classList;
    SCENES.forEach((s) => body.remove(`p5-scene-${s.key}`));
    body.add(`p5-scene-${key}`);
    body.toggle("p5-bg", enabled);
    scene = key;
    bgOn = enabled;
    save(SCENE_KEY, key);
    save(BG_KEY, bgOn ? "on" : "off");
    refreshMenu();
    if (showNote) {
      notify(`Scene — ${SCENES.find((s) => s.key === key).label}`);
      if (!reduceMotion) { try { restart(cal, "p5-flip"); } catch (_) {} }
    }
  }

  function setBackgroundOff() {
    document.body.classList.remove("p5-bg");
    bgOn = false;
    save(BG_KEY, "off");
    refreshMenu();
    notify("Scene OFF");
  }

  function nextScene() {
    if (!document.body.classList.contains("p5-bg")) return setScene(scene, true);
    const i = SCENES.findIndex((s) => s.key === scene);
    setScene(SCENES[(i + 1) % SCENES.length].key, true);
  }

  setScene(scene, false, bgOn);

  // Profile menu (avatar, top right) > Persona 5 Royal
  if (Spicetify.Menu && Spicetify.Menu.SubMenu) {
    for (const { key, label } of SCENES) {
      menuItems[key] = new Spicetify.Menu.Item(label, false, () => setScene(key, true));
    }
    menuItems.__off = new Spicetify.Menu.Item("Background off", false, setBackgroundOff);
    menuItems.__motion = new Spicetify.Menu.Item("Animations", motionOn, () => {
      motionOn = !motionOn;
      save(MOTION_KEY, motionOn ? "on" : "off");
      menuItems.__motion.setState(motionOn);
      document.body.classList.toggle("p5-still", !motionOn);
      notify(`Animations ${motionOn ? "ON" : "OFF"}`);
    });
    menuItems.__tr = new Spicetify.Menu.Item("Song cut-in", trOn, () => {
      trOn = !trOn;
      save(TR_KEY, trOn ? "on" : "off");
      menuItems.__tr.setState(trOn);
      notify(`Song cut-in ${trOn ? "ON" : "OFF"}`);
    });
    menuItems.__wipe = new Spicetify.Menu.Item("Page transition", wipeOn, () => {
      wipeOn = !wipeOn;
      save(WIPE_KEY, wipeOn ? "on" : "off");
      menuItems.__wipe.setState(wipeOn);
      notify(`Page transition ${wipeOn ? "ON" : "OFF"}`);
    });
    menuItems.__album = new Spicetify.Menu.Item("Album colors", albumColorsOn, () => {
      albumColorsOn = !albumColorsOn;
      save(ALBUM_COLORS_KEY, albumColorsOn ? "on" : "off");
      menuItems.__album.setState(albumColorsOn);
      updateAlbumAccent(trackInfo());
    });
    menuItems.__notes = new Spicetify.Menu.Item("What's new", false, () => showChangelog());
    const items = SCENES.map(({ key }) => menuItems[key]);
    items.push(menuItems.__off, menuItems.__motion, menuItems.__tr, menuItems.__wipe, menuItems.__album, menuItems.__notes);
    new Spicetify.Menu.SubMenu("Persona 5 Royal", items).register();
    refreshMenu();
  }

  // ---------- Calendar ----------
  // Like the in-game date: weekday in the game's mixed case, plus its kanji.
  const DAYS = ["SUNDaY", "MoNDaY", "TUESDaY", "WEDNESDaY", "THURSDaY", "FRiDaY", "SATURDaY"];
  const KANJI = ["日", "月", "火", "水", "木", "金", "土"];
  // icon = the --p5-wx-* glyph drawn for the theme (user.css)
  const WEATHER = [
    { name: "Sunny", icon: "sunny" },
    { name: "Cloudy", icon: "cloudy" },
    { name: "Rain", icon: "rain" },
    { name: "Clear night", icon: "night" },
  ];

  function timeOfDay(h) {
    if (h >= 5 && h < 8) return "Early Morning";
    if (h >= 8 && h < 11) return "Morning";
    if (h >= 11 && h < 13) return "Lunchtime";
    if (h >= 13 && h < 15) return "Afternoon";
    if (h >= 15 && h < 18) return "After School";
    if (h >= 18 && h < 23) return "Evening";
    return "Late Night";
  }

  // Same weather all day, different per date (deterministic hash).
  function weatherFor(d) {
    let x = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
    x = ((x * 2654435761) >>> 0) % 100;
    const night = d.getHours() >= 18 || d.getHours() < 5;
    if (x < 50) return night ? WEATHER[3] : WEATHER[0];
    if (x < 78) return WEATHER[1];
    return WEATHER[2];
  }

  const cal = document.createElement("button");
  cal.id = "p5-calendar";
  cal.type = "button";

  // The in-game date, drawn as one SVG in three passes like a sticker:
  // a thick white edge, a black edge, then the white letters. The month is a
  // small curly serif, the day big and condensed with each digit tilted its
  // own way, and every letter of the weekday is sized and turned on its own.
  const SVGNS = "http://www.w3.org/2000/svg";
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  let measureCtx = null;
  function textWidth(ch, size, font) {
    measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
    measureCtx.font = `${size}px ${font}`;
    return measureCtx.measureText(ch).width;
  }
  // small deterministic jitter so each weekday always looks the same
  const jitter = (i, k, span) => ((((i + 1) * 2654435761 + k * 40503) >>> 0) % 1000 / 1000 - 0.5) * span;

  function weekdayLetters(word, kanji) {
    let x = 0;
    const letters = [...word].map((ch, i) => {
      const lower = ch !== ch.toUpperCase();
      const size = (lower ? 84 : 76) + jitter(i, 1, 16);
      const sx = (lower ? 0.86 : 0.74) + jitter(i, 2, 0.12);
      const rot = jitter(i, 3, 11);
      const dy = jitter(i, 4, 14) + (lower ? 6 : 0);
      const w = textWidth(ch, size, "Anton") * sx;
      const out = `<text transform="translate(${(x + w / 2).toFixed(1)} ${dy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sx.toFixed(2)} 1)" font-size="${size.toFixed(1)}">${esc(ch)}</text>`;
      x += w - 1;
      return out;
    }).join("");
    const k = `<text class="p5-c-kanji" transform="translate(${(x + 30).toFixed(1)} -6) rotate(4)" font-size="50" font-family="'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif" font-weight="900">${kanji}</text>`;
    return letters + k;
  }

  function calendarSVG(now, tod, wx) {
    const m = now.getMonth() + 1, d = now.getDate(), wd = now.getDay();
    const two = d >= 10;
    // month: Didone serif, sheared and turned like the game's
    const month = `<g class="p5-c-mon" transform="translate(${m >= 10 ? 92 : 110} 232) rotate(5) skewX(-9)"><text font-family="'Abril Fatface', serif" font-size="124" text-anchor="middle" dominant-baseline="central" letter-spacing="-6">${m}</text></g>`;
    // day: condensed, the tens digit leaning left and the ones digit right and higher
    const digits = String(d).split("");
    const day = `<g class="p5-c-day" font-family="Anton, Impact, sans-serif" font-size="160" text-anchor="middle" dominant-baseline="central">` +
      (two
        ? `<text transform="translate(222 214) rotate(-5.6) scale(1.12 1)">${digits[0]}</text><text transform="translate(318 198) rotate(3.6) scale(1.12 1)">${digits[1]}</text>`
        : `<text transform="translate(236 210) rotate(3.6) scale(1.12 1)">${digits[0]}</text>`) +
      `</g>`;
    const slash = `<polygon class="p5-c-slash" points="140,300 178,190 190,193 152,303"/>`;
    const week = `<g class="p5-c-week" transform="translate(${two ? 176 : 160} 318) rotate(-10)" font-family="Anton, Impact, sans-serif" text-anchor="middle" dominant-baseline="central">${weekdayLetters(DAYS[wd], KANJI[wd])}</g>`;
    // one line, squeezed narrower the longer it is
    const squeeze = Math.min(0.72, 6.5 / tod.length);
    const time = `<g class="p5-c-time" transform="translate(166 352) rotate(-13)" font-family="Anton, Impact, sans-serif" font-size="52" text-anchor="end">` +
      `<text transform="scale(${squeeze.toFixed(2)} 1)" y="6">${esc(tod)}</text></g>`;
    // black blob that joins month, slash and day into one sticker
    const backing = `<polygon points="${m >= 10 ? 40 : 70},200 ${two ? 360 : 280},${two ? 150 : 160} ${two ? 372 : 292},270 200,300 ${m >= 10 ? 52 : 80},296"/>`;
    const wxX = two ? 362 : 290;
    const weather = `<g class="p5-c-wx" transform="translate(${wxX} 176) rotate(-20)"><rect class="p5-c-wxbox" x="0" y="0" width="92" height="92"/>` +
      (wx ? `<image href="${esc(wx)}" x="10" y="10" width="72" height="72"/>` : "") + `</g>`;
    const art = month + day + week + time;
    const tone = wd === 0 ? "p5-c-sun" : wd === 6 ? "p5-c-sat" : "";
    return `<svg xmlns="${SVGNS}" class="p5-cal-svg ${tone}" viewBox="10 70 470 330" aria-hidden="true">` +
      `<g class="p5-c-edge-w">${backing}${slash}${art}</g>` +
      weather +
      `<g class="p5-c-edge-k">${backing}${art}</g>` +
      `<g class="p5-c-face">${art.replace(/class="p5-c-(\w+)"/g, 'class="p5-c-$1 p5-c-f-$1"')}${slash}</g>` +
      `</svg>`;
  }

  // the weather glyphs live in user.css as --p5-wx-* data URIs
  function weatherURI(icon) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--p5-wx-${icon}`);
    const m = v.match(/url\(\s*["']?(.*?)["']?\s*\)\s*$/s);
    return m ? m[1] : "";
  }
  cal.addEventListener("click", nextScene);

  function mountCalendar() {
    if (document.getElementById("p5-calendar")) return;
    // Right side of the top bar, left of the bell / friends / avatar buttons.
    const right = document.querySelector(".main-globalNav-contentRight");
    if (right) {
      cal.classList.remove("p5-floating");
      right.prepend(cal);
    } else {
      cal.classList.add("p5-floating");
      document.body.appendChild(cal);
    }
  }

  function updateCalendar() {
    const now = new Date();
    const day = now.getDay();
    const w = weatherFor(now);
    const tod = timeOfDay(now.getHours());
    const key = `${now.toDateString()}|${tod}|${w.icon}`;
    if (cal.dataset.key !== key) {
      const fresh = cal.dataset.key && cal.dataset.key.split("|")[0] !== now.toDateString();
      cal.dataset.key = key;
      cal.innerHTML = calendarSVG(now, tod, weatherURI(w.icon));
      if (fresh) restart(cal, "p5-flip");
    }
    cal.title = `${w.name} — ${timeOfDay(now.getHours())}\nClick to change the scene`;
    cal.setAttribute("aria-label", `${now.toDateString()}, ${timeOfDay(now.getHours())}, ${w.name}. Change scene`);
    phoneBar.querySelector(".p5-ph-time").textContent =
      `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
    mountCalendar();
  }

  // ---------- Panel shapes ----------
  // Decor sits in the same grid area as each panel, painted behind it:
  // the red pause-menu splash, the comic-panel layers and the phone body.
  const decor = ["left-sidebar", "main-view", "right-sidebar"].map((area) => {
    const el = document.createElement("div");
    el.className = `p5-decor p5-decor-${area}`;
    el.setAttribute("aria-hidden", "true");
    const stickers = {
      "left-sidebar": ["p5-st-white", "p5-st-red", ""],
      "main-view": ["p5-st-red", "p5-st-ink", "p5-st-white"],
      "right-sidebar": ["p5-st-red", "p5-st-white", ""],
    }[area];
    el.innerHTML = "<i></i><i></i><i></i>" + stickers.map((c) => `<i class="${c}"></i>`).join("");
    return el;
  });
  const phoneBar = document.createElement("div");
  phoneBar.id = "p5-phone-bar";
  phoneBar.setAttribute("aria-hidden", "true");
  phoneBar.innerHTML =
    '<span class="p5-ph-time"></span><span class="p5-ph-notch"></span>' +
    '<span class="p5-ph-icons"><svg viewBox="0 0 24 16" width="18" height="12"><path fill="currentColor" d="M1 12h3v3H1zM7 9h3v6H7zM13 5h3v10h-3zM19 1h3v14h-3z"/></svg>' +
    '<svg viewBox="0 0 28 14" width="24" height="12"><rect x="1" y="1" width="22" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3.5" y="3.5" width="14" height="7" fill="currentColor"/><rect x="24.5" y="4.5" width="2.5" height="5" fill="currentColor"/></svg></span>';

  function mountPanels() {
    const top = document.querySelector(".Root__top-container");
    if (top) for (const el of decor) if (el.parentElement !== top) top.prepend(el);
    const right = document.querySelector(".Root__right-sidebar");
    if (right && phoneBar.parentElement !== right) right.appendChild(phoneBar);
  }

  updateCalendar();
  // the weekday letters are measured with Anton: draw again once it has loaded
  Promise.all(["66px Anton", "112px 'Abril Fatface'"].map((f) => document.fonts.load(f)))
    .then(() => { delete cal.dataset.key; updateCalendar(); })
    .catch(() => {});
  mountPanels();
  setInterval(updateCalendar, 30 * 1000);
  // Spotify re-renders the top bar sometimes; put the calendar back if removed.
  setInterval(() => { mountCalendar(); mountPanels(); }, 3000);

  // ---------- Player bar: artist tag + Confidant card ----------
  function trackInfo() {
    try {
      const item = Spicetify.Player.data.item;
      const m = item.metadata || {};
      let img = m.image_xlarge_url || m.image_large_url || m.image_url || "";
      if (img.startsWith("spotify:image:")) img = "https://i.scdn.co/image/" + img.slice(14);
      return { uri: item.uri, albumUri: m.album_uri, title: m.title || item.name || "", artist: m.artist_name || "", img };
    } catch (_) {
      return null;
    }
  }

  const nameplate = document.createElement("div");
  nameplate.id = "p5-nameplate";

  // P5 Royal Confidants by Arcana
  const CONFIDANTS = [
    ["0", "FOOL", "Igor"], ["I", "MAGICIAN", "Morgana"], ["II", "PRIESTESS", "Makoto"],
    ["III", "EMPRESS", "Haru"], ["IV", "EMPEROR", "Yusuke"], ["V", "HIEROPHANT", "Sojiro"],
    ["VI", "LOVERS", "Ann"], ["VII", "CHARIOT", "Ryuji"], ["VIII", "JUSTICE", "Goro"],
    ["IX", "HERMIT", "Futaba"], ["X", "FORTUNE", "Chihaya"], ["XI", "STRENGTH", "Caroline & Justine"],
    ["XII", "HANGED MAN", "Iwai"], ["XIII", "DEATH", "Takemi"], ["XIV", "TEMPERANCE", "Kawakami"],
    ["XV", "DEVIL", "Ohya"], ["XVI", "TOWER", "Shinya"], ["XVII", "STAR", "Hifumi"],
    ["XVIII", "MOON", "Mishima"], ["XIX", "SUN", "Yoshida"], ["XX", "JUDGEMENT", "Sae"],
    ["XXI", "WORLD", "Joker"], ["R", "FAITH", "Kasumi"], ["R", "COUNCILLOR", "Maruki"],
  ];
  function confidantFor(uri) {
    let h = 2166136261;
    for (let i = 0; i < uri.length; i++) h = Math.imul(h ^ uri.charCodeAt(i), 16777619);
    return CONFIDANTS[(h >>> 0) % CONFIDANTS.length];
  }

  const card = document.createElement("button");
  card.id = "p5-card";
  card.type = "button";
  card.innerHTML =
    '<span class="p5-card-num"></span><span class="p5-card-art"></span>' +
    '<span class="p5-card-name"></span><span class="p5-card-who"></span>';
  // the flip animation's fill would otherwise pin the transform and block the hover lift
  card.addEventListener("animationend", (e) => {
    if (e.animationName === "p5-card-in") card.classList.remove("p5-enter");
  });
  card.addEventListener("click", () => {
    const btn = document.querySelector(".main-nowPlayingWidget-coverArtButton");
    if (btn) btn.click();
  });

  // "HOLD UP!" bubble, shown when the music is paused
  const holdup = document.createElement("div");
  holdup.id = "p5-holdup";
  holdup.setAttribute("aria-hidden", "true");
  holdup.appendChild(ransom("Hold up!"));
  holdup.addEventListener("animationend", (e) => {
    if (e.target === holdup) holdup.classList.remove("p5-show");
  });

  function mountPlayer() {
    const box = document.querySelector(".main-nowPlayingBar-container");
    if (!box) return;
    for (const el of [nameplate, card, holdup]) if (el.parentElement !== box) box.appendChild(el);
  }

  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  let lastUri = null;
  function updatePlayer(animate) {
    const t = trackInfo();
    mountPlayer();
    nameplate.style.display = t && t.artist ? "" : "none";
    card.style.display = t ? "" : "none";
    if (!t) return;
    nameplate.textContent = t.artist || "???";
    card.querySelector(".p5-card-art").style.backgroundImage = t.img ? `url("${t.img}")` : "";
    const [num, arcana, who] = confidantFor(t.uri || t.title);
    card.querySelector(".p5-card-num").textContent = num;
    card.querySelector(".p5-card-name").textContent = arcana;
    card.querySelector(".p5-card-who").textContent = who;
    card.title = `${arcana} · ${who} — Now Playing`;
    card.setAttribute("aria-label", `Now Playing. ${arcana} Arcana, ${who}`);
    if (animate && !reduceMotion) {
      restart(nameplate, "p5-pop");
      restart(card, "p5-enter");
    }
  }

  // ---------- Play / song change: the weakness-hit cut-in ----------
  // The strip is drawn three times, each clipped to a band, so it can shred
  // apart at the end; together they look like one strip.
  const strip =
    '<div class="p5-wh-strip"><div class="p5-wh-paper"></div><div class="p5-wh-ink"></div>' +
    '<div class="p5-wh-img"><div class="p5-wh-text"><span class="p5-wh-title"></span><b class="p5-wh-artist"></b></div>' +
    '<div class="p5-wh-accent"></div></div></div>';
  const callout = document.createElement("div");
  callout.id = "p5-callout";
  callout.setAttribute("aria-hidden", "true");
  callout.innerHTML =
    '<div class="p5-wh-slash"></div>' + strip + strip + strip +
    '<div class="p5-wh-bang"></div><div class="p5-wh-streaks"><i></i><i></i><i></i></div>' +
    '<div class="p5-wh-flash"></div>';
  document.body.appendChild(callout);

  let calloutAt = 0;
  function showCallout(t) {
    if (!trOn || reduceMotion || !motionOn || document.hidden || !t) return;
    // a new song often comes with a play event: one cut-in is enough
    if (Date.now() - calloutAt < 1500) return;
    calloutAt = Date.now();
    // song name big across the strip, the artist under it (each strip copy
    // gets the same text, so the three bands line up as one)
    const title = String(t.title || "").trim();
    const size = Math.max(4, Math.min(9, 130 / Math.max(title.length, 1)));
    for (const el of callout.querySelectorAll(".p5-wh-text")) {
      el.style.setProperty("--wh-size", `${size.toFixed(2)}vh`);
      el.querySelector(".p5-wh-title").textContent = title;
      el.querySelector(".p5-wh-artist").textContent = t.artist || "";
    }
    restart(callout, "p5-show");
  }
  // the bottom band leaves last: hide everything when it is gone
  callout.addEventListener("animationend", (e) => {
    if (e.animationName === "p5-wh-off-b") callout.classList.remove("p5-show");
  });

  const startedAt = Date.now();
  Spicetify.Player.addEventListener("songchange", () => {
    accentRequest++; // discard any extraction from before the song change
    // metadata can lag a moment behind the event
    setTimeout(() => {
      const t = trackInfo();
      if (albumColorsOn) updateAlbumAccent(t);
      if (!t || t.uri === lastUri) return;
      lastUri = t.uri;
      updatePlayer(true);
      if (Date.now() - startedAt > 4000) showCallout(t);
    }, 150);
  });

  lastUri = (trackInfo() || {}).uri || null;
  updatePlayer(false);
  if (albumColorsOn) updateAlbumAccent(trackInfo(), false);
  // React re-renders the bar now and then; put our pieces back.
  // Player data is often not ready at start-up, so keep filling until it is.
  setInterval(() => {
    mountPlayer();
    const t = trackInfo();
    const uri = t?.uri || null;
    if (albumColorsOn && uri !== requestedAccentUri) updateAlbumAccent(t);
    if (t && (!nameplate.textContent || nameplate.textContent === "???" || t.uri !== lastUri)) {
      lastUri = t.uri;
      updatePlayer(false);
    }
  }, 1000);

  // ---------- Main view: page tag + wipe ----------
  const PAGES = [
    [/^\/$|^\/home/, "HOME"],
    [/^\/search/, "SEARCH"],
    [/^\/collection\/tracks/, "LIKED SONGS"],
    [/^\/playlist\//, "PLAYLIST"],
    [/^\/album\//, "ALBUM"],
    [/^\/artist\//, "ARTIST"],
    [/^\/(show|episode)\//, "PODCAST"],
    [/^\/collection/, "LIBRARY"],
    [/^\/lyrics/, "LYRICS"],
    [/^\/queue/, "QUEUE"],
  ];
  function pageFor(path) {
    const hit = PAGES.find(([re]) => re.test(path));
    return hit ? hit[1] : (path.split("/")[1] || "HOME").replace(/-/g, " ").toUpperCase();
  }

  const tag = document.createElement("div");
  tag.id = "p5-page-tag";
  tag.innerHTML = "<span></span>";

  let navTimer = 0;
  function swingIn() {
    const view = document.querySelector(".Root__main-view");
    if (!view) return;
    restart(view, "p5-nav");
    clearTimeout(navTimer);
    navTimer = setTimeout(() => view.classList.remove("p5-nav"), 700);
  }

  const wipe = document.createElement("div");
  wipe.id = "p5-wipe";
  wipe.innerHTML = "<span></span><span></span><span></span>";
  wipe.addEventListener("animationend", (e) => {
    if (e.target === wipe.lastElementChild) wipe.classList.remove("p5-go");
  });

  function mountMain() {
    const view = document.querySelector(".Root__main-view");
    if (!view) return;
    if (wipe.parentElement !== view) view.appendChild(wipe);
    // the tag sits on the panel's top edge, outside its clip: it lives in the
    // main-view grid area of the top container instead (see user.css)
    const top = view.parentElement;
    if (top && tag.parentElement !== top) top.appendChild(tag);
  }

  function updatePage() {
    const loc = Spicetify.Platform.History.location || {};
    const page = pageFor(loc.pathname || "/");
    const holder = tag.querySelector("span");
    document.body.dataset.p5page = page.toLowerCase();
    if (holder.dataset.page !== page) {
      holder.dataset.page = page;
      holder.replaceChildren(ransom(page, 18));
    }
  }

  let wasPlaying = null;
  function updatePlaying() {
    let playing = false;
    try { playing = !!Spicetify.Player.isPlaying(); } catch (_) {}
    document.body.classList.toggle("p5-playing", playing);
    const paused = wasPlaying === true && !playing;
    const resumed = wasPlaying === false && playing;
    wasPlaying = playing;
    return { paused, resumed };
  }

  mountMain();
  updatePage();
  updatePlaying();
  Spicetify.Platform.History.listen(() => {
    updatePage();
    mountMain();
    if (wipeOn && !reduceMotion && motionOn) {
      restart(wipe, "p5-go");
      swingIn();
    }
    if (!reduceMotion) restart(tag, "p5-swing");
  });
  Spicetify.Player.addEventListener("onplaypause", () => {
    const { paused, resumed } = updatePlaying();
    if (resumed && Date.now() - startedAt > 4000) showCallout(trackInfo());
    if (reduceMotion || !motionOn) return;
    restart(document.body, "p5-playpop");
    if (paused) {
      mountPlayer();
      restart(holdup, "p5-show");
    }
  });
  setInterval(() => { mountMain(); updatePlaying(); }, 2000);

  // Section titles become ransom notes in a speech balloon. Spotify's own
  // title stays in place (invisible, still the link) and the letters are an
  // extra aria-hidden child, rebuilt when the title text changes.
  function ransomHeadings() {
    document.querySelectorAll('.Root__main-view h2[data-encore-id="listRowTitle"]').forEach((h) => {
      const own = h.querySelector(":scope > .p5-ransom");
      const text = [...h.childNodes].filter((n) => n !== own).map((n) => n.textContent).join("").trim();
      if (!text) { if (own) own.remove(); h.classList.remove("p5-rh"); return; }
      if (own && own.getAttribute("aria-label") === text) return;
      // cut-out letters only for a short word; a long title keeps its first
      // word in letters and the rest in one clean face, so it stays readable
      const words = text.split(/\s+/);
      const short = text.length <= 12 || words.length === 1;
      const r = ransom(short ? text : words[0], 16);
      if (!short) {
        const rest = document.createElement("span");
        rest.className = "p5-rh-rest";
        rest.textContent = words.slice(1).join(" ");
        r.appendChild(rest);
      }
      r.setAttribute("aria-hidden", "true");
      r.setAttribute("aria-label", text);
      if (own) own.replaceWith(r); else h.appendChild(r);
      h.classList.add("p5-rh");
    });
  }
  let headingTimer = 0;
  const headingWatch = new MutationObserver(() => {
    clearTimeout(headingTimer);
    headingTimer = setTimeout(ransomHeadings, 150);
  });
  const watchHeadings = () => {
    const view = document.querySelector(".Root__main-view");
    if (!view || view.dataset.p5Watched) return;
    view.dataset.p5Watched = "1";
    headingWatch.observe(view, { childList: true, subtree: true, characterData: true });
    ransomHeadings();
  };
  watchHeadings();
  setInterval(watchHeadings, 3000);
})();
