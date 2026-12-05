/**
 * The runner as main.ts starts it (startRunner, then stopOnSignals), on a fixture product directory, so the test can
 * stop it the way a person does (Ctrl-C) without the local-only artifact having been built. Prints the state directory.
 */
import { startRunner } from "../../src/server";
import { stopOnSignals } from "../../src/signals";

const [productDir, productPort, harnessPort] = process.argv.slice(2);
const runner = await startRunner({ productDir: productDir!, productPort: Number(productPort), harnessPort: Number(harnessPort) });
stopOnSignals(runner, (line) => console.log(`composer-runner: ${line}`));
console.log(`state: ${runner.demo()!.world.dir}`);
