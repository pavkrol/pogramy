import { Link } from "@tanstack/react-router";

import { Image } from "@/shared/components/image";
import { StatusScreen } from "@/shared/components/status-screen";
import { buttonVariants } from "@/shared/ui/button";

// ACC-06: shown once after the deletion; the session is already gone.
export const AccountDeletedPage = () => (
  <StatusScreen
    visual={<Image name="accountDeleted" className="size-36" />}
    title="Konto usunięte"
    description="Twoje dane zostały usunięte, a umówione gry odwołane. Dziękujemy za wspólne granie."
  >
    <div className="lg:w-70">
      <Link to="/" className={buttonVariants({ size: "lg" })}>
        Przejdź na stronę główną
      </Link>
    </div>
  </StatusScreen>
);
