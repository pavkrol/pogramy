import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";

import { Image } from "@/shared/components/image";
import { StatusScreen } from "@/shared/components/status-screen";
import { buttonVariants } from "@/shared/ui/button";

// ACC-06: shown once after the deletion; the session is already gone.
export const AccountDeletedPage = () => (
  <StatusScreen
    visual={<Image name="accountDeleted" className="size-36" />}
    title={t`Konto usunięte`}
    description={t`Twoje dane zostały usunięte, a umówione gry odwołane. Dziękujemy za wspólne granie.`}
  >
    <div className="lg:w-70">
      <Link to="/" className={buttonVariants({ size: "lg" })}>
        <Trans>Przejdź na stronę główną</Trans>
      </Link>
    </div>
  </StatusScreen>
);
