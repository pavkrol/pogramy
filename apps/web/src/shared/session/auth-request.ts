export class AuthRequestError extends Error {
  constructor(
    readonly code: string | undefined,
    readonly status: number | undefined,
  ) {
    super(code ?? "AUTH_REQUEST_FAILED");
  }
}

interface AuthResult<T> {
  data: T | null;
  error: { code?: string; status?: number } | null;
}

// Better Auth returns errors instead of throwing; TanStack Query expects a throw.
export const unwrap = async <T>(request: Promise<AuthResult<T>>): Promise<T | null> => {
  const { data, error } = await request;
  if (error) {
    throw new AuthRequestError(error.code, error.status);
  }
  return data;
};
