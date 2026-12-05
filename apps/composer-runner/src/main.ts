/**
 * Start the local demonstration: `pnpm --filter composer-runner start [-- --product-port 4317 --harness-port 4318]`.
 * Build the local-only artifact first: `pnpm --filter composer build:local`. Open the harness's address; the product
 * is framed inside it. Stop with Ctrl-C: the demonstration's state is removed, and the next start seeds a new one.
 */
import { fileURLToPath } from "node:url";
import { startRunner } from "./server";
import { stopOnSignals } from "./signals";

const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  const v = i >= 0 ? Number(process.argv[i + 1]) : fallback;
  if (!Number.isInteger(v) || v < 1024 || v > 65535) throw new Error(`--${name} must be a port from 1024 to 65535`);
  return v;
};

const runner = await startRunner({
  productDir: fileURLToPath(new URL("../../composer/out-local", import.meta.url)),
  productPort: arg("product-port", 4317),
  harnessPort: arg("harness-port", 4318),
  log: (line) => console.log(`composer-runner: ${line}`),
});
console.log(`composer-runner: open ${runner.harnessOrigin}/ (the product alone is at ${runner.productOrigin}/)`);

stopOnSignals(runner, (line) => console.log(`composer-runner: ${line}`));
