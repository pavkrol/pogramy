import { TextLink } from "@/components/text-link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { INVALID_TOKEN_MESSAGE } from "@/features/auth/auth-errors";
import { useVerifyToken } from "@/features/auth/hooks";

interface TokenVerificationProps {
  kind: "email" | "magic-link";
  token: string;
  successMessage: string;
}

export const TokenVerification = ({ kind, token, successMessage }: TokenVerificationProps) => {
  const verification = useVerifyToken(kind, token);

  if (!token || verification.isError) {
    return (
      <>
        <Alert tone="error">
          <AlertTitle>{INVALID_TOKEN_MESSAGE}</AlertTitle>
        </Alert>
        <TextLink to="/sign-in">Wróć do logowania</TextLink>
      </>
    );
  }
  if (verification.isPending) return <p className="text-muted-foreground">Sprawdzamy link…</p>;

  return (
    <>
      <Alert tone="success">
        <AlertTitle>Gotowe</AlertTitle>
        <AlertDescription>{successMessage}</AlertDescription>
      </Alert>
      <TextLink to="/">Przejdź do aplikacji</TextLink>
    </>
  );
};
