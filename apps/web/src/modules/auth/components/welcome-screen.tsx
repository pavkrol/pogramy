import { Link } from "@tanstack/react-router";

import { Image } from "@/shared/components/image";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { buttonVariants } from "@/shared/ui/button";

import { HEADLINE, type Invite, PITCH } from "../constants";

// Phone layout; on desktop the same content is the left column of AuthLayout.
export const WelcomeScreen = ({ invite }: { invite?: Invite }) => (
  <div className="flex h-dvh min-h-150 flex-col overflow-hidden px-5 pt-14 pb-8">
    <header className="-mt-2.5 flex items-center justify-between">
      <Wordmark />
      <ThemeToggle className="-mr-3" />
    </header>
    <main className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 pt-7.5">
        <h1 className="text-title-1">{invite?.headline ?? HEADLINE}</h1>
        <p className="text-muted-foreground">{PITCH}</p>
      </div>
      {invite && <div className="pt-6">{invite.card}</div>}
      <div className="mt-8 flex min-h-0 flex-1 items-center justify-center">
        <Image name="welcome" className="max-h-full w-full object-contain" />
      </div>
      <div className="flex flex-col gap-2.5 pt-6">
        <Link to="/sign-up" className={buttonVariants({ size: "lg" })}>
          Załóż konto
        </Link>
        <Link to="/sign-in" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Mam już konto
        </Link>
      </div>
    </main>
  </div>
);
