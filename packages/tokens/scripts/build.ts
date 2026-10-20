import { readFileSync, writeFileSync } from "node:fs";

type Themed = { light: string; dark: string };
interface Tokens {
  color: { tokens: { name: string; value: Themed }[] };
  type: {
    families: { sans: string };
    groups: { styles: TypeStyle[] }[];
  };
  spacing: { tokens: { name: string; value: string }[] };
  radius: { tokens: { name: string; value: string }[] };
  shadow: { tokens: { name: string; value: Themed }[] };
  size: { tokens: { name: string; value: string }[] };
}
interface TypeStyle {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
}

const LEGACY = /^(hero|glass|court-line|highlight)/;
// shadcn/ui names without a token of their own.
const SHADCN_ALIASES: Record<string, string> = {
  popover: "card",
  "popover-foreground": "card-foreground",
  muted: "selected",
  accent: "selected",
  "accent-foreground": "foreground",
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const hasTokenList = (value: unknown) => isObject(value) && Array.isArray(value.tokens);

// Checks the families this script reads; a wrong shape stops the build instead of writing bad CSS.
const isTokens = (value: unknown): value is Tokens =>
  isObject(value) &&
  ["color", "spacing", "radius", "shadow", "size"].every((family) => hasTokenList(value[family])) &&
  isObject(value.type) &&
  Array.isArray(value.type.groups);

const parsed: unknown = JSON.parse(
  readFileSync(new URL("../tokens.json", import.meta.url), "utf8"),
);
if (!isTokens(parsed)) {
  throw new Error("tokens.json does not have the expected shape");
}
const tokens = parsed;

const colors = tokens.color.tokens.filter((token) => !LEGACY.test(token.name));
const byName = new Map(colors.map((token) => [token.name, token.value]));

const resolve = (value: string, theme: keyof Themed): string => {
  const reference = /^\{(.+)\}$/.exec(value)?.[1];
  if (!reference) {
    return value;
  }
  const target = byName.get(reference);
  if (!target) {
    throw new Error(`Unknown token reference: ${value}`);
  }
  return resolve(target[theme], theme);
};

const themeVariables = (theme: keyof Themed): string[] => {
  const names = [...colors.map((token) => token.name), ...Object.keys(SHADCN_ALIASES)];
  return [
    ...names.map((name) => {
      const value = byName.get(name) ?? byName.get(SHADCN_ALIASES[name] ?? "");
      if (!value) {
        throw new Error(`No value for ${name}`);
      }
      return `  --${name}: ${resolve(value[theme], theme)};`;
    }),
    ...tokens.shadow.tokens.map(
      (token) => `  --elevation-${token.name.replace("shadow-", "")}: ${token.value[theme]};`,
    ),
  ];
};

const themeInline = [
  ...[...colors.map((token) => token.name), ...Object.keys(SHADCN_ALIASES)].map(
    (name) => `  --color-${name}: var(--${name});`,
  ),
  ...tokens.shadow.tokens.map(
    (token) => `  --${token.name}: var(--elevation-${token.name.replace("shadow-", "")});`,
  ),
  `  --font-sans: ${tokens.type.families.sans};`,
  ...tokens.radius.tokens
    .filter((token) => token.name !== "radius-full")
    .map((token) => `  --${token.name}: ${token.value};`),
  // Tailwind's default scale already has space-N = N × 4px; only other steps become utilities.
  ...tokens.spacing.tokens
    .filter((token) => token.value !== `${Number(token.name.replace("space-", "")) * 4}px`)
    .map((token) => `  --spacing-${token.name.replace("space-", "")}: ${token.value};`),
  ...tokens.size.tokens.map((token) => `  --spacing-${token.name}: ${token.value};`),
  ...tokens.type.groups
    .flatMap((group) => group.styles)
    .flatMap((style) => [
      `  --text-${style.name}: ${style.fontSize};`,
      `  --text-${style.name}--line-height: ${style.lineHeight};`,
      `  --text-${style.name}--font-weight: ${style.fontWeight};`,
      ...(style.letterSpacing
        ? [`  --text-${style.name}--letter-spacing: ${style.letterSpacing};`]
        : []),
    ]),
];

const css = `/* Generated from tokens.json by scripts/build.ts. Do not edit. */

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

:root {
  color-scheme: light;
${themeVariables("light").join("\n")}
}

:root[data-theme="dark"] {
  color-scheme: dark;
${themeVariables("dark").join("\n")}
}

@theme inline {
${themeInline.join("\n")}
}
`;

writeFileSync(new URL("../theme.css", import.meta.url), css);
