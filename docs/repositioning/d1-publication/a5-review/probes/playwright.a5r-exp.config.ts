// A5 INDEPENDENT REVIEW (reviewer's wrapper; not part of the candidate): the candidate's experimental config, unchanged,
// with this container's pre-installed Chromium named. Nothing else differs.
import base from "./playwright.composer-experimental.config";
export default { ...base, use: { ...base.use, launchOptions: { executablePath: "/opt/pw-browsers/chromium" } } };
