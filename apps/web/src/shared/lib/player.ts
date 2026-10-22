import type { PLAYER_LEVELS, PREFERRED_SIDES, TOURNAMENT_EXPERIENCES } from "@pogramy/validation";

export type PlayerLevel = (typeof PLAYER_LEVELS)[number];
export type PreferredSide = (typeof PREFERRED_SIDES)[number];
export type TournamentExperience = (typeof TOURNAMENT_EXPERIENCES)[number];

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

export const SIDE_TEXT: Record<PreferredSide, string> = {
  LEFT: "lewa strona",
  RIGHT: "prawa strona",
  BOTH: "obie strony",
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

// D-065
export const TOURNAMENT_LABELS: Record<TournamentExperience, string> = {
  NEVER: "Nie",
  A_FEW_TIMES: "Czasem",
  REGULARLY: "Regularnie",
};
