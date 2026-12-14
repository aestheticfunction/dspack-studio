// A5 CORRECTIONS REVIEW (reviewer's wrapper; not part of the candidate): the candidate's experimental config, unchanged in
// its projects, specs, timeouts and workers, with this container's Chromium named, its own port, a fresh server, and the
// artifact directory chosen by CR_OUT_DIR (out-experimental by default; out-base for the reviewed candidate's build).
import base from "./playwright.composer-experimental.config";

const PORT = Number(process.env.CR_PORT ?? 3398);
const server = (base.webServer as Array<Record<string, any>>)[0]!;
export default {
  ...base,
  use: { ...base.use, baseURL: `http://localhost:${PORT}`, launchOptions: { executablePath: "/opt/pw-browsers/chromium" }, trace: "off" },
  webServer: [{ ...server, port: PORT, reuseExistingServer: false, env: { ...server.env, PORT: String(PORT), COMPOSER_OUT_DIR: process.env.CR_OUT_DIR ?? "out-experimental" } }],
};
