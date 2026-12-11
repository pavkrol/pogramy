import { fileURLToPath } from "node:url";

import { lingui } from "@lingui/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// Starts the main font download with the HTML instead of after the CSS is parsed.
const preloadFont = (pattern: RegExp): Plugin => ({
  name: "preload-font",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (_html, context) => {
      const file = Object.keys(context.bundle ?? {}).find((name) => pattern.test(name));
      if (!file) {
        throw new Error(`No bundled font matches ${String(pattern)}`);
      }
      return [
        {
          tag: "link",
          attrs: {
            rel: "preload",
            href: `/${file}`,
            as: "font",
            type: "font/woff2",
            crossorigin: "",
          },
          injectTo: "head",
        },
      ];
    },
  },
});

export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    // D-104: compiles .po catalogs on import and the t / <Trans> macros.
    lingui({
      configPath: fileURLToPath(new URL("../../packages/i18n/lingui.config.ts", import.meta.url)),
      macroTransform: true,
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    preloadFont(/hanken-grotesk-latin-wght-normal-[\w-]+\.woff2$/),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
  build: {
    // Fonts as files, never data: URIs, which the Content-Security-Policy blocks (font-src 'self').
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
  },
});
