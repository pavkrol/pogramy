import { defineConfig, mergeConfig } from "vitest/config";

import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test-setup.ts"],
      // Tests must not depend on a local .env, which CI does not have.
      env: { VITE_API_URL: "http://localhost:4000" },
    },
  }),
);
