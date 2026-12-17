// Bundles host-src.js (the stand-in for ZotFlow's reader bridge) with penpal and ZotFlow's own
// patchPDFJSViewerHTML, so the real reader bundle can run in a browser without Obsidian.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const zotflow = process.env.ZOTFLOW_DIR;
if (!zotflow) { console.error('Set ZOTFLOW_DIR to the patched zotflow checkout (with reader/reader/node_modules installed).'); process.exit(1); }
await build({
	entryPoints: [path.join(here, 'host-src.js')],
	bundle: true, format: 'iife', outfile: path.join(here, 'host.bundle.js'), logLevel: 'warning',
	alias: { '@zotflow/patch-inlined-assets': path.join(zotflow, 'src/bundle-assets/patch-inlined-assets.ts') },
	nodePaths: [path.join(zotflow, 'reader/reader/node_modules'), path.join(zotflow, 'node_modules')],
});
console.log('host.bundle.js built');
