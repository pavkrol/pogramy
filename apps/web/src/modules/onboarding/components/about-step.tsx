import { type UseFormReturn, useFormState } from "react-hook-form";

import { TextField } from "@/shared/components/text-field";

import { SIDES, TOURNAMENT_CHOICES } from "../constants";
import type { OnboardingValues } from "../lib/onboarding-form";
import { ChoiceGroup } from "./choice-group";
import { PlayingSinceField } from "./playing-since-field";

export const AboutStep = ({ form }: { form: UseFormReturn<OnboardingValues> }) => {
  const { register, control } = form;
  const { errors } = useFormState({ control });

  return (
    <div className="flex flex-col gap-6">
      <TextField
        id="displayName"
        label="Jak się nazywasz?"
        autoComplete="nickname"
        description="Imię albo jak na Ciebie wołają znajomi."
        error={errors.displayName}
        {...register("displayName")}
      />
      <ChoiceGroup
        id="preferredSide"
        legend="Po której stronie zazwyczaj grasz?"
        choices={SIDES}
        error={errors.preferredSide}
        registration={register("preferredSide")}
      />
      <PlayingSinceField control={control} />
      <ChoiceGroup
        id="tournamentExperience"
        legend="Czy grasz w oficjalnych turniejach?"
        description="Chodzi o turnieje punktowane w PZP (Polskim Związku Padla), nie o wydarzenia typu americano czy mexicano."
        choices={TOURNAMENT_CHOICES}
        error={errors.tournamentExperience}
        registration={register("tournamentExperience")}
      />
    </div>
  );
};
