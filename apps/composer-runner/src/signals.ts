/**
 * Stop on Ctrl-C (SIGINT) or SIGTERM: close both servers and remove the demonstration's state, then exit. The local
 * runtime's own exit hook may end the process first; the runner's synchronous "exit" step (server.ts) removes the
 * state then. Either way, nothing outlives the run.
 */
import type { Runner } from "./server";

export function stopOnSignals(runner: Runner, log: (line: string) => void): void {
  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    log("stopping; removing the demonstration's state");
    await runner.stop();
    log("stopped");
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
