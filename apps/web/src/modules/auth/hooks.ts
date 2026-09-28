import type {
  MagicLinkInput,
  ResetPasswordInput,
  SignInInput,
  SignUpInput,
} from "@pogramy/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryClient } from "@/shared/lib/query-client";
import { authClient } from "@/shared/session/auth-client";
import { unwrap } from "@/shared/session/auth-request";
import { refreshSession } from "@/shared/session/session";

export const useSignIn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SignInInput) => unwrap(authClient.signIn.email(input)),
    onSuccess: () => refreshSession(queryClient),
  });
};

export const useSignUp = () =>
  useMutation({
    mutationFn: ({ displayName, ...input }: SignUpInput) =>
      unwrap(authClient.signUp.email({ ...input, name: displayName })),
  });

export const useRequestMagicLink = () =>
  useMutation({
    mutationFn: (input: MagicLinkInput) => unwrap(authClient.signIn.magicLink(input)),
  });

export const useRequestPasswordReset = () =>
  useMutation({
    mutationFn: (input: MagicLinkInput) => unwrap(authClient.requestPasswordReset(input)),
  });

export const useResetPassword = (token: string) =>
  useMutation({
    mutationFn: ({ password }: ResetPasswordInput) =>
      unwrap(authClient.resetPassword({ newPassword: password, token })),
  });

// A query, not a mutation: the link is opened once, and StrictMode must not verify it twice.
export const useVerifyToken = (kind: "email" | "magic-link", token: string) =>
  useQuery({
    queryKey: ["verify", kind, token],
    queryFn: async () => {
      if (kind === "email") {
        await unwrap(authClient.verifyEmail({ query: { token } }));
      } else {
        await unwrap(authClient.magicLink.verify({ query: { token } }));
      }
      await refreshSession(queryClient);
      return true;
    },
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
  });
