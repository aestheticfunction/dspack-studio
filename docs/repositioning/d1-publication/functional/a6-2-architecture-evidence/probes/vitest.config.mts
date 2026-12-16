// A6.2 checkpoint probes: a plain object, because a config outside the repository cannot resolve "vitest/config".
export default { test: { include: ["**/*.probe.test.mts"], testTimeout: 180000, hookTimeout: 180000 } };
