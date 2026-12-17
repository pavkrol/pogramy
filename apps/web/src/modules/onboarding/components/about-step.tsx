import { t } from "@lingui/core/macro";
import { useController, type UseFormReturn, useFormState, useWatch } from "react-hook-form";

import { ActivityChoices } from "@/shared/components/activity-choices";
import { BioField } from "@/shared/components/bio-field";
import { ChoiceGroup } from "@/shared/components/choice-group";
import { PhotoField } from "@/shared/components/photo-field";
import { PlayingSinceField } from "@/shared/components/playing-since-field";
import { TextField } from "@/shared/components/text-field";
import { sideChoices } from "@/shared/lib/player";

import type { OnboardingValues } from "../lib/onboarding-form";

export const AboutStep = ({ form }: { form: UseFormReturn<OnboardingValues> }) => {
  const { register, control } = form;
  const { errors } = useFormState({ control });
  const { field: playingSince, fieldState } = useController({ control, name: "playingSince" });
  const bio = useWatch({ control, name: "bio" }) ?? "";

  return (
    <div className="flex flex-col gap-6">
      <PhotoField />
      <TextField
        id="displayName"
        label={t`Jak się nazywasz?`}
        autoComplete="nickname"
        description={t`Imię albo jak na Ciebie wołają znajomi.`}
        error={errors.displayName}
        {...register("displayName")}
      />
      <ChoiceGroup
        id="preferredSide"
        legend={t`Po której stronie zazwyczaj grasz?`}
        choices={sideChoices()}
        error={errors.preferredSide}
        registration={register("preferredSide")}
      />
      <PlayingSinceField
        value={playingSince.value}
        onChange={playingSince.onChange}
        onBlur={playingSince.onBlur}
        error={fieldState.error}
        description={t`Wystarczy mniej więcej.`}
      />
      <ActivityChoices error={errors.activities} registration={register("activities")} />
      <BioField registration={register("bio")} length={bio.length} error={errors.bio} />
    </div>
  );
};
