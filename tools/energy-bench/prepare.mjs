// node prepare.mjs <variant-name>   (needs ZOTFLOW_DIR; the reader must have been built with webpack.obsidian.js)
// Copies the built reader.html into variants/<name>/ and the PDF.js assets into assets/ (once).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [name] = process.argv.slice(2);
const zotflow = process.env.ZOTFLOW_DIR;
if (!name || !zotflow) { console.error('usage: ZOTFLOW_DIR=/path/to/zotflow node prepare.mjs <variant-name>'); process.exit(1); }
const build = path.join(zotflow, 'reader/reader/build/obsidian');
if (!fs.existsSync(path.join(build, 'reader.html'))) { console.error(`no reader build in ${build}`); process.exit(1); }
fs.mkdirSync(path.join(here, 'variants', name), { recursive: true });
fs.copyFileSync(path.join(build, 'reader.html'), path.join(here, 'variants', name, 'reader.html'));
fs.cpSync(path.join(build, 'pdf'), path.join(here, 'assets/pdf'), { recursive: true });
fs.copyFileSync(path.join(build, 'find-worker.reader.js'), path.join(here, 'assets/find-worker.reader.js'));
console.log(`variant "${name}" ready (${(fs.statSync(path.join(here, 'variants', name, 'reader.html')).size / 1e6).toFixed(2)} MB)`);
