import { AppShell } from "@/shared/components/app-shell";

import { SearchHeader } from "../components/search-header";

interface ComingSoonPageProps {
  title: string;
  useCase: string;
}

// Working app: a search path that exists in the design but not yet in code.
export const ComingSoonPage = ({ title, useCase }: ComingSoonPageProps) => (
  <AppShell active="search">
    <main className="flex w-full flex-col gap-6 lg:max-w-225">
      <SearchHeader title={title} />
      <p className="text-body">Zostanie dodane w {useCase}.</p>
    </main>
  </AppShell>
);
