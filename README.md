# ZotFlow – Lecture Pro Edition

A fork patch set for the **Zotero reader in Obsidian (ZotFlow 1.7.1)**, built for tablet and stylus.
![[plugin.jpeg]](plugin.jpeg)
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
2. BRAT → **Add beta plugin** → paste Github-Repo-Link → *Add plugin*.
3. Restart Obsidian and open the ZotFlow reader. The preset bar appears at the bottom; settings are under ZotFlow → Reader → Annotation Tools.

(Alternatively, copy `main.js`, `manifest.json` and `styles.css` from the release into `<Vault>/.obsidian/plugins/zotflow/` and restart Obsidian.)

## Notes
- Do **not** allow automatic updates for this plugin in the ZotFlow settings, otherwise Obsidian will overwrite the edition with the original.
- License: AGPL-3.0, like ZotFlow and the Zotero reader (see `LICENSE`). The patches are available as source under `patches/`.
- Pinned versions and the update procedure: `UPSTREAM.md`.

