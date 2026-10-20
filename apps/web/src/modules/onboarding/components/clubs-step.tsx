import { useController, type UseFormReturn } from "react-hook-form";

import type { Club } from "@/api/clubs/queries";
import { ClubPicker } from "@/shared/components/club-picker";

import type { OnboardingValues } from "../lib/onboarding-form";

interface ClubsStepProps {
  form: UseFormReturn<OnboardingValues>;
  clubs: Club[];
}

export const ClubsStep = ({ form, clubs }: ClubsStepProps) => {
  const { field, fieldState } = useController({ control: form.control, name: "clubIds" });
  return (
    <ClubPicker
      clubs={clubs}
      value={field.value}
      onChange={field.onChange}
      error={fieldState.error}
    />
  );
};
