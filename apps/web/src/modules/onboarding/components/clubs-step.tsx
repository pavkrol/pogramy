import { useController, type UseFormReturn } from "react-hook-form";

import { ClubPicker } from "@/shared/clubs/club-picker";
import type { Club } from "@/shared/clubs/clubs";

import type { OnboardingValues } from "../onboarding-form";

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
