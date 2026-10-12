import { zodResolver } from "@hookform/resolvers/zod";
import { CompleteOnboardingDocument, type CompleteOnboardingInput } from "@pogramy/graphql-client";
import { completeOnboardingSchema } from "@pogramy/validation";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { graphqlRequest, GraphQLRequestError } from "@/shared/lib/graphql";
import { meQuery } from "@/shared/session/me";
import { useSignOut } from "@/shared/session/use-sign-out";

import { clearDraft, loadDraft, saveDraft } from "./draft";
import {
  isOnboardingField,
  type OnboardingValues,
  type Step,
  STEP_FIELDS,
  stepOfField,
} from "./onboarding-form";

export const useCompleteOnboarding = (playerId: string) => {
  const queryClient = useQueryClient();
  const { queryKey } = meQuery(playerId);

  return useMutation({
    mutationFn: (input: CompleteOnboardingInput) =>
      graphqlRequest(CompleteOnboardingDocument, { input }),
    // The route guards read the cached profile, so it must say "completed" before the next navigation.
    onSuccess: () => {
      queryClient.setQueryData(queryKey, (me) => me && { ...me, onboardingCompleted: true });
      return queryClient.invalidateQueries({ queryKey });
    },
  });
};

export const useSignOutToStart = (playerId: string) => {
  const signOut = useSignOut();
  const navigate = useNavigate();
  return () => {
    clearDraft(playerId);
    signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/" }) });
  };
};

// The message may be off screen, e.g. under the level cards; without it "Dalej" seems to do nothing.
const showFirstError = () =>
  requestAnimationFrame(() =>
    document
      .querySelector("[data-slot=field-error]")
      ?.scrollIntoView({ block: "center", behavior: "smooth" }),
  );

// PRO-01: the steps, the draft kept across reloads and the submission, without any markup.
export const useOnboardingForm = (playerId: string) => {
  const navigate = useNavigate();
  const { data: me } = useSuspenseQuery(meQuery(playerId));
  const complete = useCompleteOnboarding(playerId);
  const [draft] = useState(() => loadDraft(playerId));
  const [started, setStarted] = useState(draft !== undefined);
  const [step, setStep] = useState<Step>(draft?.step ?? 1);
  const [completed, setCompleted] = useState<OnboardingValues>();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const form = useForm<OnboardingValues>({
    resolver: zodResolver(completeOnboardingSchema),
    mode: "onBlur",
    defaultValues: {
      displayName: me.profile.displayName,
      playingSince: "",
      clubIds: [],
      ...draft?.values,
    },
  });

  // A reload in the middle of onboarding comes back to the same step with the same answers.
  useEffect(() => {
    if (started) {
      saveDraft(playerId, { step, values: form.getValues() });
    }
    return form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        if (started) {
          saveDraft(playerId, { step, values });
        }
      },
    });
  }, [form, playerId, started, step]);

  // Errors appear when leaving a step; once shown, each one clears as soon as its field is fixed.
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          if (name !== undefined && isOnboardingField(name) && form.getFieldState(name).error) {
            void form.trigger(name);
          }
        },
      }),
    [form],
  );

  // A new step replaces the whole screen: start it from the top, with focus on its title.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    titleRef.current?.focus({ preventScroll: true });
  }, [step, started]);

  const goTo = (next: Step) => {
    complete.reset();
    setStep(next);
  };

  const submit = form.handleSubmit(
    (values) =>
      complete.mutate(values, {
        onSuccess: () => {
          clearDraft(playerId);
          setCompleted(values);
        },
        onError: (error) => {
          if (error instanceof GraphQLRequestError && error.code === "INVALID_STATE") {
            clearDraft(playerId);
            void navigate({ to: "/" });
            return;
          }
          if (error instanceof GraphQLRequestError && error.fields.length > 0) {
            for (const { path, message } of error.fields) {
              if (isOnboardingField(path)) {
                form.setError(path, { message });
              }
            }
            const first = error.fields[0];
            if (first) {
              goTo(stepOfField(first.path));
            }
          }
        },
      }),
    showFirstError,
  );

  const next = async () => {
    if (step === 3) {
      await submit();
      return;
    }
    if (await form.trigger(STEP_FIELDS[step])) {
      goTo(step === 1 ? 2 : 3);
    } else {
      showFirstError();
    }
  };

  return {
    name: me.profile.displayName,
    form,
    step,
    started,
    completed,
    titleRef,
    pending: complete.isPending,
    // Field errors are shown at their fields; anything else gets one message above the step.
    saveFailed:
      complete.isError &&
      !(complete.error instanceof GraphQLRequestError && complete.error.fields.length > 0),
    start: () => setStarted(true),
    next,
    back: () => goTo(step === 3 ? 2 : 1),
  };
};
