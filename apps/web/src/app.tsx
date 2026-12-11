import { useLingui } from "@lingui/react";
import { type AnyRouter, RouterProvider } from "@tanstack/react-router";

// D-104: texts read outside React state are read again, so a language change remounts the screens.
export const App = ({ router }: { router: AnyRouter }) => (
  <RouterProvider key={useLingui().i18n.locale} router={router} />
);
