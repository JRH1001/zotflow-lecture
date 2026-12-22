// Bench host: emulates the parts of ZotFlow's IframeReaderBridge that the reader needs (penpal handshake, direct
// child API, parent API stubs). The reader bundle itself runs unmodified.
import { connect, WindowMessenger } from 'penpal';
import { patchPDFJSViewerHTML } from '@zotflow/patch-inlined-assets';

const MIME = { '.mjs': 'application/javascript', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.pfb': 'application/x-font-type1', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.bcmap': 'application/octet-stream', '.icc': 'application/vnd.iccprofile', '.gif': 'image/gif', '.jpg': 'image/jpeg' };
let blobMap = null;
async function buildBlobMap() {
	if (blobMap) return blobMap;
	const names = await (await fetch('/assets/manifest.json')).json();
	const urls = {}; const bin = {};
	await Promise.all(names.map(async (n) => {
		const data = new Uint8Array(await (await fetch('/assets/' + n)).arrayBuffer());
		const ext = n.slice(n.lastIndexOf('.')); const type = MIME[ext] || 'application/octet-stream';
		bin[n] = { type, data }; urls[n] = URL.createObjectURL(new Blob([data], { type }));
	}));
	const html = patchPDFJSViewerHTML(bin, urls);
	urls['pdf/web/viewer.html'] = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
	urls['pdf/web/viewer.html.srcdoc'] = html;
	blobMap = urls; return urls;
}

const events = [];
const counts = {};
window.__events = events;
window.__counts = counts;

function makeParentAPI() {
	const impl = {
		isLocalReader: () => false,
		isAndroidApp: () => !!window.__ANDROID,
		getBlobUrlMap: () => blobMap,
		// the host's comment editor (Obsidian's editor in the real plugin): a minimal stand-in so the sidebar can open annotations
		createAnnotationEditor: (el, opts) => { const ta = document.createElement('div'); ta.className = 'bench-editor'; el?.append?.(ta); return { set: () => {}, onunload: () => ta.remove(), focus: () => {}, getValue: () => opts?.value ?? '' }; }, getOrigin: () => location.origin, getMathJaxConfig: () => ({}), getColorScheme: () => 'light', getStyleSheets: () => document.styleSheets, getPluginSettings: () => ({}), isIosApp: () => false, isMobile: () => !!window.__ANDROID, isPhone: () => false, isTablet: () => false, isMobileApp: () => !!window.__ANDROID,
		handleEvent: (evt) => { counts[evt.type] = (counts[evt.type] || 0) + 1; if (events.length < 200) events.push(evt.type); },
		getSDTPack: async () => null,
		copyAnnotationCitation: async () => {},
		handleSetDataTransferAnnotations: () => {},
	};
	return new Proxy(impl, { get: (t, k) => (k in t ? t[k] : async () => undefined) });
}

let current = null;

window.H = {
	async open({ readerUrl, pdfUrl, opts, container = 'container' }) {
		await buildBlobMap();
		const host = document.getElementById(container);
		const iframe = document.createElement('iframe');
		iframe.id = 'zotero-reader-iframe';
		iframe.style.cssText = 'width:100%;height:100%;border:none';
		iframe.sandbox.add('allow-scripts', 'allow-same-origin', 'allow-forms');
		iframe.src = readerUrl;
		host.replaceChildren(iframe);

		let childAPI = null;
		let resolveReg;
		const regP = new Promise((r) => { resolveReg = r; });
		const token = Math.random().toString(36).slice(2);
		const messenger = new WindowMessenger({ remoteWindow: iframe.contentWindow, allowedOrigins: ['*'] });
		const conn = connect({
			messenger,
			methods: {
				shakehand: async () => {
					const parentAPI = makeParentAPI();
					const register = async (api, t) => {
						if (t !== token) throw new Error('token');
						childAPI = api; resolveReg(); return { ok: true };
					};
					Object.defineProperty(iframe.contentWindow, '__OBSIDIAN_BRIDGE__', {
						value: () => ({ token, parent: parentAPI, register }), enumerable: false, writable: false, configurable: true,
					});
				},
			},
		});
		await conn.promise;
		await regP;
		const buf = new Uint8Array(await (await fetch(pdfUrl)).arrayBuffer());
		await childAPI.initReader({
			type: 'pdf', data: { buf }, colorScheme: 'light', customThemes: [], annotations: [], primaryViewState: {},
			...opts,
		});
		current = { iframe, conn, childAPI, host };
		return true;
	},
	win() { return current.iframe.contentWindow; },
	async close() {
		if (!current) return;
		const { iframe, conn, childAPI } = current;
		try { await childAPI.destroy(); } catch (e) { console.warn('destroy failed', e); }
		try { conn.destroy(); } catch {}
		iframe.remove();
		current = null;
	},
	// Emulates the optimized host forwarding visibility; the baseline plugin never does this.
	setHostVisible(visible) {
		current.host.style.display = visible ? '' : 'none';
		return current.childAPI.setHostVisible ? (current.childAPI.setHostVisible(visible), true) : false;
	},
};
window.__ready = true;
