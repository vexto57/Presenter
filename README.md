# DESTROYERS – Cinematic Team Presenter

A browser app that turns your squad into a cinematic "Meet the Team" reveal. No install, no server, no dependencies (only Google Fonts, with system-font fallback).

## What it does

**Editor**
- Team name, motto, and one **team colour** (8 presets or any custom colour). The colour drives the whole app: buttons, glows, borders, text, and the presentation lighting.
- Head Coach, Goalkeeper and any number of players (up to 30): photo, name, position, shirt number, short bio.
- Photos: tap or drag and drop. They are resized in the browser and the whole editor is saved on the device automatically.
- Per-person photo fit: *fill the card* or *show full body* (use this for a coach full-body shot or transparent cut-outs).
- Move players up/down, remove, reset.
- Time per slide (3–12 s) with a live total-runtime estimate.
- Optional background music (an audio file from your device).

**Presentation**
- Title → Coach → Goalkeeper → every player → closing.
- A real morphing carousel: the focused card expands and the others slide aside, like the reference reels.
- Generated stadium background (lights and pitch), no image files needed.
- Controls: Space (play/pause), ← → (previous/next), F (fullscreen), Esc (back). Click the progress bar to jump. Swipe on phones. Controls hide when idle.
- Works on phones (portrait layout) and desktops.

## Run locally
Unzip and open `index.html` in Chrome, Edge, Firefox or Safari.

## Get a public link
See **GITHUB-LINK-GUIDE.md**. Short version: create a public repo, upload `index.html`, `css/`, `js/`, then Settings → Pages → Deploy from a branch → `main` / root.

## Files
```
index.html
css/style.css     all styling; colours come from --accent set by the team colour picker
js/app.js         editor, saving, presentation engine
GITHUB-LINK-GUIDE.md
```

## Customising
- Default text and colour: `defaultState()` in `js/app.js`.
- Colour presets: `PRESETS` in `js/app.js`.
- Animation speed: `--morph` at the top of `css/style.css`.
- Fonts: `--font-display` and `--font-body` in `css/style.css`.

## Notes
- The app shows photos exactly as you provide them; it does not generate faces, jerseys or poses. For the black DESTROYERS jersey look, prepare the photos first and upload the finished ones.
- Photos and names are stored in the visitor's own browser (IndexedDB). Nothing is uploaded. A different device or browser starts with the default content.
- Music is not saved between visits (browsers do not allow remembering local files). Choose it again each time.
- Autoplay of music works because the presentation starts from a button click.
