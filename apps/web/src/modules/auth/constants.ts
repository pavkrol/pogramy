import { msg } from "@lingui/core/macro";
import type { ReactNode } from "react";

// The mobile sheet is labelled by the page heading.
export const AUTH_TITLE_ID = "auth-title";

// REF-03, D-103: a link replaces the headline and shows who sent it.
export interface Invite {
  headline: string;
  card: ReactNode;
}

export const HEADLINE = msg`Znajdź brakującego gracza do padla.`;
export const PITCH = msg`Ustaw, kiedy możesz grać, zobacz, kto ma wolne w tym samym czasie, i zaproś go do gry. Kort rezerwujesz tam, gdzie zawsze.`;
