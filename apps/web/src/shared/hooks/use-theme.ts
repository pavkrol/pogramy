import { useLingui } from "@lingui/react/macro";
import { useState } from "react";

import { applyTheme, currentTheme } from "@/shared/lib/theme";

export const useTheme = () => {
  const { t } = useLingui();
  const [theme, setTheme] = useState(currentTheme);
  const next = theme === "dark" ? "light" : "dark";

  return {
    theme,
    label: next === "dark" ? t`Włącz ciemny motyw` : t`Włącz jasny motyw`,
    toggle: () => {
      applyTheme(next);
      setTheme(next);
    },
  };
};
