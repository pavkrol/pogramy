import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

import { buttonVariants } from "@/shared/ui/button";

export const SearchHeader = ({ title }: { title: string }) => (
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
);
