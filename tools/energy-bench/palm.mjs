import { launch, openReader, sleep, READER_OPTS } from './lib.mjs';
import { cdp } from './measure.mjs';
const { server, browser } = await launch();
const page = await browser.newPage(); const client = await cdp(page);
await openReader(page, process.argv[2] || 'baseline', { ...READER_OPTS, penExclusive: true });
await page.evaluate(() => {
	const w = window.H.win(); const inner = w.document.querySelector('iframe').contentWindow;
	window.__t = { moves: 0, cancelable: 0, prevented: 0, pdCalls: 0 };
	const wrap = (win) => { const o = win.Event.prototype.preventDefault; win.Event.prototype.preventDefault = function () { if (this.type === 'touchmove') window.__t.pdCalls++; return o.call(this); }; };
	wrap(w); wrap(inner);
	const pen = w._reader._primaryView._pen; const orig = pen.shouldPreventTouchMove.bind(pen); window.__spt = [];
	pen.shouldPreventTouchMove = (a) => { const r = orig(a); window.__spt.push(r); return r; };
	for (const win of [w, inner]) win.addEventListener('touchmove', (e) => { window.__t.moves++; if (e.cancelable) window.__t.cancelable++; if (e.defaultPrevented) window.__t.prevented++; }, { passive: true });
});
const pen = (type, x, y, b) => client.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: b, pointerType: 'pen', pressure: 0.5, clickCount: type === 'mouseReleased' ? 1 : 0 });
const state = () => page.evaluate(() => { const p = window.H.win()._reader._primaryView._pen; return { penDown: p._penDown, busyMsLeft: Math.max(0, p._busyUntil - Date.now()), penBusy: p.penBusy() }; });
await pen('mouseMoved', 400, 400, 0); await pen('mousePressed', 400, 400, 1); await pen('mouseMoved', 410, 405, 1);
console.log('pen down  ', JSON.stringify(await state()));
await pen('mouseReleased', 410, 405, 0);
console.log('pen up    ', JSON.stringify(await state()));
const drag = async (n) => { await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 500, y: 400, id: 1 }] });
	for (let i = 1; i <= n; i++) { await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 500, y: 400 - i * 15, id: 1 }] }); await sleep(8); }
	await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
await page.evaluate(() => { window.__t = { moves: 0, cancelable: 0, prevented: 0, pdCalls: 0 }; });
await drag(8); console.log('within700 ', JSON.stringify(await page.evaluate(() => window.__t)), 'decisions', JSON.stringify(await page.evaluate(() => window.__spt)));
await sleep(1000); await page.evaluate(() => { window.__t = { moves: 0, cancelable: 0, prevented: 0, pdCalls: 0 }; });
await drag(8); console.log('after700  ', JSON.stringify(await page.evaluate(() => window.__t)), JSON.stringify(await state()));
await browser.close(); server.close();
