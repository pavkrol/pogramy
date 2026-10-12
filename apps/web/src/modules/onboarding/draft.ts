import { completeOnboardingSchema } from "@pogramy/validation";

import { readStoredJson, removeStored, writeStoredJson } from "@/shared/lib/browser-storage";

import { isOnboardingField, type OnboardingValues, type Step } from "./onboarding-form";

export interface Draft {
  step: Step;
  values: Partial<OnboardingValues>;
}

const STEPS: unknown[] = [1, 2, 3];

const keyOf = (playerId: string) => `onboarding-draft:${playerId}`;

const isStep = (value: unknown): value is Step => STEPS.includes(value);

// Keeps only fields that still pass the schema, so an old or edited draft cannot break the form.
const validValues = (raw: unknown): Partial<OnboardingValues> => {
  if (typeof raw !== "object" || raw === null) {
    return {};
  }
  const values: Partial<OnboardingValues> = {};
  for (const [field, value] of Object.entries(raw)) {
    if (isOnboardingField(field)) {
      const parsed = completeOnboardingSchema.shape[field].safeParse(value);
      if (parsed.success) {
        Object.assign(values, { [field]: parsed.data });
      }
    }
  }
  return values;
};

// sessionStorage: the draft survives a reload but not closing the tab, and never reaches the server.
export const loadDraft = (playerId: string): Draft | undefined => {
  const stored = readStoredJson("session", keyOf(playerId));
  if (typeof stored !== "object" || stored === null || !("step" in stored)) {
    return undefined;
  }
  const step = isStep(stored.step) ? stored.step : 1;
  return { step, values: validValues("values" in stored ? stored.values : undefined) };
};

export const saveDraft = (playerId: string, draft: Draft) =>
  writeStoredJson("session", keyOf(playerId), draft);

export const clearDraft = (playerId: string) => removeStored("session", keyOf(playerId));
