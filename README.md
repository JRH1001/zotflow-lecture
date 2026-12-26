# ZotFlow – Lecture Pro Edition

A fork patch set for the **Zotero reader in Obsidian (ZotFlow 1.7.1)**, built for tablet and stylus.
![[plugin.jpeg]](plugin.jpeg)
## Features

### Pen and finger
- **Pen marks, finger scrolls.** While a highlight, underline or draw tool is active, only the pen draws. The finger keeps scrolling and zooming, and a resting palm is ignored (while the pen is down and for 0.7 s afterwards). A finger tap selects an annotation.
- **"Pen only" switch.** Turn it off and the finger marks again, as in the original reader. Default (on/off at start) is a setting.

### Tap to mark (optional, off by default)
With a highlight or underline preset active, a **short pen tap** (under about 8 px and 300 ms) marks the whole **line** or **block** under the tip with that preset (setting *Tap to mark*: Off / Line / Block). A pen drag still gives a precise selection, and a finger tap still selects annotations.
- *Line:* one line of text. It ends at a wide horizontal gap, so the two columns of a slide are never merged.
- *Block:* a paragraph or bullet. It ends at a bigger vertical gap or at the next bullet glyph (•, ●, ▪, ➢, Symbol/Wingdings and similar).
- Tapping an already marked line or block selects that annotation instead of marking it twice. Draw, Note and Image are unaffected. Rotated text is not detected.

### Undo, page buttons and "Missed"
- **Undo / redo of the last mark** (bar buttons, pen side button, hotkeys). Only new marks are undone, never an edit or a deletion; repeating steps further back. A one-second toast "Undone: Fact · Redo" appears; tapping it redoes.
- **Pages:** ◀ ▶ and a "12 / 48" indicator in the bar, plus the actions `nextPage` / `previousPage`.
- **Missed:** tap the *Missed* button, then tap the page. A sticky note with the text `- [ ] missed` is created and the previous tool comes back.

### Choose what the bar shows
Under *Preset bar buttons* in the settings every button has its own switch: page buttons, each preset (H1–H4, Title, Fact, Bold, Example, Definition, Question), Note, Image, Draw, Undo/redo, Missed and the Pen only switch. All are on by default. A hidden preset still works through its hotkey or side button action; *Next / Previous preset* skips it.

### Hide the top toolbar
The reader's top toolbar can be hidden for more room: with the setting *Hide the top toolbar*, the **Toolbar** button in the preset bar, or the action `toggleToolbar` (hotkey or pen side button). The setting decides how readers start; the button and shortcuts switch the open reader. While hidden, the toolbar's controls (including the sidebar button) are not reachable.

### Visible state
The collapsed bar shows a chip with the active preset's color and label. A one-second label appears near the bar when the preset changes through the side button or a hotkey.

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
- Undo / redo of the last mark, next / previous page

### Custom hotkeys
One text field in the settings, one binding per line:

```
note = N
h3 = Alt+3
image = Ctrl+Shift+I
```

- Actions: `note`, `image`, `draw`, `text`, `eraser`, `pointer`, `penOnly`, `lastHeading`, `defaultPreset`, `nextPreset`, `previousPreset`, `undo`, `redo`, `nextPage`, `previousPage`, `toggleToolbar`, `h1`–`h4`, `title`, `fact`, `bold`, `example`, `definition`, `question`.
- Lines without a key are ignored. Hotkeys are disabled while you type in a text field and only work while the reader has focus.
- Tool hotkeys (`note`, `image`, `draw`, `text`) toggle the tool, like Zotero's own Alt+digit shortcuts.

### Drawing
- **Draw pencil:** The color and thickness the Draw tool starts with are configurable (default: black, medium).

### Energy use
The reader does almost nothing while idle: no timers, no animation frames, and a reader in a background tab releases its rendered pages after a few seconds. Drawing touches only the strokes that changed. Details, measurements and limits: `docs/PERFORMANCE.md`. The optional measuring tools are in `tools/energy-bench` (not part of the plugin).

### Settings
Everything is under **ZotFlow → Reader → Annotation Tools** (toggles, dropdowns and the hotkeys text field). Changes to these Lecture Pro settings apply to open readers right away.

Everything else is unchanged ZotFlow 1.7.1. The edition replaces ZotFlow 1:1 (same plugin ID `zotflow`): your library, settings and sync stay intact.

## How to get the plugin (no programming needed)
1. In Obsidian, install and enable the community plugin **BRAT**.
2. BRAT → **Add beta plugin** → paste Github-Repo-Link → *Add plugin*.
3. Restart Obsidian and open the ZotFlow reader. The preset bar appears at the bottom; settings are under ZotFlow → Reader → Annotation Tools.

(Alternatively, copy `main.js`, `manifest.json` and `styles.css` from the release into `<Vault>/.obsidian/plugins/zotflow/` and restart Obsidian.)

## Notes
- Do **not** allow automatic updates for this plugin in the ZotFlow settings, otherwise Obsidian will overwrite the edition with the original.
- License: AGPL-3.0, like ZotFlow and the Zotero reader (see `LICENSE`). The patches are available as source under `patches/`.
- Pinned versions and the update procedure: `UPSTREAM.md`.

