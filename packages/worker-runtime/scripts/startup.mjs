/**
 * S1a's startup gate: how long the representative authority startup takes, measured outside the Worker.
 *
 * Inside the Worker runtime the clock does not move while a module starts (Date.now() and performance.now()
 * stand still during startup, by design), and Wrangler's local startup profiler evaluates the Worker's module
 * inside a request, where code generation is refused, so it cannot profile a Worker that compiles at startup.
 * So startup is measured here three ways, each reported separately:
 *
 *   1. workerd CPU: the CPU time the workerd process has used (every thread, from /proc schedstat) once the
 *      runtime reports it ready, for the authority Worker and for an empty control Worker, alternately, each in
 *      a fresh process (a cold start). The difference is the authority's startup CPU: parsing, compiling and
 *      evaluating its module, governors included.
 *   2. workerd wall-clock: the time from creating the runtime to it being ready, the same way.
 *   3. A V8 CPU profile of evaluating the same bundle in Node (a separate process per run), for where the time
 *      goes. Another V8 version and another host: an attribution, not a measurement of workerd.
 *
 * Three entries are measured, alternating with the control in one session: the representative authority startup (B1:
 * the gate preparation built at build time, verified and loaded), the shared-preparation startup it replaced, and
 * the original two-governor startup. Each entry's code generation is also counted, in a separate build that installs
 * the counter before any other module evaluates. Run through `pnpm startup`, which builds the artifact first.
 *
 * Usage: node scripts/startup.mjs [runs=15] [out=docs/repositioning/s1a/startup-results-b1.json]
 * The earlier measurements are kept as they were: startup-results.json (two governors) and
 * startup-results-shared.json and startup-results-shared-session1.json (the shared preparation).
 * Nothing is sent anywhere. Linux only (it reads /proc).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare } from "miniflare";
import { bundle, ROOT, RUNTIME, workerOptions } from "./bundle.mjs";

const runs = Number(process.argv[2] ?? 15);
const outFile = process.argv[3] ?? join(ROOT, "../../docs/repositioning/s1a/startup-results-b1.json");
const dir = mkdtempSync(join(tmpdir(), "s1a-startup-"));

/** The workerd processes this process started, with their CPU time so far in milliseconds (all threads). */
function workerdCpu() {
  const out = [];
  for (const pid of readdirSync("/proc").filter((p) => /^\d+$/.test(p))) {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const ppid = Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1]);
      const comm = stat.slice(stat.indexOf("(") + 1, stat.lastIndexOf(")"));
      if (ppid !== process.pid || !comm.startsWith("workerd")) continue;
      let ns = 0;
      let busiest = 0;
      let busiestName = "";
      for (const tid of readdirSync(`/proc/${pid}/task`)) {
        const t = Number(readFileSync(`/proc/${pid}/task/${tid}/schedstat`, "utf8").split(" ")[0]);
        ns += t;
        if (t > busiest) {
          busiest = t;
          busiestName = readFileSync(`/proc/${pid}/task/${tid}/comm`, "utf8").trim();
        }
      }
      out.push({ pid: Number(pid), cpuMs: ns / 1e6, busiestThreadMs: busiest / 1e6, busiestThread: busiestName });
    } catch {
      // a process that ended while being read
    }
  }
  return out;
}

async function coldStart(file) {
  const logs = [];
  const t0 = performance.now();
  const mf = new Miniflare(workerOptions(file, RUNTIME.compatibilityFlags, logs));
  await mf.ready;
  const wallMs = performance.now() - t0;
  const procs = workerdCpu();
  if (procs.length !== 1) throw new Error(`expected one workerd process, found ${procs.length}`);
  // Prove the Worker is the one that started: it answers.
  const answer = await (await mf.dispatchFetch("http://worker.test/ready")).text();
  await mf.dispose();
  if (answer !== "ready") throw new Error(`the Worker did not answer ready: ${answer.slice(0, 200)}`);
  return { wallMs, cpuMs: procs[0].cpuMs, busiestThreadMs: procs[0].busiestThreadMs, busiestThread: procs[0].busiestThread };
}

/** Node, without a profiler: the CPU time and wall-clock time of evaluating the bundle, in a fresh process. */
function nodePlain(file) {
  const loader = join(dir, "plain.mjs");
  writeFileSync(loader, `const c = process.cpuUsage(); const t = performance.now(); await import(${JSON.stringify(file)}); const u = process.cpuUsage(c); console.log(JSON.stringify({ wallMs: performance.now() - t, cpuMs: (u.user + u.system) / 1000 }));`);
  const r = spawnSync(process.execPath, [loader], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr.slice(0, 500));
  return JSON.parse(r.stdout.trim().split("\n").pop());
}

/** Node: evaluate the bundle in a fresh process under the V8 CPU profiler. */
function nodeProfile(file, i) {
  const profDir = join(dir, `prof-${i}`);
  const loader = join(dir, "load.mjs");
  writeFileSync(loader, `const t = performance.now(); await import(${JSON.stringify(file)}); console.log(JSON.stringify({ wallMs: performance.now() - t }));`);
  const r = spawnSync(process.execPath, ["--cpu-prof", `--cpu-prof-dir=${profDir}`, "--cpu-prof-interval=100", loader], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr.slice(0, 500));
  const { wallMs } = JSON.parse(r.stdout.trim().split("\n").pop());
  const profile = JSON.parse(readFileSync(join(profDir, readdirSync(profDir)[0]), "utf8"));
  return { wallMs, ...summarize(profile, file) };
}

/** Active, idle and GC time of a V8 CPU profile, and inclusive time in the parts of the startup that matter. */
function summarize(profile, file) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const self = new Map();
  let total = 0, idle = 0, gc = 0;
  profile.samples.forEach((id, i) => {
    const dt = (profile.timeDeltas[i] ?? 0) / 1000;
    total += dt;
    const name = nodes.get(id).callFrame.functionName;
    if (name === "(idle)") idle += dt;
    if (name === "(garbage collector)") gc += dt;
    self.set(id, (self.get(id) ?? 0) + dt);
  });
  // Inclusive time of named functions in the bundle, counted once per sample however deep the recursion.
  const watch = { createGovernor: 0, validateCatalog: 0, transformFromJson: 0, compileSchema: 0, loadCompositions: 0 };
  let inBundle = 0;
  profile.samples.forEach((id, i) => {
    const dt = (profile.timeDeltas[i] ?? 0) / 1000;
    const seen = new Set();
    let bundleFrame = false;
    for (let n = id; n !== undefined; n = parent.get(n)) {
      const f = nodes.get(n).callFrame;
      if (f.url.endsWith(file.split("/").pop())) bundleFrame = true;
      if (Object.hasOwn(watch, f.functionName) && !seen.has(f.functionName)) {
        seen.add(f.functionName);
        watch[f.functionName] += dt;
      }
    }
    if (bundleFrame) inBundle += dt;
  });
  const round = (x) => Math.round(x * 10) / 10;
  return { activeMs: round(total - idle), gcMs: round(gc), inBundleMs: round(inBundle), inclusiveMs: Object.fromEntries(Object.entries(watch).map(([k, v]) => [k, round(v)])) };
}

const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const r = (x) => Math.round(x * 10) / 10;
  return { n: s.length, min: r(s[0]), median: r(q(0.5)), p90: r(q(0.9)), max: r(s[s.length - 1]) };
};

/** Everything measured for one entry against the control, run by run. */
function summarizeEntry(xs, c, b, gzipBytes, counts, node, plain) {
  return {
    bundle: { bytes: b.bytes, gzipBytes },
    codeGeneration: counts,
    workerd: {
      cpuMs: { entry: stats(xs.map((x) => x.cpuMs)), minusControl: stats(xs.map((x, i) => x.cpuMs - c[i].cpuMs)) },
      busiestThreadCpuMs: { entry: stats(xs.map((x) => x.busiestThreadMs)), minusControl: stats(xs.map((x, i) => x.busiestThreadMs - c[i].busiestThreadMs)), threads: [...new Set(xs.map((x) => x.busiestThread))] },
      wallClockMs: { entry: stats(xs.map((x) => x.wallMs)), minusControl: stats(xs.map((x, i) => x.wallMs - c[i].wallMs)) },
      // Every run, in order, so the whole distribution can be read, not only its summary.
      samplesRaw: {
        cpuMs: xs.map((x) => Math.round(x.cpuMs)),
        busiestThreadCpuMs: xs.map((x) => Math.round(x.busiestThreadMs)),
        wallClockMs: xs.map((x) => Math.round(x.wallMs)),
      },
      samplesMinusControl: {
        cpuMs: xs.map((x, i) => Math.round(x.cpuMs - c[i].cpuMs)),
        busiestThreadCpuMs: xs.map((x, i) => Math.round(x.busiestThreadMs - c[i].busiestThreadMs)),
        wallClockMs: xs.map((x, i) => Math.round(x.wallMs - c[i].wallMs)),
      },
    },
    nodeEvaluation: { cpuMs: stats(plain.map((x) => x.cpuMs)), wallMs: stats(plain.map((x) => x.wallMs)) },
    nodeV8Profile: {
      activeMs: stats(node.map((x) => x.activeMs)),
      gcMs: stats(node.map((x) => x.gcMs)),
      evaluationWallMs: stats(node.map((x) => x.wallMs)),
      inclusiveMs: Object.fromEntries(Object.keys(node[0].inclusiveMs).map((k) => [k, stats(node.map((x) => x.inclusiveMs[k]))])),
    },
  };
}

/** How much code each entry generates at startup and while serving, counted from its first module (a separate build). */
async function codeGenerationOf(entry, name) {
  const counted = await bundle(entry, join(dir, `${name}-count.mjs`), { __COUNT_STARTUP__: true });
  const mf = new Miniflare(workerOptions(counted.outfile, RUNTIME.compatibilityFlags, []));
  try {
    const r = JSON.parse(await (await mf.dispatchFetch("http://worker.test/")).text());
    return { atStartup: r.startupCodeGeneration, whileServing: r.codeGenerationDuringRequest };
  } finally {
    await mf.dispose();
  }
}

try {
  // The representative authority startup (one shared gate preparation) and the original two-governor startup it
  // replaces, measured the same way, alternating with the control, in the same session.
  const entries = [
    { name: "built", entry: "authority-startup.ts" },
    { name: "shared", entry: "authority-startup-shared.ts" },
    { name: "independent", entry: "authority-startup-independent.ts" },
  ];
  for (const e of entries) {
    e.bundle = await bundle(e.entry, join(dir, `${e.name}.mjs`));
    e.gzipBytes = Number(execFileSync("sh", ["-c", `gzip -9 -c ${JSON.stringify(e.bundle.outfile)} | wc -c`]).toString().trim());
    e.counts = await codeGenerationOf(e.entry, e.name);
    e.runs = [];
  }
  const control = await bundle("control.ts", join(dir, "control.mjs"));
  // One warm-up of each (file cache, binary load), not recorded.
  await coldStart(control.outfile);
  for (const e of entries) await coldStart(e.bundle.outfile);
  const c = [];
  for (let i = 0; i < runs; i++) {
    c.push(await coldStart(control.outfile));
    for (const e of entries) e.runs.push(await coldStart(e.bundle.outfile));
  }
  for (const e of entries) {
    e.node = [];
    e.plain = [];
    for (let i = 0; i < Math.min(runs, 10); i++) {
      e.plain.push(nodePlain(e.bundle.outfile));
      e.node.push(nodeProfile(e.bundle.outfile, `${e.name}-${i}`));
    }
  }
  const result = {
    recorded: new Date().toISOString(),
    host: { cpu: cpus()[0]?.model, cores: cpus().length, loadavg1m: loadavg()[0], node: process.version },
    runtime: { miniflare: JSON.parse(readFileSync(join(ROOT, "node_modules/miniflare/package.json"), "utf8")).version, ...RUNTIME },
    runs,
    control: {
      workerd: { cpuMs: stats(c.map((x) => x.cpuMs)), busiestThreadCpuMs: stats(c.map((x) => x.busiestThreadMs)), wallClockMs: stats(c.map((x) => x.wallMs)) },
      samplesRaw: { cpuMs: c.map((x) => Math.round(x.cpuMs)), busiestThreadCpuMs: c.map((x) => Math.round(x.busiestThreadMs)), wallClockMs: c.map((x) => Math.round(x.wallMs)) },
    },
    ...Object.fromEntries(entries.map((e) => [e.name, summarizeEntry(e.runs, c, e.bundle, e.gzipBytes, e.counts, e.node, e.plain)])),
    targetMs: 700,
    platformLimitMs: 1000,
  };
  writeFileSync(outFile, `${JSON.stringify(result, null, 1)}\n`);
  console.log(JSON.stringify(result, null, 1));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
