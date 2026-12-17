# Energy and performance audit (patches reader 0007, zotflow 0004)

Goal: the reader should do almost nothing while idle and spend CPU only in proportion to what the user is doing,
without changing any feature. Everything below was measured with the real reader bundle in Chromium 158
(`tools/energy-bench`), before and after. **No battery measurement was possible**; the numbers are timer firings,
animation frames, main-thread time and CPU time. They were taken on a 1-vCPU virtual machine with a software compositor,
so use them as relative comparisons. Single runs vary by 15 % or more; averages of 2-3 runs are marked.

## What the fork itself costs
Nothing continuous. The Lecture Pro code adds no `setInterval`, `setTimeout` or `requestAnimationFrame`: palm
rejection compares timestamps (700 ms), hotkeys are parsed once, and the pen side button listener only exists when an
action is configured. The costs found were in the code the fork builds on.

## Findings and fixes
| # | Problem | Where | Why it costs | Fix | Risk |
|---|---|---|---|---|---|
| 1 | A `requestAnimationFrame` loop that re-arms itself every frame for as long as a PDF view exists | `src/pdf/lib/auto-scroll` (upstream) | one wake-up per display refresh (about 57/s measured, 120/s on a 120 Hz screen), forces the compositor to keep producing frames | the loop starts only while a drag is held in the edge zone and stops by itself; also no array per mouse move, container rect measured once per drag, `destroy()` | scrolling starts one frame later (<= 16 ms); speed math unchanged and tested against the original |
| 2 | `setInterval(100 ms)` sampling `document.activeElement` for the whole reader lifetime | `src/common/focus-manager.js` (upstream) | 10 wake-ups/s per open reader, also in background tabs | `ActiveElementTracker` samples on `focusin`, window `focus`/`blur`; same rule (never `body`, never inside the context-menu overlay); listeners removed in `destroy()` | focus restore uses the same element; Chromium (desktop, Android WebView) fires these events reliably |
| 3 | A reader in a background tab never trimmed or suspended | `Reader._handleVisibilityChange` only follows `document.hidden`, which does not change for a `display:none` tab | all rendered pages stay in memory, timers and frames keep running | `IframeReaderBridge` observes its container with an `IntersectionObserver` and calls the new `setHostVisible`; hide is delayed by 3 s, show is immediate; never while read-aloud is active | pages re-render when returning to a tab that was hidden for a while |
| 4 | Every pen sample rebuilt every overlay element of the page | `src/pdf/page.js` `_applyDisplayList` | script, style recalculation and layout grew with the number of strokes on the page | `reconcileOverlay` reuses unchanged nodes and replaces only changed ones; result identical to a full rebuild | verified by a randomized equivalence test and in the browser (5 states) |
| 5 | Preset bar re-rendered on every reader state update (scrolling updates once per frame) | `components/preset-bar.js` | wasted React work | `React.memo` with a comparator on tool type/color, presets, position, read-only, pen-only | none; callbacks are re-bound to the same instance |

## Measured (baseline -> optimized)
| Scenario | Baseline | Optimized |
|---|---|---|
| Reader open and idle, steady state (CPU over 20 s, whole browser) | 4.85 % | 1.05 % (empty page: 0.07 %) |
| Idle, 15 s: timer firings / animation frames / script time | 151 / 901 / 29.9 ms | 0 / 0 / 0 ms |
| Hidden tab, 70 s: timers / frames / main-thread busy | 705 / 4201 / 1274 ms | 6 / 0 / 88 ms |
| Hidden tab: rendered canvases | 4 -> 3 | 4 -> 1 |
| One pen stroke, 150 samples, empty page (main thread, avg of 2) | 1439 ms | 1088 ms |
| Same on a page with 30 strokes (avg of 3) | 2211 ms | 1756 ms |
| Same, layout / style recalculation time (avg of 3) | 118 / 63 ms | 73 / 36 ms |
| Open/close x12: heap after close | stable (about 1.2 MB) | unchanged, no leak |
| Scrolling, zoom, preset switching | single runs, within noise (preset switching script time -18 %) | |

## Behaviour that was checked to be unchanged
- Palm rejection: with Pen Only, finger moves are blocked for 700 ms after the pen lifts and allowed before and after
  (7/7 and 9/9 blocked, 0 otherwise), identical in both builds.
- Drawing: the same stroke produced the same 872 points.
- Overlay DOM after incremental updates equals a forced full rebuild after open, mid-stroke, after the stroke, after zoom
  and after a stroke at the new zoom.
- Recovery: after 63 s hidden (suspended) and showing again, pages render and drawing works; 20 rapid show/hide toggles
  are harmless.
- Tests: reader `node --test test/common/*.test.mjs` (47), plugin lint, `typecheck:tests`, vitest (2537) and the script tests.

## Remaining bottlenecks (not changed)
- Each pen sample still calls `elementsFromPoint` and reads page geometry (about 1.3 layouts per sample). Caching the
  geometry per gesture would remove most of it, but a stale value would misplace ink, so it was left alone.
- The display list is still built and compared as JSON for the whole page on every sample, so the cost still grows with
  the number of strokes (more slowly than before).
- Pointer-move processing keeps upstream's throttle; it defines the stylus sample density and was not touched.
- Not measured: Android, Obsidian itself, battery, finger scrolling on a real touch screen (the headless browser does
  not scroll from synthetic touches; only the palm-rejection decisions were compared).
- Upstream quirks kept on purpose: the `mouseup` handler of the auto-scroll does nothing, and the focus manager never
  resets `_preventFocus`.
