# ZotFlow – Lecture Pro Edition

A fork patch set for the **Zotero reader in Obsidian (ZotFlow 1.7.1)**, built for tablet and stylus.

## Features

### Pen and finger
- **Pen marks, finger scrolls.** While a highlight, underline or draw tool is active, only the pen draws. The finger keeps scrolling and zooming, and a resting palm is ignored (while the pen is down and for 0.7 s afterwards). A finger tap selects an annotation.
- **"Pen only" switch.** Turn it off and the finger marks again, as in the original reader. Default (on/off at start) is a setting.

### Preset bar
- **One-tap presets** in a floating, collapsible bar with large tap targets: Heading 1–4 and Title (highlights), Fact, Bold, Example, Definition and Open question (underlines), plus Note, Image, Draw and the "Pen only" switch. The color assignment matches the Lecture Pro plugin (yellow/red/green/blue/purple/orange).
- **Automatic return to "Fact":** After a heading, title, bold, example, definition, question, note, image or text annotation, the tool switches back to the yellow underline. "Fact" itself stays active, and so does Draw.
- **Bar position:** bottom, top, left or right (left/right as a vertical bar that scrolls if needed). The arrow at the edge collapses it.

### Pen side button (PDF reading only)
Pressing the stylus side button triggers the chosen action. When an action is set, the browser context menu for that button is suppressed. The "Pen only" button in the bar is independent of this.
- Next / previous preset
- Back to "Fact"
- **Last used heading:** jumps to the heading preset (H1–H4/Title) you used last, not the first one. Example: mark an H3, mark a few facts (auto-return to "Fact"), press the side button → back on H3, ready for the next (sub)topic. Before any heading has been used, it selects H1.
- Eraser on/off, select tool on/off, "Pen only" on/off
- A specific preset (Heading 1–4, Title, Fact, Bold, Example, Definition, Question)

### Custom hotkeys
One text field in the settings, one binding per line:

```
note = N
h3 = Alt+3
image = Ctrl+Shift+I
```

- Actions: `note`, `image`, `draw`, `text`, `eraser`, `pointer`, `penOnly`, `lastHeading`, `defaultPreset`, `nextPreset`, `previousPreset`, `h1`–`h4`, `title`, `fact`, `bold`, `example`, `definition`, `question`.
- Lines without a key are ignored. Hotkeys are disabled while you type in a text field and only work while the reader has focus.
- Tool hotkeys (`note`, `image`, `draw`, `text`) toggle the tool, like Zotero's own Alt+digit shortcuts.

### Drawing
- **Draw pencil:** The color and thickness the Draw tool starts with are configurable (default: black, medium).

### Settings
Everything is under **ZotFlow → Reader → Annotation Tools** (toggles, dropdowns and the hotkeys text field). Restart the reader to apply changes.

Everything else is unchanged ZotFlow 1.7.1. The edition replaces ZotFlow 1:1 (same plugin ID `zotflow`): your library, settings and sync stay intact.

## How to get the plugin (no programming needed)

**1. Create the repository (once, on a PC in the browser)**
1. Sign in to github.com → **New repository** → name it e.g. `zotflow-lecture-pro` → **Public** → *Create repository*.
2. **Add file → Upload files**: drag in the `patches` folder and the files `README.md`, `UPSTREAM.md` and `LICENSE` → *Commit changes*.
3. The `.github` folder is often skipped by the upload. In that case: **Add file → Create new file**, type `.github/workflows/build.yml` as the name (the slashes create the folders), paste the contents of the included file `workflow-build.yml` → *Commit changes*.

**2. Let GitHub build it (free, about 10–20 minutes)**
1. In the repository: **Releases → Create a new release**, enter `1.7.1-lp.1` as the *tag* → *Create new tag* → **Publish release**. (For a later update, use a new tag such as `1.7.1-lp.2`.)
2. Under **Actions** you will see the run "Build ZotFlow (Lecture Pro Edition)". When it is green, `main.js`, `manifest.json` and `styles.css` are attached to the release.
3. If it turns red: open the run, click the red step and send me the last lines.

**3. Get it onto the tablet (easiest with BRAT)**
1. In Obsidian, install and enable the community plugin **BRAT**.
2. BRAT → **Add beta plugin** → paste `YOUR-GITHUB-NAME/zotflow-lecture-pro` → *Add plugin*.
3. Restart Obsidian and open the ZotFlow reader. The preset bar appears at the bottom; settings are under ZotFlow → Reader → Annotation Tools.

(Alternatively, copy `main.js`, `manifest.json` and `styles.css` from the release into `<Vault>/.obsidian/plugins/zotflow/` and restart Obsidian.)

## Notes
- Do **not** allow automatic updates for this plugin in the ZotFlow settings, otherwise Obsidian will overwrite the edition with the original.
- License: AGPL-3.0, like ZotFlow and the Zotero reader (see `LICENSE`). The patches are available as source under `patches/`.
- Pinned versions and the update procedure: `UPSTREAM.md`.

## Test status (honest)
**Verified (in a Linux sandbox, against the pinned original versions):**
- The complete patch series (6 reader patches, 3 ZotFlow patches) applies with `git am` to fresh checkouts of ZotFlow 1.7.1 and reader commit `e6dfec2`, exactly as the GitHub Action does it.
- The 26 new tests (pen logic, side button, presets, bar position, auto-return, hotkeys, last heading) and the 14 existing reader tests pass (two further existing tests need packages that are missing in the sandbox).
- The stylesheet compiles, and PDF.js and the reader webpack build through and contain the bar, pen logic and auto-return. The only error there: a download of Zotero's document worker from Amazon S3, which the sandbox network block stops (the network is open in GitHub Actions).
- The ZotFlow plugin passes `tsc` and esbuild with the changes.

**Not verified:**
- The whole flow inside Obsidian and **the behavior with a real pen and finger on a tablet**. Android WebView, stylus hardware and palm detection vary by device. That is what the checklist below is for.
- The look of the bar (size, overlap with the text) at all four positions on your screen.
- Whether your stylus reports the side button to Chromium. Detection is deliberately designed twice (button while hovering and while touching the display), but that is known only from the specification, not from your device.

## Tablet test checklist (5 minutes)
1. Open a PDF, tap **F** (Fact) in the bar, swipe the pen over text → a yellow underline is created.
2. Swipe with a **finger** on the page → the page scrolls and no annotation is created. Zoom with two fingers.
3. Rest your palm while writing → the page must not drift away.
4. Tap **H1**, mark text → yellow highlight, afterwards **F** is active again.
5. Tap **Note**, tap the page → a note is created, afterwards **F** is active again.
6. Switch **Pen only** off → the finger marks again as in the original.
7. Set **bar position** to *Left* in the ZotFlow settings, restart the reader → the bar stands vertically at the left edge and does not cover any controls.
8. **Side button:** set the action to "Next preset", restart the reader, press the side button (pen in the air or on the display) → the active preset in the bar changes without a context menu. If nothing happens, your stylus probably does not report the button to the web view (some stylus models bind it system-wide, e.g. for screenshots) – then please tell me which stylus you have.
9. **Last heading:** set the side button action to "Last used heading", tap **H3**, mark text, mark a fact, press the side button → **H3** is active again.
10. **Hotkeys:** enter `note = N` in the hotkeys field, restart the reader, click into the page and press **N** → the Note tool is active (press again to switch it off).
