import fs from 'node:fs';
const files = process.argv.slice(2);
const pick = (r) => r && ({ wall: r.wallSec, tasks: r.tasksPerSec, busyMs: r.busyMs, maxMs: r.maxTaskMs, long50: r.longTasks50, timers: r.timerFires, raf: r.animFrames, scriptMs: r.scriptMs, mainMs: r.taskMs, layouts: r.layouts, styles: r.recalcStyles });
for (const f of files) {
	const R = JSON.parse(fs.readFileSync(f, 'utf8'));
	console.log(`== ${R.variant} group ${R.group}`);
	for (const [k, v] of Object.entries(R.results)) {
		if (Array.isArray(v)) { console.log(k, JSON.stringify(v.map(x => [x.i, x.heapMB, x.nodes, x.listeners]))); continue; }
		if (v.procCpuPct !== undefined) { console.log(k, JSON.stringify(v)); continue; }
		if (v.before) { console.log(k, JSON.stringify(v)); continue; }
		console.log(k.padEnd(10), JSON.stringify(pick(v)));
	}
	for (const k of Object.keys(R)) if (!['variant', 'group', 'results'].includes(k)) console.log(' ', k, JSON.stringify(R[k]).slice(0, 200));
}
