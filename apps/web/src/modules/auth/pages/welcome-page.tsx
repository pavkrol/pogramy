import { useIsDesktop } from "@/shared/hooks/use-media-query";

import { AuthLayout } from "../components/auth-layout";
import { WelcomeScreen } from "../components/welcome-screen";
import { SignInPage } from "./sign-in-page";

// On desktop the welcome content sits next to the sign-in card, so "/" shows both.
export const WelcomePage = () =>
  useIsDesktop() ? (
    <AuthLayout>
      <SignInPage />
    </AuthLayout>
  ) : (
    <WelcomeScreen />
  );
