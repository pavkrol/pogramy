import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { type UpdateProfileInput, updateProfileSchema } from "@pogramy/validation";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { useState } from "react";
import { useController, useForm, useWatch } from "react-hook-form";

import { clubsQuery } from "@/api/clubs/queries";
import { applyFieldErrors, FAILURE, inlineFailure } from "@/api/errors";
import { meQuery } from "@/api/me/queries";
import { useUpdateProfile } from "@/api/profile/mutations";
import { myProfileQuery } from "@/api/profile/queries";
import { ActivityChoices } from "@/shared/components/activity-choices";
import { AppShell } from "@/shared/components/app-shell";
import { BioField } from "@/shared/components/bio-field";
import { ChoiceGroup } from "@/shared/components/choice-group";
import { PhotoField } from "@/shared/components/photo-field";
import { PlayingSinceField } from "@/shared/components/playing-since-field";
import { TextField } from "@/shared/components/text-field";
import { LEVEL_CODES, type PlayerLevel, sideChoices } from "@/shared/lib/player";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { Select } from "@/shared/ui/select";

import { ClubsField } from "../components/clubs-field";
import { DeleteAccountSection } from "../components/delete-account-section";

const LEVELS = Object.keys(LEVEL_CODES).filter(
  (level): level is PlayerLevel => level in LEVEL_CODES,
);

// PRO-02, D-093, D-100: the onboarding questions, clubs included.
export const EditProfilePage = ({ playerId }: { playerId: string }) => {
  const { data: profile } = useSuspenseQuery(myProfileQuery(playerId));
  const { data: clubs } = useSuspenseQuery(clubsQuery);
  const { data: me } = useQuery(meQuery(playerId));
  const update = useUpdateProfile();
  const [savedLevel, setSavedLevel] = useState(profile.level);
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      displayName: profile.displayName,
      preferredSide: profile.preferredSide ?? undefined,
      level: profile.level ?? undefined,
      playingSince: profile.playingSince ?? "",
      activities: profile.activities,
      // D-105: the owner edits the newest version, also one still being checked.
      bio: profile.descriptionReview?.text ?? profile.bio ?? "",
      clubIds: profile.clubs.map((club) => club.id),
    },
  });
  const { errors } = form.formState;
  const { field: playingSince, fieldState } = useController({
    control: form.control,
    name: "playingSince",
  });
  const { field: clubIds, fieldState: clubIdsState } = useController({
    control: form.control,
    name: "clubIds",
  });
  const level = useWatch({ control: form.control, name: "level" });
  const bio = useWatch({ control: form.control, name: "bio" }) ?? "";
  const failure = inlineFailure(update.error, FAILURE.saveProfile);

  const save = form.handleSubmit((input) =>
    update.mutate(input, {
      onSuccess: () => {
        setSavedLevel(input.level);
        form.reset(input);
        showToast({ tone: "success", title: t`Profil zapisany` });
      },
      onError: (error) => applyFieldErrors(form, error),
    }),
  );

  return (
    <AppShell active="profile">
      <main className="flex w-full flex-col gap-6 lg:max-w-150">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-title-1">
            <Trans>Profil</Trans>
          </h1>
          <Link
            to="/players/$playerId"
            params={{ playerId }}
            className={buttonVariants({ variant: "ghost", className: "-mr-3.5 px-3.5" })}
          >
            <Eye className="size-4.5" aria-hidden />
            <Trans>Podgląd profilu</Trans>
          </Link>
        </div>
        <div className="flex flex-col gap-6 lg:rounded-xl lg:bg-card lg:p-8 lg:shadow-card">
          <form className="flex flex-col gap-6" noValidate onSubmit={save}>
            <PhotoField isDemo={me?.isDemo === true} />
            <TextField
              id="displayName"
              label={t`Jak się nazywasz?`}
              autoComplete="nickname"
              description={t`Imię albo jak na Ciebie wołają znajomi.`}
              error={errors.displayName}
              {...form.register("displayName")}
            />
            <ChoiceGroup
              id="preferredSide"
              legend={t`Po której stronie zazwyczaj grasz?`}
              choices={sideChoices()}
              error={errors.preferredSide}
              registration={form.register("preferredSide")}
            />
            <PlayingSinceField
              value={playingSince.value}
              onChange={playingSince.onChange}
              onBlur={playingSince.onBlur}
              error={fieldState.error}
            />
            <Field>
              <FieldLabel htmlFor="level">
                <Trans>Twój poziom</Trans>
              </FieldLabel>
              <Select
                id="level"
                aria-invalid={Boolean(errors.level)}
                aria-describedby={level !== savedLevel ? "level-description" : undefined}
                {...form.register("level")}
              >
                {LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {LEVEL_CODES[value]}
                  </option>
                ))}
              </Select>
              {level !== savedLevel && (
                <FieldDescription id="level-description">
                  <Trans>Po zmianie poziomu oceny innych graczy liczą się od nowa.</Trans>
                </FieldDescription>
              )}
              <FieldError errors={[errors.level]} />
            </Field>
            <ActivityChoices error={errors.activities} registration={form.register("activities")} />
            <BioField
              registration={form.register("bio")}
              length={bio.length}
              error={errors.bio}
              review={
                bio.trim() === profile.descriptionReview?.text ? profile.descriptionReview : null
              }
            />
            <ClubsField
              clubs={clubs}
              value={clubIds.value}
              onChange={clubIds.onChange}
              error={clubIdsState.error}
            />
            {failure && (
              <Alert tone="error">
                <AlertTitle>{failure}</AlertTitle>
              </Alert>
            )}
            <div className="flex lg:justify-end">
              <Button type="submit" size="lg" className="lg:w-auto" disabled={update.isPending}>
                <Trans>Zapisz zmiany</Trans>
              </Button>
            </div>
          </form>
          {/* Outside the form: the sheet's own form would submit this one through the portal. */}
          {me && !me.isDemo && <DeleteAccountSection displayName={profile.displayName} />}
        </div>
      </main>
    </AppShell>
  );
};
