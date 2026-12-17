import { launch, openReader, sleep } from './lib.mjs';
const { server, browser } = await launch();
const page = await browser.newPage();
page.on('console', m => { const t = m.text(); if (/error|fail/i.test(t)) console.log('[console]', t.slice(0, 200)); });
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
const variant = process.argv[2] || 'baseline';
await openReader(page, variant);
const info = await page.evaluate(() => {
	const w = window.H.win(); const inner = w.document.querySelector('iframe');
	const idoc = inner.contentDocument;
	return { presetButtons: w.document.querySelectorAll('.preset-bar .preset').length,
		pdfPages: idoc.querySelectorAll('.page').length, canvases: idoc.querySelectorAll('canvas').length,
		counts: window.__counts, hasReader: !!w._reader, hidden: w.document.hidden };
});
console.log(JSON.stringify(info));
await browser.close(); server.close();
