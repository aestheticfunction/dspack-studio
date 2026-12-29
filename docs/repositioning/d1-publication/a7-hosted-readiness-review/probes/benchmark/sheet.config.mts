// The author's page test of the usefulness sheet and this review's own, with no web server: both open the sheet from the disk.
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: process.env.SHEET_TESTDIR,
  testMatch: [process.env.SHEET_SPEC ?? "usefulness-sheet.spec.ts"],
  timeout: 240_000,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: "/tmp/claude-0/s/895082739755/scratchpad/work/bench/pw-results",
  use: { browserName: "chromium" },
});
