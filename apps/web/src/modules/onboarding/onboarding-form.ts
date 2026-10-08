import type { CompleteOnboardingInput } from "@pogramy/validation";

export type OnboardingValues = CompleteOnboardingInput;

export type Step = 1 | 2 | 3;

export const STEP_FIELDS: Record<Step, (keyof OnboardingValues)[]> = {
  1: ["displayName", "preferredSide", "playingSince", "tournamentExperience"],
  2: ["level"],
  3: ["clubIds"],
};

export const isOnboardingField = (field: string): field is keyof OnboardingValues =>
  Object.values(STEP_FIELDS).some((fields) => fields.some((name) => name === field));

const STEPS_IN_ORDER: Step[] = [1, 2, 3];

export const stepOfField = (field: string): Step =>
  STEPS_IN_ORDER.find((step) => STEP_FIELDS[step].some((name) => name === field)) ?? 1;
