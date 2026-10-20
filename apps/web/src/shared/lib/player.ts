import type { PLAYER_LEVELS, PREFERRED_SIDES } from "@pogramy/validation";

export type PlayerLevel = (typeof PLAYER_LEVELS)[number];
export type PreferredSide = (typeof PREFERRED_SIDES)[number];

// D-065
export const LEVEL_CODES: Record<PlayerLevel, string> = {
  D: "D",
  C3_C2: "C3/C2",
  C1_B3: "C1/B3",
  B2_B1: "B2/B1",
  A: "A",
};

export const SIDE_LABELS: Record<PreferredSide, string> = {
  LEFT: "Lewa",
  RIGHT: "Prawa",
  BOTH: "Obie",
};
