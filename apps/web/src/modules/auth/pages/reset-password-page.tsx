import { Screen } from "@/shared/components/screen";

import { ResetPasswordForm } from "../components/reset-password-form";

export const ResetPasswordPage = ({ token }: { token: string }) => (
  <Screen title="Nowe hasło">
    <ResetPasswordForm token={token} />
  </Screen>
);
