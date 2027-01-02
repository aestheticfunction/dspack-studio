import { defineConfig } from "@playwright/test";

/**
 * The EXPERIMENTAL composer artifact (interface blocks, docs/BLOCKS.md):
 * apps/composer/out-experimental, built with NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1
 * by `pnpm --filter composer build:experimental`. It is a sibling of the deploy
 * artifact and never replaces it; the default suites (smoke, agent, production)
 * keep running against apps/composer/out, unchanged.
 *
 *   pnpm --filter composer build:experimental && \
 *   pnpm exec playwright test --config playwright.composer-experimental.config.ts
 *
 * Agent-free: every spec stubs /api/models and /api/propose, so no model is
 * called and the block-mode request shapes are asserted from the stubs.
 */
const PORT = 3315;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: 0,
  workers: 2,
  use: {
    baseURL: `http://localhost:${PORT}`,
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [{ name: "composer-experimental", testMatch: ["composer-blocks.spec.ts", "composer-blocks-provenance.spec.ts", "composer-blocks-receipts.spec.ts", "composer-blocks-a11y.spec.ts", "composer-beta.spec.ts", "composer-library.spec.ts", "composer-authoring.spec.ts", "composer-appearance.spec.ts", "composer-interaction.spec.ts", "composer-withdrawal.spec.ts", "composer-template.spec.ts", "composer-refinement.spec.ts", "composer-promotion.spec.ts", "composer-states.spec.ts", "composer-transitions.spec.ts", "composer-authority.spec.ts", "composer-discovery.spec.ts", "composer-playground.spec.ts", "composer-tasks.spec.ts", "composer-renderer-fidelity.spec.ts", "composer-p2b.spec.ts", "composer-p2b-review.spec.ts", "composer-d11a.spec.ts", "composer-d11a-remediation.spec.ts", "composer-d13a.spec.ts", "composer-v1-bar.spec.ts", "composer-v2-stage.spec.ts", "composer-v3-toolbar.spec.ts", "composer-v40.spec.ts", "composer-v4.spec.ts", "composer-v41.spec.ts", "composer-c5.spec.ts", "composer-layer-order-workspace.spec.ts", "composer-v5-journeys.spec.ts", "composer-v5-layout.spec.ts", "composer-v5-drawing.spec.ts", "composer-v6a.spec.ts", "composer-v6b.spec.ts", "composer-v6b-b1.spec.ts", "composer-v6c.spec.ts", "composer-v6d.spec.ts", "composer-v6e.spec.ts", "composer-v6-close.spec.ts", "composer-a1-experimental.spec.ts", "composer-f2-buttons-experimental.spec.ts", "composer-a3-conversion.spec.ts", "composer-a3-corrections.spec.ts", "composer-a4-data-fields.spec.ts", "composer-a5-agents.spec.ts", "composer-a5-lifecycle.spec.ts", "composer-a6a-experimental.spec.ts", "composer-a6-1.spec.ts", "composer-a6-3a.spec.ts", "composer-a6-3a-corrections.spec.ts", "composer-a6-3a-r1.spec.ts", "composer-a6-3b.spec.ts", "composer-a6-3b-recovery.spec.ts", "composer-a6-3b-tabs.spec.ts", "composer-a6-3b-opening.spec.ts", "composer-a6-3b-a11y.spec.ts", "composer-a6-3b-standing.spec.ts", "composer-a6-3b-corrections.spec.ts", "composer-l2.spec.ts", "composer-recovery-ux.spec.ts", "composer-interaction-readiness.spec.ts", "composer-inspector-safety.spec.ts", "composer-confirmations.spec.ts", "composer-confirm-dialogs.spec.ts", "composer-receipts.spec.ts", "composer-example-fields.spec.ts", "composer-text-field-words.spec.ts", "composer-a7-hosted.spec.ts", "usefulness-sheet.spec.ts", "composer-stale-writes.spec.ts", "composer-stale-writes-list.spec.ts", "composer-external-changes.spec.ts"] },
    // P2b: the same journeys at A2UI 1.0, the experimental opt-in (e2e/a2ui-version.ts). The default project above
    // is the historical 0.9.1 behaviour.
    {
      name: "composer-experimental-a2ui-1.0",
      metadata: { a2uiVersion: "1.0" },
      testMatch: ["composer-playground.spec.ts", "composer-tasks.spec.ts", "composer-withdrawal.spec.ts", "composer-appearance.spec.ts", "composer-interaction.spec.ts", "composer-discovery.spec.ts", "composer-authority.spec.ts", "composer-library.spec.ts", "composer-d11a.spec.ts", "composer-d11a-remediation.spec.ts", "composer-v6d.spec.ts", "composer-v6e.spec.ts", "composer-f2-buttons-experimental.spec.ts", "composer-a3-conversion.spec.ts", "composer-a3-corrections.spec.ts", "composer-a4-data-fields.spec.ts", "composer-a5-agents.spec.ts", "composer-a5-lifecycle.spec.ts", "composer-a6-1.spec.ts", "composer-a6-3a.spec.ts", "composer-a6-3a-corrections.spec.ts", "composer-a6-3a-r1.spec.ts", "composer-a6-3b.spec.ts", "composer-a6-3b-standing.spec.ts", "composer-a6-3b-corrections.spec.ts", "composer-l2.spec.ts", "composer-recovery-ux.spec.ts", "composer-interaction-readiness.spec.ts", "composer-inspector-safety.spec.ts", "composer-confirmations.spec.ts", "composer-confirm-dialogs.spec.ts", "composer-receipts.spec.ts", "composer-example-fields.spec.ts", "composer-text-field-words.spec.ts", "composer-stale-writes.spec.ts", "composer-stale-writes-list.spec.ts", "composer-external-changes.spec.ts"],
    },
  ],
  webServer: [
    {
      command: "node e2e/serve-composer.mjs",
      port: PORT,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT), COMPOSER_OUT_DIR: "out-experimental" },
    },
  ],
});
