// @ts-check
import js from "@eslint/js";
import eslintReact from "@eslint-react/eslint-plugin";
import pluginQuery from "@tanstack/eslint-plugin-query";
import pluginRouter from "@tanstack/eslint-plugin-router";
import vitest from "@vitest/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import boundaries from "eslint-plugin-boundaries";
import jsxA11y from "eslint-plugin-jsx-a11y";
import preferArrowFunctions from "eslint-plugin-prefer-arrow-functions";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

const CN_IMPORT = {
  name: "cn",
  message: "Import cn from @/shared/lib/utils: it knows the token type styles.",
};

// Only src/api talks to GraphQL (apps/web/CLAUDE.md, Data).
const API_ONLY_IMPORTS = [
  {
    name: "@pogramy/graphql-client",
    message: "Use the queries and mutations from @/api/<domain>.",
  },
  {
    name: "@/api/client",
    importNames: ["graphqlRequest"],
    message: "Add the request to @/api/<domain>/queries.ts or mutations.ts.",
  },
];

export default defineConfig(
  globalIgnores([
    "**/node_modules/",
    "**/dist/",
    "**/build/",
    "**/coverage/",
    "**/generated/",
    "**/routeTree.gen.ts",
    "**/.expo/",
    "**/.wrangler/",
    ".yarn/",
  ]),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      "simple-import-sort": simpleImportSort,
      "prefer-arrow-functions": preferArrowFunctions,
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      "prefer-arrow-functions/prefer-arrow-functions": ["error", { returnStyle: "unchanged" }],
    },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    extends: [
      eslintReact.configs["recommended-type-checked"],
      reactHooks.configs.flat["recommended-latest"],
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
      pluginQuery.configs["flat/recommended"],
      pluginRouter.configs["flat/recommended"],
    ],
    languageOptions: { globals: globals.browser },
    rules: {
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/only-throw-error": [
        "error",
        {
          allow: [
            { from: "package", package: "@tanstack/router-core", name: "Redirect" },
            { from: "package", package: "@tanstack/router-core", name: "NotFoundError" },
          ],
        },
      ],
      "react-refresh/only-export-components": ["error", { extraHOCs: ["createLink"] }],
      "@eslint-react/dom-no-dangerously-set-innerhtml": "error", // SR-CLIENT-01
      "@eslint-react/dom-no-script-url": "error",
      "@eslint-react/dom-no-unsafe-target-blank": "error", // SR-CLIENT-02
      "no-restricted-imports": ["error", { paths: [CN_IMPORT, ...API_ONLY_IMPORTS] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value='pl-PL']",
          message: "Use intlLocale() from @/shared/lib/locale, never a fixed locale.",
        },
      ],
      // Our Base UI wrappers render a real input, so a label around them is associated.
      "jsx-a11y/label-has-associated-control": [
        "error",
        { controlComponents: ["Checkbox", "Switch"] },
      ],
    },
  },
  {
    // Route files export `Route`; shadcn/ui files export variants and take htmlFor from callers.
    files: ["apps/web/src/routes/**/*.tsx", "apps/web/src/shared/ui/**/*.tsx"],
    rules: {
      "react-refresh/only-export-components": "off",
      "jsx-a11y/label-has-associated-control": "off",
    },
  },
  {
    // routes → modules → shared → api → shared/lib; modules never import each other (apps/web/CLAUDE.md).
    files: ["apps/web/src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { project: "apps/web/tsconfig.json" } },
      "boundaries/elements": [
        { type: "web-routes", pattern: "apps/web/src/routes" },
        { type: "web-module-lib", pattern: "apps/web/src/modules/*/lib", capture: ["name"] },
        { type: "web-module", pattern: "apps/web/src/modules/*", capture: ["name"] },
        { type: "web-api", pattern: "apps/web/src/api" },
        { type: "web-shared-lib", pattern: "apps/web/src/shared/lib" },
        { type: "web-shared", pattern: "apps/web/src/shared" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          policies: [
            {
              from: { element: { type: "web-module" } },
              disallow: {
                to: {
                  element: {
                    type: "web-module",
                    captured: { name: "!{{ from.element.captured.name }}" },
                  },
                },
              },
            },
            {
              from: { element: { types: { anyOf: ["web-module", "web-module-lib"] } } },
              disallow: {
                to: {
                  element: {
                    type: "web-module-lib",
                    captured: { name: "!{{ from.element.captured.name }}" },
                  },
                },
              },
            },
            // A module's lib/ holds plain functions: none of its components, hooks or pages.
            {
              from: { element: { type: "web-module-lib" } },
              disallow: { to: { element: { types: { anyOf: ["web-routes", "web-module"] } } } },
            },
            {
              from: { element: { types: { anyOf: ["web-module", "web-shared"] } } },
              disallow: { to: { element: { type: "web-routes" } } },
            },
            {
              from: { element: { type: "web-shared" } },
              disallow: { to: { element: { types: { anyOf: ["web-module", "web-module-lib"] } } } },
            },
            {
              from: { element: { type: "web-api" } },
              disallow: {
                to: {
                  element: {
                    types: { anyOf: ["web-routes", "web-module", "web-module-lib", "web-shared"] },
                  },
                },
              },
            },
            {
              from: { element: { type: "web-shared-lib" } },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        "web-routes",
                        "web-module",
                        "web-module-lib",
                        "web-api",
                        "web-shared",
                      ],
                    },
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/src/shared/lib/utils.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["apps/web/src/api/**/*.ts"],
    rules: { "no-restricted-imports": ["error", { paths: [CN_IMPORT] }] },
  },
  {
    // SQL only through tagged templates, which send every value as a parameter (SR-API-07).
    files: ["apps/api/src/**/*.ts", "apps/api/prisma/**/*.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        { property: "$queryRawUnsafe", message: "Use $queryRaw with a template." },
        { property: "$executeRawUnsafe", message: "Use $executeRaw with a template." },
        { object: "Prisma", property: "raw", message: "Never build SQL from strings." },
      ],
      "no-restricted-imports": [
        "error",
        {
          name: "@prisma/client",
          message: "Import Prisma Client from the generated output (src/generated/prisma).",
        },
      ],
    },
  },
  {
    // Logs go through the Fastify logger (pino); command-line scripts print to the console.
    files: ["apps/api/src/**/*.ts"],
    ignores: ["apps/api/src/**/*-cli.ts"],
    rules: { "no-console": "error" },
  },
  {
    files: ["**/*.test.{ts,tsx}"],
    extends: [vitest.configs.recommended],
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  prettier,
  // After prettier, which turns curly off; "all" does not conflict with formatting.
  { rules: { curly: ["error", "all"] } },
);
