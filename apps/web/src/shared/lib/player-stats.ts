import { t } from "@lingui/core/macro";
import type { LEVEL_ASSESSMENTS } from "@pogramy/validation";
import { MIN_RATINGS_SHOWN } from "@pogramy/validation";

export type LevelAssessment = (typeof LEVEL_ASSESSMENTS)[number];

export interface LevelCounts {
  correct: number;
  shouldBeHigher: number;
  shouldBeLower: number;
  rated: number;
}

export const LEVEL_ASSESSMENT_LABELS: Record<LevelAssessment, string> = {
  get CORRECT() {
    return t`Prawidłowy`;
  },
  get SHOULD_BE_HIGHER() {
    return t`Powinien być wyższy`;
  },
  get SHOULD_BE_LOWER() {
    return t`Powinien być niższy`;
  },
};

// D-091, D-094: each measure on its own; below the minimum it shows a „?” ring.
export const hasEnoughRatings = (rated: number) => rated >= MIN_RATINGS_SHOWN;

// D-091: the most frequent answer; a tie with „Prawidłowy”, or between higher and lower, is „Prawidłowy”.
export const prevailingLevel = ({ correct, shouldBeHigher, shouldBeLower }: LevelCounts) => {
  if (correct >= shouldBeHigher && correct >= shouldBeLower) {
    return "CORRECT";
  }
  if (shouldBeHigher === shouldBeLower) {
    return "CORRECT";
  }
  return shouldBeHigher > shouldBeLower ? "SHOULD_BE_HIGHER" : "SHOULD_BE_LOWER";
};
