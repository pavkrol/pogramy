import { Link } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";

import { buttonVariants } from "@/shared/ui/button";

import { StatusScreen } from "../components/status-screen";

// ACC-06: shown once after the deletion; the session is already gone.
export const AccountDeletedPage = () => (
  <StatusScreen
    visual={
      <span
        aria-hidden
        className="flex size-16 items-center justify-center rounded-full bg-selected text-muted-foreground"
      >
        <CircleCheck className="size-7.5" strokeWidth={2.2} />
      </span>
    }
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
