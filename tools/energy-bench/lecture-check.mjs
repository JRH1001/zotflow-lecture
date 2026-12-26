// End-to-end check of the lecture features in a real browser: node lecture-check.mjs <variant> [pdf-url]
import { launch, openReader, sleep, READER_OPTS } from './lib.mjs';
import { cdp } from './measure.mjs';

const variant = process.argv[2] || 'lecture';
const pdf = process.argv[3] || '/slides.pdf';
const { server, browser } = await launch();
const page = await browser.newPage(); const client = await cdp(page);
page.on('pageerror', e => console.log('[pageerror]', String(e.message).slice(0, 200)));
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '   ' + detail : ''}`); };
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

await openReader(page, variant, { ...READER_OPTS, tapMark: 'line', hotkeys: '' }, pdf);
await sleep(1500);
const R = (fn, ...a) => page.evaluate(fn, ...a);
const anns = () => R(() => window.H.win()._reader._annotationManager._annotations.map(a => ({ id: a.id, type: a.type, text: a.text, comment: a.comment, color: a.color })));
const idsNow = async () => (await anns()).map(a => a.id);
const addedSince = async (ids) => (await anns()).filter(a => !ids.includes(a.id));
const state = () => R(() => { const r = window.H.win()._reader; return { tool: r._state.tool.type, armed: r._state.missedArmed, selected: r._state.selectedAnnotationIDs, page: r._state.primaryViewStats?.pageIndex, tapMark: r._state.tapMark, pen: r._state.penButtonAction }; });
const setHighlight = (i = 0) => R((i) => { const r = window.H.win()._reader; const p = r._state.presets.filter(p => p.tool === 'highlight')[i]; r.setTool({ type: 'highlight', color: p.color }); return p.label; }, i);

// screen point of the character `offset` after the first occurrence of `needle` on a page
const pointOf = (needle, pageIndex = 0, offset = 1) => R((needle, pageIndex, offset) => {
	const w = window.H.win(); const pv = w._reader._primaryView; const chars = pv._pdfPages[pageIndex].chars;
	const i = chars.map(c => c.c).join('').indexOf(needle); if (i < 0) return null;
	const ch = chars[i + offset]; const [x1, y1, x2, y2] = ch.rect;
	const pageView = pv._iframeWindow.PDFViewerApplication.pdfViewer.getPageView(pageIndex);
	const [px, py] = pageView.viewport.convertToViewportPoint((x1 + x2) / 2, (y1 + y2) / 2);
	const r = pageView.div.getBoundingClientRect(); const f = w.document.querySelector('iframe').getBoundingClientRect();
	return { x: f.left + r.left + px, y: f.top + r.top + py };
}, needle, pageIndex, offset);
const pen = (type, x, y, buttons) => client.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, pointerType: 'pen', pressure: 0.5, clickCount: type === 'mouseReleased' ? 1 : 0 });
const penTap = async (p, holdMs = 50) => { await pen('mouseMoved', p.x, p.y, 0); await pen('mousePressed', p.x, p.y, 1); await sleep(holdMs); await pen('mouseReleased', p.x, p.y, 0); await sleep(400); };
const gotoPage = async (i) => { await R((i) => window.H.win()._reader.navigate({ pageIndex: i }), i); await sleep(1200); };

// ---- #1 tap to mark ---------------------------------------------------------------------------
const label0 = await setHighlight(0);
let ids = await idsNow();
await penTap(await pointOf('Heat', 0, 1));
let added = await addedSince(ids);
check('line mode: a pen tap marks exactly one line', added.length === 1 && norm(added[0].text) === 'Heat and work are two ways to transfer energy', added.map(x => norm(x.text)).join(' | '));
const firstMark = added[0];
await penTap(await pointOf('Heat', 0, 1));
added = await addedSince(ids); let st = await state();
check('tapping the marked line again selects it instead of duplicating', added.length === 1 && st.selected?.includes(firstMark.id));

await R(() => window.H.win()._reader.setTapMark('block')); await sleep(100);
ids = await idsNow();
await penTap(await pointOf('surroundings', 0, 2));
added = await addedSince(ids);
check('block mode: a wrapped bullet is marked as one block', added.length === 1 && norm(added[0].text) === 'Heat and work are two ways to transfer energy between a system and its surroundings', added.map(x => norm(x.text)).join(' | '));
ids = await idsNow();
await penTap(await pointOf('Internal', 0, 1));
added = await addedSince(ids);
check('block mode: the next bullet is a separate block (bullet glyph ends the block)', added.length === 1 && norm(added[0].text) === 'Internal energy is a state function', added.map(x => norm(x.text)).join(' | '));

await gotoPage(1);
ids = await idsNow();
await penTap(await pointOf('Temperaturestaysconstant', 1, 3));
added = await addedSince(ids);
check('two columns (extracted line by line): a tap marks only its own column', added.length === 1 && norm(added[0].text) === 'Temperature stays constant', added.map(x => norm(x.text)).join(' | '));
await R(() => window.H.win()._reader.setTapMark('line')); await sleep(100);
ids = await idsNow();
await penTap(await pointOf('exchanged', 1, 3));
added = await addedSince(ids);
check('two columns, line mode: only that column line', added.length === 1 && norm(added[0].text) === 'No heat is exchanged', added.map(x => norm(x.text)).join(' | '));

// a drag must stay a precise selection
await gotoPage(0);
ids = await idsNow();
const s0 = await pointOf('Enthalpy', 0, 0); const e0 = await pointOf('Enthalpy', 0, 12);
await pen('mouseMoved', s0.x, s0.y, 0); await pen('mousePressed', s0.x, s0.y, 1);
for (let i = 1; i <= 14; i++) { await pen('mouseMoved', s0.x + (e0.x - s0.x) * i / 14, s0.y, 1); await sleep(35); }
await pen('mouseReleased', e0.x, s0.y, 0); await sleep(500);
added = await addedSince(ids);
check('a pen drag still gives a precise (partial) selection', added.length === 1 && norm(added[0].text).startsWith('Enthalpy') && norm(added[0].text).length < 38, added.map(x => norm(x.text)).join(' | '));

await R(() => window.H.win()._reader.setTapMark('off')); await sleep(100);
ids = await idsNow();
await penTap(await pointOf('Energy', 0, 1));
check('setting Off: a tap marks nothing', (await addedSince(ids)).length === 0);
await R(() => window.H.win()._reader.setTapMark('line')); await sleep(100);
await R(() => window.H.win()._reader.setTool({ type: 'ink' }));
ids = await idsNow();
await penTap(await pointOf('Energy', 0, 1));
check('inactive for Draw: no highlight/underline is created', (await addedSince(ids)).every(x => x.type === 'ink'));
await R(() => window.H.win()._reader.setTool({ type: 'note' }));
ids = await idsNow();
const noteSpot = await R(() => { const w = window.H.win(); const pv = w._reader._primaryView; const pageView = pv._iframeWindow.PDFViewerApplication.pdfViewer.getPageView(0);
	const [px, py] = pageView.viewport.convertToViewportPoint(700, 80); const r = pageView.div.getBoundingClientRect(); const f = w.document.querySelector('iframe').getBoundingClientRect(); return { x: f.left + r.left + px, y: f.top + r.top + py }; });
await penTap(await pointOf('Energy', 0, 1));
check('inactive for Note: a tap on text creates no highlight/underline', (await addedSince(ids)).every(x => x.type !== 'highlight' && x.type !== 'underline'));
await R(() => window.H.win()._reader.setTool({ type: 'pointer' }));

// ---- #2 undo / redo ----------------------------------------------------------------------------
await setHighlight(0);
await penTap(await pointOf('Enthalpy', 0, 2));
const n0 = (await anns()).length;
const toastText = await R(() => new Promise((resolve) => { const r = window.H.win()._reader; r.undoMark(); setTimeout(() => resolve(window.H.win().document.querySelector('.preset-toast')?.textContent), 150); }));
check('undo removes the last mark', (await anns()).length === n0 - 1);
check('toast "Undone: <label> · Redo"', /^Undone: .+ · Redo$/.test(toastText || ''), toastText);
await R(() => new Promise((resolve) => { window.H.win().document.querySelector('.preset-toast').click(); setTimeout(resolve, 100); })); await sleep(300);
check('tapping the toast redoes', (await anns()).length === n0);
await R(() => { const r = window.H.win()._reader; r.undoMark(); r.undoMark(); }); await sleep(200);
check('repeated undo steps back further', (await anns()).length === n0 - 2);
await R(() => { const r = window.H.win()._reader; r.redoMark(); r.redoMark(); }); await sleep(200);
check('redo restores them in order', (await anns()).length === n0);
const noRedo = await R(() => new Promise((resolve) => { window.H.win()._reader.redoMark(); setTimeout(() => resolve(window.H.win().document.querySelector('.preset-toast')?.textContent), 150); }));
check('redo with nothing to redo says so', /Nothing to redo/.test(noRedo || ''), noRedo);
const victim = (await anns())[0];
await R((id) => window.H.win()._reader._annotationManager.deleteAnnotations([id]), victim.id); await sleep(200);
const afterDelete = (await anns()).length;
await R(() => window.H.win()._reader.undoMark()); await sleep(200);
check('undo never reverses a deletion (creations only)', (await anns()).length === afterDelete);

// ---- #6 missed flag ----------------------------------------------------------------------------
await setHighlight(0);
await R(() => window.H.win()._reader.toggleMissed()); await sleep(200);
st = await state();
check('Missed arms a note tap', st.tool === 'note' && st.armed === true);
ids = await idsNow();
const blank = await R(() => { const w = window.H.win(); const pv = w._reader._primaryView; const pageView = pv._iframeWindow.PDFViewerApplication.pdfViewer.getPageView(0);
	const [px, py] = pageView.viewport.convertToViewportPoint(700, 80); const r = pageView.div.getBoundingClientRect(); const f = w.document.querySelector('iframe').getBoundingClientRect(); return { x: f.left + r.left + px, y: f.top + r.top + py }; });
await penTap(blank);
added = await addedSince(ids); st = await state();
check('the next tap creates a note with the text "- [ ] missed"', added.length === 1 && added[0].type === 'note' && added[0].comment === '- [ ] missed', JSON.stringify(added[0]));
check('afterwards the flag is disarmed and the previous tool is back', st.armed === false && st.tool === 'highlight', JSON.stringify(st));

// ---- #3 / #4 bar -------------------------------------------------------------------------------
const bar = () => R(() => { const d = window.H.win().document; return { pages: d.querySelector('.preset-page')?.textContent, buttons: [...d.querySelectorAll('.preset-bar button')].map(b => b.title || b.textContent), collapsed: d.querySelector('.preset-bar')?.classList.contains('collapsed'), chip: d.querySelector('.preset-chip')?.textContent, flash: d.querySelector('.preset-flash')?.textContent, pos: d.querySelector('.preset-bar')?.className }; });
let b = await bar();
check('bar shows "page / pages"', /^\d+ \/ 3$/.test(b.pages || ''), b.pages);
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'nextPage' }));
await R(() => window.H.win()._reader.handlePenButton()); await sleep(1200);
const p1 = (await state()).page;
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'previousPage' }));
await R(() => window.H.win()._reader.handlePenButton()); await sleep(1200);
const p2 = (await state()).page;
check('nextPage / previousPage actions turn pages', p1 === 1 && p2 === 0, `${p1} -> ${p2}`);
await R(() => [...window.H.win().document.querySelectorAll('.preset-bar button')].find(x => x.title === 'Next page').click()); await sleep(1200);
check('the bar ▶ button turns the page', (await state()).page === 1);
await R(() => [...window.H.win().document.querySelectorAll('.preset-bar button')].find(x => x.title === 'Previous page').click()); await sleep(1200);
check('the bar ◀ button turns the page', (await state()).page === 0);

await R(() => window.H.win().document.querySelector('.preset-collapse').click()); await sleep(200);
b = await bar();
const active = await R(() => { const r = window.H.win()._reader; return r._state.presets.find(p => p.tool === r._state.tool.type && p.color === r._state.tool.color)?.label; });
check('collapsed bar shows a chip with the active preset label', b.collapsed && b.chip === active, `${b.chip} / ${active}`);
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'nextPreset' }));
await R(() => window.H.win()._reader.handlePenButton()); await sleep(250);
b = await bar();
const active2 = await R(() => { const r = window.H.win()._reader; return r._state.presets.find(p => p.tool === r._state.tool.type && p.color === r._state.tool.color)?.label; });
check('after a side-button press the chip shows the new preset', b.chip === active2 && active2 !== active, `${active} -> ${b.chip}`);
check('a label appears near the bar on a side-button change', b.flash === active2, b.flash);
await sleep(1300);
b = await bar();
check('the label disappears after about one second', !b.flash);
await R(() => window.H.win().document.querySelector('.preset-collapse').click());

// ---- #5 live settings --------------------------------------------------------------------------
await R(() => window.H.win()._reader.updateLectureOptions({ presetBarPosition: 'top', barHidden: 'pages,undo' }));
await sleep(200); b = await bar();
check('live: bar position and hidden items', /pos-top/.test(b.pos) && !b.pages && !b.buttons.includes('Undo the last mark'), b.pos);
await R(() => window.H.win()._reader.updateLectureOptions({ presetBarPosition: 'bottom', barHidden: '' })); await sleep(200);

// the selection frame must follow every tap, also between presets of the same kind (different color only)
const press = (label) => R((label) => [...window.H.win().document.querySelectorAll('.preset-bar .preset')].find(x => x.textContent === label).click(), label);
const framed = () => R(() => [...window.H.win().document.querySelectorAll('.preset-bar .preset.active:not(.pen-switch)')].map(x => x.textContent).join(','));
const seen = [];
for (const label of ['F', 'D', '?', 'F', 'H1', 'H4', 'H2']) { await press(label); await sleep(300); seen.push(await framed()); }
check('selection frame follows the tapped preset', seen.join(' ') === 'F D ? F H1 H4 H2', seen.join(' '));
await R(() => { const r = window.H.win()._reader; const p = r._state.presets.find(x => x.id === 'definition'); r.setTool({ type: p.tool, color: p.color }); }); await sleep(300);
check('selection frame follows a tool change made outside the bar', (await framed()) === 'D', await framed());

const labels = () => R(() => [...window.H.win().document.querySelectorAll('.preset-bar .preset')].map(x => x.textContent));
await R(() => window.H.win()._reader.updateLectureOptions({ barHidden: 'h4,definition,image,missed,penOnly' })); await sleep(300);
const rest = await labels();
check('hidden buttons disappear, the others stay', ['H4', 'D', 'Image', 'Missed', 'Pen only'].every(x => !rest.includes(x)) && ['H3', 'F', 'Note', 'Draw', '↶'].every(x => rest.includes(x)), rest.join(' '));
await press('E'); await sleep(200);
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'nextPreset' }));
await R(() => window.H.win()._reader.handlePenButton()); await sleep(300);
check('next preset skips a hidden preset', (await framed()) === '?', await framed());
await R(() => window.H.win()._reader.updateLectureOptions({ barHidden: '' })); await sleep(200);
check('switching them on again brings them back', (await labels()).includes('D') && (await labels()).includes('H4'));
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'none' })); await sleep(100);
check('live: pen button listeners are removed when the action is none', await R(() => window.H.win()._reader._primaryView._penButtonListeners === null));
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'nextPreset' })); await sleep(100);
check('live: and registered again', await R(() => window.H.win()._reader._primaryView._penButtonListeners !== null));
await R(() => window.H.win()._reader.updateLectureOptions({ hotkeys: 'undo = Ctrl+Z\nnextPage = PageDown', drawColor: '#ff0000', drawSize: 6, tapMark: 'block' })); await sleep(100);
const live = await R(() => { const r = window.H.win()._reader; return { hk: r._hotkeys.length, ink: r._tools.ink.color + '/' + r._tools.ink.size, tm: r._primaryView._tapMark }; });
check('live: hotkeys, draw pencil and tap mode', live.hk === 2 && live.ink === '#ff0000/6' && live.tm === 'block', JSON.stringify(live));

// ---- hide the top toolbar ----------------------------------------------------------------------
const layout = () => R(() => { const d = window.H.win().document; const v = d.querySelector('#split-view, .split-view').getBoundingClientRect(); const sb = d.querySelector('#sidebarContainer');
	return { toolbar: getComputedStyle(d.querySelector('.toolbar')).display, top: Math.round(v.top), height: Math.round(v.height), sidebarTop: sb ? Math.round(sb.getBoundingClientRect().top) : null }; });
await gotoPage(0);
const L0 = await layout();
await press('Toolbar'); await sleep(900);
const L1 = await layout();
check('"Toolbar" button hides the top toolbar and the page moves up', L1.toolbar === 'none' && L1.top === 0 && L1.height === L0.height + L0.top, JSON.stringify([L0, L1]));
await R(() => window.H.win()._reader.updateLectureOptions({ tapMark: 'line' })); await setHighlight(1); await sleep(200);
ids = await idsNow();
await penTap(await pointOf('Thermodynamics', 0, 3));
added = await addedSince(ids);
check('pen input still hits the right line while the toolbar is hidden', added.length === 1 && norm(added[0].text) === 'Thermodynamics: first law', added.map(x => norm(x.text)).join(' | '));
await R(() => window.H.win()._reader.toggleSidebar(true)); await sleep(700);
check('the open sidebar also starts at the top', (await layout()).sidebarTop === 0, JSON.stringify(await layout()));
await R(() => window.H.win()._reader.updateLectureOptions({ penButtonAction: 'toggleToolbar' }));
await R(() => window.H.win()._reader.handlePenButton()); await sleep(900);
const L2 = await layout();
check('the side button action brings it back', L2.toolbar !== 'none' && L2.top === L0.top, JSON.stringify(L2));
await R(() => window.H.win()._reader.updateLectureOptions({ toolbarHidden: true })); await sleep(500);
check('live setting hides it', (await layout()).toolbar === 'none');
await R(() => window.H.close()); await sleep(500);
await openReader(page, variant, { ...READER_OPTS, toolbarHidden: true }, pdf); await sleep(1000);
const L3 = await layout();
check('a reader opened with the setting starts without the toolbar', L3.toolbar === 'none' && L3.top === 0, JSON.stringify(L3));

console.log(failed ? `\n${failed} CHECK(S) FAILED` : '\nALL CHECKS PASSED');
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
