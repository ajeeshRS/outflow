import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A before/after pair with a real arrow icon, read aloud as "from X to Y". */
export function FromTo({ from, to, className, toClassName }: { from: ReactNode; to: ReactNode; className?: string; toClassName?: string }) {
  return (
    <span className={cn("num inline-flex items-center gap-1 whitespace-nowrap", className)}>
      <span className="sr-only">from </span>
      {from}
      <ArrowRight className="size-3.5 shrink-0 opacity-60" aria-hidden />
      <span className="sr-only">to </span>
      <span className={toClassName}>{to}</span>
    </span>
  );
}
