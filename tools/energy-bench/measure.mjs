import fs from 'node:fs';
import { sleep } from './lib.mjs';

export async function cdp(page) { return page.createCDPSession(); }

export async function metrics(client) {
	const { metrics } = await client.send('Performance.getMetrics');
	const m = Object.fromEntries(metrics.map(x => [x.name, x.value]));
	return m;
}
export async function gc(client) { await client.send('HeapProfiler.collectGarbage'); await client.send('HeapProfiler.collectGarbage'); }

// CPU ticks (utime+stime) summed over all chromium processes
export function cpuTicks() {
	if (process.platform !== 'linux') return 0; // process CPU is read from /proc (Linux only)
	let total = 0;
	for (const d of fs.readdirSync('/proc')) {
		if (!/^\d+$/.test(d)) continue;
		try {
			const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8');
			if (!/chrom|msedge/i.test(cmd)) continue;
			const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8').replace(/^.*\) /, '').split(' ');
			total += Number(st[11]) + Number(st[12]);
		} catch {}
	}
	return total; // clock ticks (100/s)
}

// Run `fn` while tracing; return activity stats computed from the trace.
export async function traced(page, client, label, fn) {
	const m0 = await metrics(client); const c0 = cpuTicks(); const t0 = Date.now();
	await page.tracing.start({ categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel'], screenshots: false });
	await fn();
	const buf = await page.tracing.stop();
	const wall = (Date.now() - t0) / 1000;
	const m1 = await metrics(client); const c1 = cpuTicks();
	const ev = JSON.parse(Buffer.from(buf).toString()).traceEvents;
	const mainTids = new Set(ev.filter(e => e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map(e => `${e.pid}:${e.tid}`));
	const on = (e) => mainTids.has(`${e.pid}:${e.tid}`);
	const tasks = ev.filter(e => e.name === 'RunTask' && e.ph === 'X' && on(e));
	const durs = tasks.map(e => e.dur / 1000);
	const cnt = (n) => ev.filter(e => e.name === n && on(e)).length;
	const evtTypes = {};
	for (const e of ev) if (e.name === 'EventDispatch' && on(e)) { const t = e.args?.data?.type; evtTypes[t] = (evtTypes[t] || 0) + 1; }
	return {
		label, wallSec: +wall.toFixed(2),
		tasks: tasks.length, tasksPerSec: +(tasks.length / wall).toFixed(2),
		busyMs: +durs.reduce((a, b) => a + b, 0).toFixed(1), maxTaskMs: +Math.max(0, ...durs).toFixed(1), longTasks50: durs.filter(d => d > 50).length,
		timerFires: cnt('TimerFire'), timerFiresPerSec: +(cnt('TimerFire') / wall).toFixed(2),
		animFrames: cnt('FireAnimationFrame'),
		scriptMs: +((m1.ScriptDuration - m0.ScriptDuration) * 1000).toFixed(1),
		taskMs: +((m1.TaskDuration - m0.TaskDuration) * 1000).toFixed(1),
		layouts: m1.LayoutCount - m0.LayoutCount, recalcStyles: m1.RecalcStyleCount - m0.RecalcStyleCount,
		layoutMs: +((m1.LayoutDuration - m0.LayoutDuration) * 1000).toFixed(1), styleMs: +((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000).toFixed(1),
		procCpuMs: (c1 - c0) * 10, events: evtTypes,
	};
}

// Same metrics without tracing overhead (CPU/main-thread time only)
export async function untraced(client, label, fn) {
	const m0 = await metrics(client); const c0 = cpuTicks(); const t0 = Date.now();
	await fn();
	const wall = (Date.now() - t0) / 1000; const m1 = await metrics(client); const c1 = cpuTicks();
	return { label, wallSec: +wall.toFixed(2), procCpuMs: (c1 - c0) * 10, procCpuPct: +(((c1 - c0) * 10) / (wall * 1000) * 100).toFixed(2),
		mainThreadMs: +((m1.TaskDuration - m0.TaskDuration) * 1000).toFixed(1), scriptMs: +((m1.ScriptDuration - m0.ScriptDuration) * 1000).toFixed(1) };
}
