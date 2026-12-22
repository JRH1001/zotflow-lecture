import puppeteer from 'puppeteer-core';
import { serve } from './server.mjs';

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Settings that mirror the plugin defaults + the fork's options
export const READER_OPTS = {
	penExclusive: true, presetBar: true, presetBarPosition: 'bottom', penButtonAction: 'nextPreset',
	autoReturnPreset: true, drawColor: '#000000', drawSize: 2, hotkeys: 'note = N\nh3 = Alt+3\nimage = Ctrl+Shift+I',
	sidebarOpen: false,
};

// Uses your own Chrome/Chromium/Edge (CHROME_PATH) or, if unset, the bundled @sparticuz/chromium (Linux x64).
export async function launch() {
	const server = await serve(8765);
	let executablePath = process.env.CHROME_PATH;
	let args = ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'];
	let headless = process.env.HEADFUL ? false : true;
	if (!executablePath) {
		const { default: chromium } = await import('@sparticuz/chromium');
		executablePath = await chromium.executablePath();
		args = [...chromium.args, ...args];
		headless = 'shell';
	}
	const browser = await puppeteer.launch({ executablePath, args, headless, defaultViewport: { width: 1024, height: 768, hasTouch: true } });
	return { server, browser };
}

export async function openReader(page, variant, opts = READER_OPTS, pdfUrl = '/test.pdf') {
	await page.goto('http://127.0.0.1:8765/', { waitUntil: 'load' });
	await page.waitForFunction('window.__ready === true');
	await page.evaluate((v, o, u) => window.H.open({ readerUrl: `/variants/${v}/reader.html`, pdfUrl: u, opts: o }), variant, opts, pdfUrl);
	// wait for first page canvas
	await page.waitForFunction(() => {
		const w = window.H.win();
		return !!w.document.querySelector('iframe') && !!w.document.querySelector('.preset-bar');
	}, { timeout: 30000 });
	await sleep(1500);
}
