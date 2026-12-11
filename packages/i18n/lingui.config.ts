import { defineConfig } from "@lingui/conf";

// D-104: Polish is the source; the catalogs are shared by the apps.
export default defineConfig({
  sourceLocale: "pl",
  locales: ["pl", "en"],
  catalogs: [
    {
      path: "<rootDir>/locales/{locale}",
      include: ["<rootDir>/../../apps/web/src"],
      exclude: ["**/*.test.ts", "**/*.test.tsx", "**/routeTree.gen.ts"],
    },
  ],
});
