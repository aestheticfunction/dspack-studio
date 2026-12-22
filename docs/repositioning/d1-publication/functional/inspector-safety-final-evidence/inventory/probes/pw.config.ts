import base from "/home/user/dspack-studio/playwright.composer-local.config";
import { defineConfig } from "@playwright/test";
export default defineConfig({ ...base, use: { ...base.use, launchOptions: { executablePath: "/opt/pw-browsers/chromium" } }, testDir: "/tmp/claude-0/s/425343739498/scratchpad/x/local", outputDir: "/tmp/claude-0/s/425343739498/scratchpad/x/local/results", projects: [{ name: "local", testMatch: ["zz-x-inventory-local.spec.ts"] }], webServer: (base.webServer as any[]).map((w) => ({ ...w, cwd: "/home/user/dspack-studio" })) } as any);
