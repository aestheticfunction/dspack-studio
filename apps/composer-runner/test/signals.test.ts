/**
 * Ctrl-C ends the demonstration and removes its state (PUBLICATION.md §6, boundary 5): nothing outlives a run. The
 * local runtime's own exit hook ends the process at once on SIGINT, so this runs the runner in its own process and
 * stops it with the signal, as a terminal does.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fixtureProduct, freePort } from "./helpers";

const cwd = fileURLToPath(new URL("..", import.meta.url));

async function startAndSignal(signal: NodeJS.Signals) {
  const { dir } = fixtureProduct();
  const [pp, hp] = [await freePort(), await freePort()];
  const child = spawn(process.execPath, ["--import", "tsx", "test/fixtures/start.ts", dir, String(pp), String(hp)], { cwd, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (c) => (out += c));
  child.stderr.on("data", (c) => (out += c));
  const state = await new Promise<string>((done, fail) => {
    const t = setInterval(() => {
      const m = /state: (\S+)/.exec(out);
      if (m) {
        clearInterval(t);
        done(m[1]!);
      }
    }, 100);
    child.once("exit", (code) => {
      clearInterval(t);
      fail(new Error(`the runner exited (${code}) before it was ready:\n${out}`));
    });
  });
  expect(existsSync(state)).toBe(true);
  const ok = await fetch(`http://127.0.0.1:${pp}/runner/v1/session`, { headers: { "X-Composer-Runner": "1" } });
  expect(ok.status).toBe(200);
  const exited = new Promise<number | null>((done) => child.once("exit", (code) => done(code)));
  child.kill(signal);
  const code = await exited;
  return { state, code, out, pp };
}

describe("stopping the runner", () => {
  it("Ctrl-C (SIGINT) removes the demonstration's state and frees the ports", async () => {
    const { state, out, pp } = await startAndSignal("SIGINT");
    expect(existsSync(state)).toBe(false);
    expect(out).not.toMatch(/Error|EADDRINUSE/);
    await expect(fetch(`http://127.0.0.1:${pp}/`)).rejects.toThrow();
  });

  it("SIGTERM removes it too", async () => {
    const { state } = await startAndSignal("SIGTERM");
    expect(existsSync(state)).toBe(false);
  });
});
