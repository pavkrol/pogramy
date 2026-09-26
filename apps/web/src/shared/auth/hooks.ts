import type {
  MagicLinkInput,
  ResetPasswordInput,
  SignInInput,
  SignUpInput,
} from "@pogramy/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { authClient } from "@/shared/auth/auth-client";
import { queryClient } from "@/shared/lib/query-client";

import { AuthRequestError } from "./auth-errors";
import { refreshSession } from "./session";

interface AuthResult<T> {
  data: T | null;
  error: { code?: string; status?: number } | null;
}

// Better Auth returns errors instead of throwing; TanStack Query expects a throw.
const unwrap = async <T>(request: Promise<AuthResult<T>>): Promise<T | null> => {
  const { data, error } = await request;
  if (error) throw new AuthRequestError(error.code, error.status);
  return data;
};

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

export const useSignOut = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(authClient.signOut()),
    onSuccess: () => refreshSession(queryClient),
  });
};

// A query, not a mutation: the link is opened once, and StrictMode must not verify it twice.
export const useVerifyToken = (kind: "email" | "magic-link", token: string) =>
  useQuery({
    queryKey: ["verify", kind, token],
    queryFn: async () => {
      if (kind === "email") await unwrap(authClient.verifyEmail({ query: { token } }));
      else await unwrap(authClient.magicLink.verify({ query: { token } }));
      await refreshSession(queryClient);
      return true;
    },
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
  });
