// From the root of the repository. What the merged check says when its two readings of the hostname contradict each other. No network: the answers are made here.
import { pathToFileURL } from "node:url";
const { checkPilotHostname } = await import(pathToFileURL(`${process.cwd()}/apps/composer/scripts/check-pilot-deploy.mjs`));
const good = { hostname: "pilot.aesthetic-function.com", service: "dspack-studio-composer-pilot", environment: "production", enabled: true, previews_enabled: false };
const list = (l) => ({ success: true, result: l, result_info: { total_count: l.length } });
for (const [name, first, second] of [
  ["both readings right", [good], [good]],
  ["second reading: the Worker has no hostname (N-1, and Copilot)", [good], []],
  ["second reading: switched off (Copilot)", [good], [{ ...good, enabled: false }]],
  ["second reading: another environment (Copilot)", [good], [{ ...good, environment: "staging" }]],
  ["second reading: previews on", [good], [{ ...good, previews_enabled: true }]],
  ["for comparison, no hostname in both", [], []],
  ["for comparison, switched off in both", [{ ...good, enabled: false }], [{ ...good, enabled: false }]],
]) {
  const fetchImpl = async (url) => new Response(JSON.stringify(url.includes("hostname=") ? list(first) : url.includes("service=") ? list(second) : url.includes("/routes") ? { success: true, result: [] } : { success: true, result: { enabled: false, previews_enabled: false } }));
  const { problems } = await checkPilotHostname("before", { fetchImpl, token: "t", accountId: "a" });
  console.log(`${problems.length === 0 ? "passes " : "refused"}  ${name}`);
}
