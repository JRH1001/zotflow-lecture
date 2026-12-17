import fs from 'node:fs';
import { launch, openReader, sleep, READER_OPTS } from './lib.mjs';
import { cdp, metrics, gc, traced, untraced } from './measure.mjs';

const [variant, group, outFile] = process.argv.slice(2);
const { server, browser } = await launch();
const page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', String(e.message).slice(0, 160)));
const client = await cdp(page);
await client.send('Performance.enable'); await client.send('HeapProfiler.enable');
const R = { variant, group, results: {} };
const W = () => page.evaluate(() => { const w = window.H.win(); return !!w; });
const readerState = () => page.evaluate(() => { const w = window.H.win(); const r = w._reader; const inner = w.document.querySelector('iframe')?.contentDocument;
	return { tool: r._state.tool?.type, annotations: r._state.annotations.length, canvases: inner ? inner.querySelectorAll('canvas').length : -1,
		points: (r._state.annotations[0]?.position?.paths?.[0]?.length) ?? 0, scrollTop: inner?.getElementById('viewerContainer')?.scrollTop ?? -1 }; });

if (group === 'A') {
	await openReader(page, variant);
	// S2/S3: reader open, PDF visible, completely idle
	await sleep(3000);
	R.results.idleCpu = await untraced(client, 'idle 30s (no tracing)', () => sleep(30000));
	R.results.idle = await traced(page, client, 'idle 15s (traced)', () => sleep(15000));
	// S4: normal PDF scrolling (wheel)
	const box = { x: 512, y: 380 };
	await page.mouse.move(box.x, box.y);
	R.results.scroll = await traced(page, client, 'scroll', async () => { for (let i = 0; i < 250; i++) { await page.mouse.wheel({ deltaY: 90 }); await sleep(16); } await sleep(500); });
	R.scrolled = (await readerState()).scrollTop;
	// S5: zoom
	R.results.zoom = await traced(page, client, 'zoom', async () => {
		await page.evaluate(() => { const r = window.H.win()._reader; r.zoomIn?.(); });
		for (let i = 0; i < 8; i++) { await page.evaluate(() => window.H.win()._reader.zoomIn?.()); await sleep(150); }
		for (let i = 0; i < 8; i++) { await page.evaluate(() => window.H.win()._reader.zoomOut?.()); await sleep(150); }
		await sleep(500);
	});
	// S8: preset switching (click the bar buttons)
	R.results.presets = await traced(page, client, 'presets x300', async () => {
		for (let i = 0; i < 300; i++) {
			await page.evaluate((i) => { const b = window.H.win().document.querySelectorAll('.preset-bar .preset'); b[(i % (b.length - 2))].click(); }, i);
			if (i % 10 === 0) await sleep(5);
		}
		await sleep(300);
	});
	R.afterPresets = (await readerState()).tool;
}

if (group === 'C') {
	await openReader(page, variant);
	await page.evaluate(() => window.H.win()._reader.setTool({ type: 'ink' }));
	await sleep(400);
	const send = (type, x, y, buttons) => client.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, pointerType: 'pen', pressure: 0.5, clickCount: type === 'mouseReleased' ? 1 : 0 });
	// S6: continuous stylus drawing: one stroke, 300 samples at ~250 Hz
	R.results.draw = await traced(page, client, 'pen stroke 300 samples', async () => {
		await send('mouseMoved', 300, 300, 0); await send('mousePressed', 300, 300, 1);
		for (let i = 1; i <= 300; i++) { await send('mouseMoved', 300 + i * 1.2, 300 + Math.sin(i / 20) * 80, 1); await sleep(4); }
		await send('mouseReleased', 660, 300, 0); await sleep(800);
	});
	R.afterDraw = await readerState();
	// S7: finger input while Pen Only is enabled + palm rejection window
	await page.evaluate(() => window.H.win()._reader.setTool({ type: 'pointer' }));
	await page.evaluate(() => {
		const w = window.H.win(); const inner = w.document.querySelector('iframe').contentWindow;
		window.__t = { moves: 0, prevented: 0 };
		for (const win of [w, inner]) win.addEventListener('touchmove', (e) => { window.__t.moves++; if (e.defaultPrevented) window.__t.prevented++; }, { capture: false, passive: true });
	});
	const touchDrag = async (n = 12) => {
		await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 500, y: 400, id: 1 }] });
		for (let i = 1; i <= n; i++) { await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 500, y: 400 - i * 15, id: 1 }] }); await sleep(16); }
		await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	};
	const resetT = () => page.evaluate(() => { window.__t.moves = 0; window.__t.prevented = 0; });
	await sleep(900);
	await resetT();
	R.results.finger = await traced(page, client, 'finger drag x6 (pen idle)', async () => { for (let k = 0; k < 6; k++) { await touchDrag(); await sleep(150); } });
	R.fingerIdle = await page.evaluate(() => ({ ...window.__t }));       // expect prevented == 0 (scrolling allowed)
	// palm rejection: finger right after pen up must be ignored (default prevented) for 700 ms
	await send('mouseMoved', 400, 400, 0); await send('mousePressed', 400, 400, 1); await send('mouseMoved', 410, 405, 1); await send('mouseReleased', 410, 405, 0);
	await resetT(); await touchDrag(10);
	R.fingerWithin700 = await page.evaluate(() => ({ ...window.__t }));  // expect prevented > 0
	await sleep(1000); await resetT(); await touchDrag(10);
	R.fingerAfter700 = await page.evaluate(() => ({ ...window.__t }));   // expect prevented == 0
}

if (group === 'D') {
	// control: VM/browser floor without any reader
	await page.goto('http://127.0.0.1:8765/', { waitUntil: 'load' }); await sleep(3000);
	R.results.floorCpu = await untraced(client, 'floor: empty host page 30s', () => sleep(30000));
}

if (group === 'B') {
	// S9: repeated open/close
	const series = [];
	for (let i = 0; i < 12; i++) {
		await openReader(page, variant);
		await sleep(800);
		await page.evaluate(() => window.H.close());
		await sleep(400); await gc(client);
		const m = await metrics(client);
		series.push({ i: i + 1, heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(2), nodes: m.Nodes, listeners: m.JSEventListeners, docs: m.Documents, frames: m.Frames });
	}
	R.results.openClose = series;
	R.results.afterCloseIdle = await traced(page, client, 'idle after close 8s', () => sleep(8000));
	// S10: hidden in the background (tab switched away, host hides the leaf)
	await openReader(page, variant);
	await sleep(1500); await gc(client);
	const m0 = await metrics(client); const s0 = await readerState();
	const delivered = await page.evaluate(() => window.H.setHostVisible(false));
	R.hostSignalDelivered = delivered;
	R.results.hiddenIdle = await traced(page, client, 'hidden 70s', () => sleep(70000));
	await gc(client);
	const m1 = await metrics(client); const s1 = await readerState();
	R.results.hiddenMem = { before: { heapMB: +(m0.JSHeapUsedSize / 1048576).toFixed(2), nodes: m0.Nodes, canvases: s0.canvases }, after: { heapMB: +(m1.JSHeapUsedSize / 1048576).toFixed(2), nodes: m1.Nodes, canvases: s1.canvases } };
}

fs.writeFileSync(outFile, JSON.stringify(R, null, 1));
console.log(JSON.stringify(R.results.idleCpu || R.results.openClose?.slice(-1) || {}, null, 0).slice(0, 400));
await browser.close(); server.close();
