/** Review probe V: the LOCAL runtime's own version-metadata binding (workerd through miniflare). Not Cloudflare's production runtime. */
import { pilot, recorder, P1 } from "./harness.mjs";
const r = recorder("V. The local runtime's own version-metadata binding (NOT evidence of Cloudflare's deployed behaviour)");
const p = await pilot({ metadata: "runtime" });
const st = await p.status();
r.note(`status.uploaded=${st.uploaded} worker.uploaded=${st.worker.uploaded} on=${st.on}`);
r.check("the local runtime's binding gives a time the Worker and the ledger both read", typeof st.uploaded === "string" && st.uploaded === st.worker.uploaded && st.on === true, { uploaded: st.uploaded, on: st.on });
const o = await p.open(P1);
r.check("a session opens on it", o.status === 200, o.json);
const c = await p.act("close");
await p.deploy({}, "runtime");
const st2 = await p.status();
const o2 = await p.open(P1);
r.note(`after close (${c.json.shutdown}) and a restart of the local runtime: uploaded=${st2.uploaded}; open -> ${o2.status} ${JSON.stringify(o2.json)}`);
r.check("DEPENDENCE DEMONSTRATED: where a restarted version is given a NEW time (as this local runtime does), the same configuration counts again after close and a session opens. The shutdown holds only if a restored version keeps its ORIGINAL upload time", Date.parse(st2.uploaded) > Date.parse(c.json.shutdown) && o2.status === 200, { shutdown: c.json.shutdown, uploadedAfterRestart: st2.uploaded, open: o2.status });
r.note("What the local runtime gives as a version's time after a restart says nothing about what Cloudflare gives a restored version: that is the rehearsal of PILOT-A-OPERATIONS.md section 9.");
await p.stop();
r.done();
