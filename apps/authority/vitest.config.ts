import { defineConfig } from "vitest/config";

// Each test file starts its own local Worker runtime; they run in parallel, each with its own persisted state.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 120_000 } });
