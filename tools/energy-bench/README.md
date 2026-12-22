# Energy bench (optional, not part of the plugin)

Runs the **real reader bundle** in a Chromium browser through a small stand-in for ZotFlow's bridge, and compares two
builds (for example without and with the energy patch `0007`). Nothing here is shipped with the plugin and nothing runs
unless you start it.

It measures what is directly attributable to the reader: timer firings and animation frames while idle, main-thread
tasks, CPU time, layouts and style recalculations during scrolling/zooming/drawing, memory after repeated open/close,
and what a reader in a hidden tab does. It does **not** measure battery. Use it for relative before/after comparisons;
absolute values depend on the machine.

## Setup
```bash
# 1. A patched ZotFlow checkout with the reader built (see the repo workflow for the steps), e.g. ZOTFLOW_DIR=~/zotflow
# 2. In this folder:
npm install
python make-test-pdf.py                       # or put any PDF here as test.pdf
export ZOTFLOW_DIR=~/zotflow
node build-host.mjs
export CHROME_PATH=/usr/bin/chromium          # optional; without it the bundled @sparticuz/chromium (Linux x64) is used
```

## Compare two builds
Build the reader once **without** patch `0007` and once with it (`cd $ZOTFLOW_DIR/reader/reader &&
npx webpack --config webpack.obsidian.js --mode production`), and register each result:
```bash
node prepare.mjs baseline      # after building the reader without 0007
node prepare.mjs optimized     # after building the reader with 0007
```
Then, for each variant:
```bash
node smoke.mjs optimized                     # does it open and render?
node palm.mjs optimized                      # palm rejection: finger moves blocked within 700 ms after the pen, not before/after
node bench.mjs optimized A res-optimized-A.json   # idle, scroll, zoom, preset switching
node bench.mjs optimized C res-optimized-C.json   # pen stroke and finger input
node bench.mjs optimized B res-optimized-B.json   # open/close x12 and hidden tab (about 3 minutes)
node bench.mjs optimized D res-optimized-D.json   # control: the browser without any reader
node scale-probe.mjs optimized 30            # one stroke on a page that already has 30 strokes (CPU profile)
node summarize.mjs res-baseline-A.json res-optimized-A.json
```
Run each measurement several times; single runs vary by 15 % or more.

## On a real device
- Desktop: Obsidian with `--remote-debugging-port=9222`, then Chrome DevTools -> Performance, or upstream's
  `npm run live:memory` in the ZotFlow repository.
- Android: Chrome `chrome://inspect` for the Obsidian WebView, and for battery `adb shell dumpsys batterystats` before and
  after a 30-minute reading session with the screen on.

## Functional check of the lecture features
`lecture-check.mjs` drives the real reader with synthetic pen input on a slide-like PDF (tap to mark, undo/redo, Missed,
page buttons, bar state, live settings):
```bash
python make-slides-pdf.py
node prepare.mjs lecture        # after building the reader with all patches
node lecture-check.mjs lecture
```
