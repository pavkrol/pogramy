import { completeOnboardingSchema } from "@pogramy/validation";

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
  try {
    const stored = sessionStorage.getItem(keyOf(playerId));
    if (!stored) {
      return undefined;
    }
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== "object" || parsed === null || !("step" in parsed)) {
      return undefined;
    }
    const step = isStep(parsed.step) ? parsed.step : 1;
    return { step, values: validValues("values" in parsed ? parsed.values : undefined) };
  } catch {
    return undefined;
  }
};

export const saveDraft = (playerId: string, draft: Draft) => {
  try {
    sessionStorage.setItem(keyOf(playerId), JSON.stringify(draft));
  } catch {
    // Private mode or blocked storage: the form still works, it just does not survive a reload.
  }
};

export const clearDraft = (playerId: string) => {
  try {
    sessionStorage.removeItem(keyOf(playerId));
  } catch {
    // Nothing was stored.
  }
};
