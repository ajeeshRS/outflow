import { outflowMark } from "@/components/brand/mark";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-7", className)}>
      <path {...outflowMark} stroke="currentColor" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-ink", className)} aria-label="Outflow home">
      <LogoMark />
      <span className="text-[1.05rem] font-bold tracking-[-0.03em]">Outflow</span>
    </Link>
  );
}
