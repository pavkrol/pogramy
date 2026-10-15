import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

import { AppShell } from "@/shared/components/app-shell";
import { buttonVariants } from "@/shared/ui/button";

interface ComingSoonPageProps {
  title: string;
  useCase: string;
}

// Working app: a search path that exists in the design but not yet in code.
export const ComingSoonPage = ({ title, useCase }: ComingSoonPageProps) => (
  <AppShell active="search">
    <main className="flex w-full flex-col gap-6 lg:max-w-225">
      <div className="flex items-center gap-2 pr-14 lg:pr-0">
        <Link
          to="/search"
          activeOptions={{ exact: true }}
          aria-label="Wróć do wyszukiwania"
          className={buttonVariants({ variant: "ghost", size: "icon", className: "-ml-2.5" })}
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <h1 className="text-title-1">{title}</h1>
      </div>
      <p className="text-body">Zostanie dodane w {useCase}.</p>
    </main>
  </AppShell>
);
