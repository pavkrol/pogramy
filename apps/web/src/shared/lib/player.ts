import { t } from "@lingui/core/macro";
import type { ACTIVITIES, PLAYER_LEVELS, PREFERRED_SIDES } from "@pogramy/validation";

export type PlayerLevel = (typeof PLAYER_LEVELS)[number];
export type PreferredSide = (typeof PREFERRED_SIDES)[number];
export type Activity = (typeof ACTIVITIES)[number];

// D-065
export const LEVEL_CODES: Record<PlayerLevel, string> = {
  D: "D",
  C3_C2: "C3/C2",
  C1_B3: "C1/B3",
  B2_B1: "B2/B1",
  A: "A",
};

export const SIDE_LABELS: Record<PreferredSide, string> = {
  get LEFT() {
    return t`Lewa`;
  },
  get RIGHT() {
    return t`Prawa`;
  },
  get BOTH() {
    return t`Obie`;
  },
};

export const sideChoices = () =>
  (["LEFT", "RIGHT", "BOTH"] as const).map((value) => ({ value, label: SIDE_LABELS[value] }));

export const SIDE_TEXT: Record<PreferredSide, string> = {
  get LEFT() {
    return t`lewa strona`;
  },
  get RIGHT() {
    return t`prawa strona`;
  },
  get BOTH() {
    return t`obie strony`;
  },
};

// "C1/B3 · prawa strona", or only what the player declared.
export const playerMeta = (player: {
  level: PlayerLevel | null;
  preferredSide: PreferredSide | null;
}) =>
  [
    player.level && LEVEL_CODES[player.level],
    player.preferredSide && SIDE_TEXT[player.preferredSide],
  ]
    .filter(Boolean)
    .join(" · ");

// D-093, in this order everywhere.
export const ACTIVITY_LABELS: Record<Activity, string> = {
  get MATCH() {
    return t`Mecze`;
  },
  get TRAINING() {
    return t`Treningi`;
  },
  get TOURNAMENT() {
    return t`Turnieje`;
  },
};

export const ACTIVITY_DESCRIPTIONS: Record<Activity, string> = {
  get MATCH() {
    return t`Gra towarzyska`;
  },
  get TRAINING() {
    return t`Wspólne treningi`;
  },
  get TOURNAMENT() {
    return t`Ligi i turnieje, punktowane do PZP`;
  },
};
