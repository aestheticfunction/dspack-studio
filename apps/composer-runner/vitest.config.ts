import { defineConfig } from "vitest/config";

// Each test file starts its own runner, with its own local Worker runtime, on its own ports.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 180_000, fileParallelism: false } });
