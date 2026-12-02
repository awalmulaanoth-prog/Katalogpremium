import { Children } from "react";
import { cn } from "@/lib/utils";

/** Di mobile: carousel geser horizontal. Di md ke atas: grid. */
export function AppGrid({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <div
      data-reveal
      data-stagger
      className={cn(
        scroll
          ? "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-4"
          : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
      )}
    >
      {Children.map(children, (c) => (
        <div className={cn(scroll && "w-[80%] shrink-0 snap-start sm:w-[55%] md:w-auto")}>{c}</div>
      ))}
    </div>
  );
}
