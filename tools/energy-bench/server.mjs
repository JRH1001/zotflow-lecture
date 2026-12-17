import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.pdf': 'application/pdf', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };

// Serves the bench host page, the PDF.js assets and one reader.html per variant (variants/<name>/reader.html).
export function serve(port = 8765) {
	const server = http.createServer((req, res) => {
		const url = new URL(req.url, 'http://x');
		let p = decodeURIComponent(url.pathname);
		if (p === '/assets/manifest.json') {
			const out = [];
			const walk = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel ? rel + '/' + e.name : e.name; e.isDirectory() ? walk(path.join(d, e.name), r) : out.push(r); } };
			walk(path.join(ROOT, 'assets'), '');
			res.writeHead(200, { 'content-type': 'application/json' });
			return res.end(JSON.stringify(out));
		}
		if (p === '/enhance.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(''); }
		if (p === '/') p = '/host.html';
		const f = path.join(ROOT, p);
		if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
		res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
		fs.createReadStream(f).pipe(res);
	});
	return new Promise(r => server.listen(port, '127.0.0.1', () => r(server)));
}
