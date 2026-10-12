import { writeStored } from "./browser-storage";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

export const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  // Plain text: public/theme.js reads it before the app loads.
  writeStored("local", STORAGE_KEY, theme);
};
