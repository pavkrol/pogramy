import { useState } from "react";

import { applyTheme, currentTheme } from "@/shared/lib/theme";

export const useTheme = () => {
  const [theme, setTheme] = useState(currentTheme);
  const next = theme === "dark" ? "light" : "dark";

  return {
    theme,
    label: next === "dark" ? "Włącz ciemny motyw" : "Włącz jasny motyw",
    toggle: () => {
      applyTheme(next);
      setTheme(next);
    },
  };
};
